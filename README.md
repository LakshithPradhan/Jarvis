# JARVIS — Offline AI Voice Mission Control Dashboard

**Full Title:** Offline Intelligent Voice Activation and Command System  
**Tagline:** Your Voice. Your Mission. Total Offline Intelligence.

JARVIS is a futuristic aerospace mission-control dashboard designed for an offline ESP32-S3 + laptop voice assistant pipeline. It operates completely without Wi-Fi, cloud APIs, or internet connectivity during mission execution.

---

## Project Folder Structure

```text
├── bridge/
│   └── jarvis_bridge.py              # Local USB-Serial to WebSocket bridge
├── src/
│   ├── components/
│   │   ├── hero/
│   │   │   └── TelemetryCards.tsx    # Wake Word, System Performance, Accuracy, Hardware cards
│   │   ├── icons/
│   │   │   └── JarvisIcons.tsx       # Original JARVIS mark & 4 aerospace mission icons
│   │   ├── layout/
│   │   │   └── TopNav.tsx            # Search/USB status pill, notifications, settings
│   │   ├── missions/
│   │   │   └── MissionApplicationsSection.tsx  # Filter bar, horizontal pager & mission cards
│   │   ├── panels/
│   │   │   ├── BridgeSetupModal.tsx  # DEMO/LIVE toggle, WebSocket & Web Serial setup
│   │   │   ├── HardwareControlModal.tsx        # 5x LEDs, SG90 Servo, Buzzer, DS18B20, OLED
│   │   │   ├── MissionWorkspaceModal.tsx       # Mission cockpit & voice command simulator
│   │   │   └── PerformanceAnalyticsModal.tsx   # RAM/CPU charts, FAR/FRR, Audio pipeline
│   │   ├── three/
│   │   │   └── SpacecraftHeroCanvas.tsx        # Interactive Three.js 3D spacecraft & Earth orbit
│   │   └── ui/
│   │       ├── CustomCursor.tsx      # Dark-olive lens cursor over 3D spacecraft
│   │       └── ToastPill.tsx         # Bottom-center confirmation pill
│   ├── data/
│   │   └── missions.ts               # Mission catalog & searchable registry
│   ├── services/
│   │   ├── audioEngine.ts            # Web Audio API mic waveform + confirmation cues
│   │   └── jarvisConnection.ts       # JSON telemetry parser, Web Serial API & state factories
│   ├── types/
│   │   └── jarvis.ts                 # TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── metadata.json
└── package.json
```

---

## Local Development on Windows (PowerShell)

1. **Install Node.js dependencies and start Vite:**
   ```powershell
   npm install
   npm run dev
   ```
   Open `http://localhost:3000` in Chrome or Microsoft Edge.

2. **Build for production:**
   ```powershell
   npm run build
   npm run preview
   ```

---

## Connecting the ESP32-S3 (LIVE Mode)

### Option A: Local Python Serial Bridge (Recommended)

Use this when both the offline ASR engine and the dashboard share the USB serial connection.

1. Connect the **ESP32-S3** over USB and check its COM port in Device Manager (e.g., `COM5`).
2. Start the bridge in a separate PowerShell terminal:
   ```powershell
   cd bridge
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install pyserial websockets
   python jarvis_bridge.py --port COM5 --baud 115200 --ws-port 8765
   ```
3. In the JARVIS Dashboard, open **Settings (Gear Icon)** → select **LIVE MODE** → click **Connect Bridge** (`ws://localhost:8765`).

### Option B: Direct Browser Web Serial API

In Chrome or Edge, open **Settings** → **LIVE MODE** → click **Select ESP32-S3 Serial Port** (`115200` baud).

---

## ESP32-S3 JSON Serial Protocol (NDJSON)

### Firmware → Dashboard (`telemetry` / `wake_word` / `ack`)

```json
{
  "type": "telemetry",
  "ram_kb": 182.4,
  "cpu_idle_percent": 6.1,
  "cpu_inference_percent": 31.5,
  "wake_word_latency_ms": 64,
  "temperature_c": 23.6,
  "servo_angle": 90,
  "leds": [false, true, false, false, false],
  "microphone_active": true,
  "wake_word_state": "LISTENING",
  "esp32_connected": true
}
```

### Command Acknowledgement (`ack`)

Physical hardware controls remain in a pending state in LIVE mode until the ESP32-S3 sends confirmation:

```json
{
  "type": "ack",
  "requestId": "cmd-1733891200-42",
  "success": true,
  "message": "Servo moved to 135 deg",
  "servo_angle": 135
}
```

### Dashboard → Firmware (`command`)

```json
{ "type": "command", "requestId": "cmd-1", "action": "LED_SET", "index": 0, "state": true }
{ "type": "command", "requestId": "cmd-2", "action": "LED_ALL_ON" }
{ "type": "command", "requestId": "cmd-3", "action": "SERVO", "angle": 90 }
{ "type": "command", "requestId": "cmd-4", "action": "BUZZER_TEST" }
{ "type": "command", "requestId": "cmd-5", "action": "OLED_MESSAGE", "message": "MISSION ACTIVE" }
```
