# Saqi field node — Wokwi wiring

The firmware is the real thing: an ESP32 reads a soil probe and posts the raw value to
Saqi's `/api/readings`. In Wokwi, a **potentiometer emulates the probe**. Everything else
(Wi-Fi, HTTPS, HTTP client, JSON, relay logic) is genuine.

## What the simulation does and does not show

- Shows: the ESP32 network stack, the real request/response contract, the decision logic,
  the LED/relay behaviour.
- Emulates: the analog sensor only. A potentiometer is not a soil probe; we make **no
  accuracy claim** for the emulated signal.
- Does not show: probe calibration in the field, water infiltration, pump hydraulics.

## Parts

| Wokwi part | Purpose |
| --- | --- |
| `board-esp32-devkit-c-v4` | Microcontroller |
| `wokwi-potentiometer` | Stand-in for the capacitive probe |
| `wokwi-resistor` (220 Ω) | LED current limit |
| `wokwi-led` (red) | Relay / irrigation indicator |

## Wiring

| From | To | Notes |
| --- | --- | --- |
| ESP32 `3V3` | Potentiometer `VCC` | |
| ESP32 `GND.1` | Potentiometer `GND` | |
| Potentiometer `SIG` | ESP32 `GPIO 34` | ADC1_CH6, input-only pin |
| ESP32 `GPIO 2` | 220 Ω `1` | Onboard LED pin |
| 220 Ω `2` | LED `A` (anode) | |
| LED `C` (cathode) | ESP32 `GND.2` | |

`diagram.json` already contains these connections — paste it into the **diagram** tab.

## Run it

1. Create a free [Wokwi](https://wokwi.com) ESP32 project (or open `wokwi.com/projects/new/esp32`).
2. Replace `sketch.ino` with this folder's `sketch.ino`.
3. Open the **diagram** tab and paste `diagram.json`.
4. Edit the top of the sketch:
   ```cpp
   #define APP_URL "https://<your-app>.vercel.app"
   #define PLOT_ID "plot-biskra-tomato"
   ```
   `APP_URL` **must be reachable from the internet**. Wokwi cannot reach your laptop's
   `localhost`; deploy to Vercel (or expose a tunnel) first.
5. Press ▶ **Start**. Watch the serial monitor.
6. Turn the potentiometer: low raw values (wet) push moisture up, high raw values (dry)
   push it down. Below the crop trigger, the server returns `"irrigate":true` and the LED
   turns on.

Expected serial output:

```
=== Saqi field node ===
Connecting to Wokwi-GUEST
WiFi OK, IP 10.0.0.2
POST https://<app>/api/readings -> 200
{"action":"irrigate","irrigate":true,"durationMin":164,"moisturePct":30.4,...}
DECISION: irrigate | moisture 30.4% vs trigger 38% | 164 min | LED ON
```

## Calibration in the demo

The dashboard defaults to `dry = 3500`, `wet = 1200`. The sketch sends the raw ADC value,
so the server converts it with the plot's calibration. To exercise calibration live:

1. Open **Calibrate** in the dashboard.
2. Set dry/wet to match the Wokwi pot's range, or drag the pot to a known position.
3. Post a reading and confirm the moisture % changes consistently.

## Caveats (say these out loud if asked)

- `setInsecure()` disables TLS certificate validation — acceptable for a demo, not for
  production. Real firmware should pin or verify the certificate.
- `Wokwi-GUEST` is an open network; no credentials are stored.
- The 220 Ω resistor protects a red LED. A real relay board needs a transistor/opto driver.
- No device auth: the ingest endpoint is open for the hackathon. Add a per-device token
  before shipping.
