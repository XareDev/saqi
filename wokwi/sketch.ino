/*
 * Saqi — field node firmware (Wokwi ESP32)
 * ----------------------------------------
 * This is the same firmware you would flash to a real ESP32 wired to a
 * capacitive soil-moisture probe. The ONLY thing emulated here is the probe:
 * a potentiometer on GPIO 34 stands in for the sensor's analog output.
 *
 * Loop:
 *   1. read the probe (ADC 0..4095)
 *   2. POST { plotId, raw } to /api/readings
 *   3. parse the server's irrigation decision
 *   4. drive the relay-indicator LED on GPIO 2
 *
 * Point APP_URL at your running/deployed Saqi instance before the demo.
 * Wokwi-GUEST has internet access, so a deployed https URL works. Wokwi
 * cannot reach your localhost — use a tunnel/deploy for local testing.
 *
 * Wokwi project: create an ESP32 project, replace sketch.ino with this file,
 * and paste diagram.json into the diagram tab. See README.md.
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// ---- EDIT BEFORE THE DEMO -------------------------------------------------
// https://<your-app>.vercel.app  or  https://<your-tunnel>.ngrok.io
#define APP_URL "https://saqi-blond.vercel.app"

// Must match the plot you configured in the dashboard.
#define PLOT_ID "plot-biskra-tomato"

// ---- Pins -----------------------------------------------------------------
#define PROBE_PIN 34   // potentiometer wiper -> ADC1_CH6
#define RELAY_PIN 2    // onboard LED + relay indicator
#define READ_INTERVAL_MS 8000

// ---- WiFi (Wokwi's public guest network) ----------------------------------
const char *WIFI_SSID = "Wokwi-GUEST";
const char *WIFI_PASS = "";

WiFiClient plainClient;
WiFiClientSecure secureClient;

unsigned long lastRead = 0;
int lastMoisture = -1;

// ---------------------------------------------------------------------------

int readProbe() {
  // Average a few samples to tame ADC noise, like a real probe would.
  long sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += analogRead(PROBE_PIN);
    delay(4);
  }
  return (int)(sum / 8);
}

void connectWiFi() {
  Serial.print("Connecting to ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi OK, IP ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi FAILED — will retry on next cycle");
  }
}

// Minimal JSON number/boolean extraction without a JSON library.
String jsonNumber(const String &body, const char *key, String fallback) {
  int k = body.indexOf(key);
  if (k < 0) return fallback;
  int colon = body.indexOf(':', k);
  if (colon < 0) return fallback;
  int i = colon + 1;
  while (i < (int)body.length() && (body[i] == ' ' || body[i] == '"')) i++;
  int start = i;
  while (i < (int)body.length() &&
         (isDigit(body[i]) || body[i] == '.' || body[i] == '-')) i++;
  if (i == start) return fallback;
  return body.substring(start, i);
}

void setRelay(bool on) {
  // Active-high indicator for the demo. Swap HIGH/LOW for an active-low relay.
  digitalWrite(RELAY_PIN, on ? HIGH : LOW);
}

void postReading(int raw) {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
    if (WiFi.status() != WL_CONNECTED) return;
  }

  String url = String(APP_URL) + "/api/readings";
  String payload = String("{\"plotId\":\"") + PLOT_ID + "\",\"raw\":" + raw + "}";

  HTTPClient http;
  bool ok;
  if (url.startsWith("https")) {
    secureClient.setInsecure();  // demo only: skips cert validation
    ok = http.begin(secureClient, url);
  } else {
    ok = http.begin(plainClient, url);
  }
  if (!ok) {
    Serial.println("HTTP begin failed");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.setTimeout(12000);
  int code = http.POST(payload);
  String body = http.getString();
  http.end();

  Serial.printf("POST %s -> %d\n", url.c_str(), code);
  Serial.println(body.substring(0, 240));

  if (code != 200) {
    setRelay(false);
    return;
  }

  bool irrigate = body.indexOf("\"irrigate\":true") >= 0;
  String moisture = jsonNumber(body, "\"moisturePct\"", "?");
  String trigger = jsonNumber(body, "\"triggerPct\"", "?");
  String minutes = jsonNumber(body, "\"durationMin\"", "0");
  String action = body.indexOf("\"action\":\"delay\"") >= 0
                      ? "delay"
                      : (irrigate ? "irrigate" : "hold");

  setRelay(irrigate);
  Serial.printf("DECISION: %s | moisture %s%% vs trigger %s%% | %s min | LED %s\n",
                action.c_str(), moisture.c_str(), trigger.c_str(),
                minutes.c_str(), irrigate ? "ON" : "OFF");
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  setRelay(false);
  analogReadResolution(12);  // 0..4095
  Serial.println("\n=== Saqi field node ===");
  connectWiFi();
}

void loop() {
  if (millis() - lastRead >= READ_INTERVAL_MS || lastRead == 0) {
    lastRead = millis();
    int raw = readProbe();
    // Keep loop responsive while the request runs.
    postReading(raw);
  }
  delay(50);
}
