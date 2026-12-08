# Wokwi field node — connection steps

## Prerequisites

1. Deploy Saqi to a public HTTPS URL (Vercel, Railway, etc.). Wokwi cannot reach `localhost`.
2. Copy your deployed URL, e.g. `https://saqi-blond.vercel.app`.

## Step 1 — Open Wokwi

1. Go to https://wokwi.com and create a free account.
2. Click **+ New project** → choose **ESP32**.
3. You get a blank `sketch.ino` and an empty **diagram** tab.

## Step 2 — Paste the firmware

Replace the entire `sketch.ino` with the contents of `wokwi/sketch.ino` in this repo.

Edit the top two defines:

```cpp
#define APP_URL "https://<your-deployed-url>.vercel.app"
#define PLOT_ID "plot-biskra-tomato"
```

`PLOT_ID` must match a plot id that exists in Saqi (the dashboard creates `plot-biskra-tomato` by default).

## Step 3 — Wire the diagram

Open the **diagram** tab and paste the contents of `wokwi/diagram.json`:

```json
{
  "version": 1,
  "author": "Saqi",
  "editor": "wokwi",
  "parts": [
    { "type": "board-esp32-devkit-c-v4", "id": "esp", "top": 0, "left": 0, "attrs": {} },
    { "type": "wokwi-potentiometer", "id": "pot1", "top": 40, "left": -220, "attrs": { "value": "0" } },
    { "type": "wokwi-resistor", "id": "r1", "top": -40, "left": 260, "attrs": { "value": "220" } },
    { "type": "wokwi-led", "id": "led1", "top": -20, "left": 340, "attrs": { "color": "red" } }
  ],
  "connections": [
    ["esp:3V3", "pot1:VCC", "red", []],
    ["esp:GND.1", "pot1:GND", "black", []],
    ["pot1:SIG", "esp:34", "orange", []],
    ["esp:2", "r1:1", "green", []],
    ["r1:2", "led1:A", "green", []],
    ["led1:C", "esp:GND.2", "black", []]
  ]
}
```

Wiring summary:

| From | To | Purpose |
|------|-----|---------|
| ESP32 `3V3` | Potentiometer `VCC` | Sensor power |
| ESP32 `GND.1` | Potentiometer `GND` | Sensor ground |
| Potentiometer `SIG` | ESP32 `GPIO 34` | ADC1_CH6 — probe signal |
| ESP32 `GPIO 2` → 220 Ω → LED anode | LED cathode → ESP32 `GND.2` | Relay indicator |

## Step 4 — Run the demo

1. Press ▶ **Start** in Wokwi.
2. Open the **Serial Monitor** (bottom panel).
3. You should see:
   ```
   === Saqi field node ===
   Connecting to Wokwi-GUEST
   WiFi OK, IP 10.0.0.2
   POST https://<app>/api/readings -> 200
   {"action":"irrigate","irrigate":true,"durationMin":164,"moisturePct":30.4,...}
   DECISION: irrigate | moisture 30.4% vs trigger 38% | 164 min | LED ON
   ```
4. Drag the **potentiometer slider** in Wokwi. Turning it toward dry raises the raw ADC, lowers moisture %, and flips the decision to `irrigate` — the red LED turns on.

## Step 5 — Verify in Saqi

Open your deployed Saqi dashboard. The moisture bar, irrigation card, and history chart should update within ~8 seconds of each Wokwi POST.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `WiFi FAILED` | Wokwi-GUEST can be flaky — stop and restart the simulation. |
| `POST ... -> 0` or no response | `APP_URL` must be `https://` and reachable from the public internet. No `localhost`. |
| `POST ... -> 400` | `PLOT_ID` doesn't exist in Saqi. Open the dashboard first to create it. |
| LED never turns on | The server returned `irrigate: false`. Drag the pot drier (raw > ~3000). |
| TLS / certificate errors | `setInsecure()` is already in the sketch — demo-only, expected. |

## From Wokwi to real hardware

The same `sketch.ino` flashes to a physical ESP32. Replace the potentiometer with a capacitive soil-moisture probe on GPIO 34, and replace the LED with a relay module on GPIO 2 (add a transistor/driver). The API contract `{ plotId, raw }` stays identical.

## Demo disclosure

Say out loud in the pitch: *"The firmware is real and flashes to a physical ESP32. The soil probe is emulated in Wokwi via a potentiometer. Replay data is labelled synthetic."* Do not claim field accuracy for the emulated signal.
