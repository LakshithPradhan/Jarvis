import {
  CommandPayload,
  ComponentHealth,
  TelemetryState,
  WakeWordState,
} from '../types/jarvis';

export function createDemoTelemetry(): TelemetryState {
  return {
    ramKb: 184.6,
    ramMaxKb: 196.2,
    ramBreakdown: {
      modelArenaKb: 112.4,
      audioBufferKb: 32.0,
      firmwareRuntimeKb: 40.2,
    },
    cpuIdlePercent: 6.4,
    cpuInferencePercent: 34.8,
    wakeWordLatencyMs: 68,

    wakeWord: 'JARVIS',
    kwsModelStatus: 'SIMULATED KWS ENGINE',
    detectionConfidence: 0.91,
    audioInputStatus: 'SIMULATED INMP441 (16 kHz)',
    sampleRateHz: 16000,
    audioBufferStatus: 'RING BUFFER 512 FRAMES',
    inferenceState: 'CONTINUOUS KWS',
    wakeWordState: 'LISTENING',
    lastCommandText: null,

    correctDetections: 46,
    falseAcceptances: 1,
    missedDetections: 3,
    testSamples: 50,
    validationStatus: 'TEST COMPLETED',

    temperatureC: 23.4,
    servoAngle: 90,
    hazardActive: false,
    servoPending: false,
    leds: [false, true, false, false, false],
    ledsPending: false,
    buzzerActive: false,
    buzzerPending: false,
    oledText: 'JARVIS READY\nOFFLINE KWS',
    oledPending: false,

    components: {
      esp32: 'CONNECTED',
      inmp441: 'CONNECTED',
      ds18b20: 'CONNECTED',
      oled: 'CONNECTED',
      servo: 'CONNECTED',
      leds: 'CONNECTED',
      buzzer: 'CONNECTED',
    },
    lastTelemetryTimestamp: Date.now(),
  };
}

export function createLiveInitialTelemetry(): TelemetryState {
  return {
    ramKb: null,
    ramMaxKb: null,
    ramBreakdown: null,
    cpuIdlePercent: null,
    cpuInferencePercent: null,
    wakeWordLatencyMs: null,

    wakeWord: 'JARVIS',
    kwsModelStatus: 'WAITING FOR TELEMETRY',
    detectionConfidence: null,
    audioInputStatus: 'AWAITING ESP32 STREAM',
    sampleRateHz: null,
    audioBufferStatus: 'N/A',
    inferenceState: 'WAITING',
    wakeWordState: 'IDLE',
    lastCommandText: null,

    correctDetections: null,
    falseAcceptances: null,
    missedDetections: null,
    testSamples: null,
    validationStatus: 'AWAITING DATA',

    temperatureC: null,
    servoAngle: 90,
    hazardActive: false,
    servoPending: false,
    leds: [false, false, false, false, false],
    ledsPending: false,
    buzzerActive: false,
    buzzerPending: false,
    oledText: 'NO OLED STREAM',
    oledPending: false,

    components: {
      esp32: 'DISCONNECTED',
      inmp441: 'DISCONNECTED',
      ds18b20: 'DISCONNECTED',
      oled: 'DISCONNECTED',
      servo: 'DISCONNECTED',
      leds: 'DISCONNECTED',
      buzzer: 'DISCONNECTED',
    },
    lastTelemetryTimestamp: null,
  };
}

function parseHealth(val: unknown, fallback: ComponentHealth): ComponentHealth {
  if (val === 'CONNECTED' || val === 'DISCONNECTED' || val === 'ERROR') return val;
  if (val === true) return 'CONNECTED';
  if (val === false) return 'DISCONNECTED';
  return fallback;
}

function parseWakeState(val: unknown, fallback: WakeWordState): WakeWordState {
  const valid: WakeWordState[] = [
    'LISTENING',
    'PROCESSING',
    'WAKE WORD DETECTED',
    'COMMAND RECEIVED',
    'IDLE',
    'ERROR',
  ];
  if (typeof val === 'string' && valid.includes(val as WakeWordState)) {
    return val as WakeWordState;
  }
  return fallback;
}

export interface ParsedLivePacket {
  kind: 'telemetry' | 'ack' | 'wake_word' | 'evaluation' | 'error';
  patch?: Partial<TelemetryState>;
  ackRequestId?: string;
  ackSuccess?: boolean;
  ackMessage?: string;
  commandText?: string;
}

export function parseBridgeJsonPacket(
  raw: Record<string, unknown>,
  prev: TelemetryState,
): ParsedLivePacket {
  const packetType = String(raw.type || 'telemetry');

  if (packetType === 'ack') {
    const ledsArr = Array.isArray(raw.leds) && raw.leds.length === 5
      ? (raw.leds.map(Boolean) as [boolean, boolean, boolean, boolean, boolean])
      : undefined;

    const patch: Partial<TelemetryState> = {
      ledsPending: false,
      servoPending: false,
      buzzerPending: false,
      oledPending: false,
    };

    if (ledsArr) patch.leds = ledsArr;
    if (typeof raw.servo_angle === 'number') patch.servoAngle = raw.servo_angle;
    if (typeof raw.oled_text === 'string') patch.oledText = raw.oled_text;
    if (typeof raw.buzzer_active === 'boolean') patch.buzzerActive = raw.buzzer_active;

    return {
      kind: 'ack',
      ackRequestId: typeof raw.requestId === 'string' ? raw.requestId : undefined,
      ackSuccess: raw.success !== false,
      ackMessage: typeof raw.message === 'string' ? raw.message : 'Hardware confirmed',
      patch,
    };
  }

  if (packetType === 'error') {
    return {
      kind: 'error',
      ackMessage: typeof raw.message === 'string' ? raw.message : 'Bridge error received',
    };
  }

  // Telemetry / wake_word / evaluation packets
  const ramKb = typeof raw.ram_kb === 'number' ? raw.ram_kb : prev.ramKb;
  const ramMaxKb =
    typeof raw.ram_max_kb === 'number'
      ? raw.ram_max_kb
      : ramKb !== null
        ? Math.max(prev.ramMaxKb ?? 0, ramKb)
        : prev.ramMaxKb;

  const compRaw = (typeof raw.components === 'object' && raw.components !== null
    ? raw.components
    : {}) as Record<string, unknown>;

  const esp32Connected =
    typeof raw.esp32_connected === 'boolean'
      ? raw.esp32_connected
        ? 'CONNECTED'
        : 'DISCONNECTED'
      : parseHealth(compRaw.esp32, prev.components.esp32);

  const micActive =
    typeof raw.microphone_active === 'boolean'
      ? raw.microphone_active
        ? 'CONNECTED'
        : 'DISCONNECTED'
      : parseHealth(compRaw.inmp441, prev.components.inmp441);

  const tempVal =
    typeof raw.temp === 'number'
      ? raw.temp
      : typeof raw.temperature_c === 'number'
        ? raw.temperature_c
        : prev.temperatureC;

  const ledsParsed =
    Array.isArray(raw.leds) && raw.leds.length === 5
      ? (raw.leds.map(Boolean) as [boolean, boolean, boolean, boolean, boolean])
      : prev.leds;

  const evalObj = (typeof raw.evaluation === 'object' && raw.evaluation !== null
    ? raw.evaluation
    : raw) as Record<string, unknown>;

  const correctDetections =
    typeof evalObj.correct_detections === 'number'
      ? evalObj.correct_detections
      : prev.correctDetections;
  const falseAcceptances =
    typeof evalObj.false_acceptances === 'number'
      ? evalObj.false_acceptances
      : prev.falseAcceptances;
  const missedDetections =
    typeof evalObj.missed_detections === 'number'
      ? evalObj.missed_detections
      : prev.missedDetections;
  const testSamples =
    typeof evalObj.test_samples === 'number' ? evalObj.test_samples : prev.testSamples;

  const validationStatus =
    evalObj.validation_status === 'VALIDATION IN PROGRESS' ||
    evalObj.validation_status === 'TEST COMPLETED' ||
    evalObj.validation_status === 'AWAITING DATA'
      ? evalObj.validation_status
      : testSamples && testSamples > 0
        ? 'TEST COMPLETED'
        : prev.validationStatus;

  const breakdownRaw = (typeof raw.ram_breakdown === 'object' && raw.ram_breakdown !== null
    ? raw.ram_breakdown
    : null) as Record<string, unknown> | null;

  const ramBreakdown = breakdownRaw
    ? {
        modelArenaKb: Number(breakdownRaw.model_arena_kb ?? 0),
        audioBufferKb: Number(breakdownRaw.audio_buffer_kb ?? 0),
        firmwareRuntimeKb: Number(breakdownRaw.firmware_runtime_kb ?? 0),
      }
    : prev.ramBreakdown;

  const stateText = typeof raw.state === 'string' ? raw.state.toUpperCase() : '';
  const wakeState = stateText.includes('ACTIVATED')
    ? 'WAKE WORD DETECTED'
    : parseWakeState(raw.wake_word_state ?? raw.state, prev.wakeWordState);

  return {
    kind: packetType === 'wake_word' ? 'wake_word' : 'telemetry',
    commandText: typeof raw.command_text === 'string' ? raw.command_text : undefined,
    patch: {
      ramKb,
      ramMaxKb,
      ramBreakdown,
      cpuIdlePercent:
        typeof raw.cpu_idle_percent === 'number' ? raw.cpu_idle_percent : prev.cpuIdlePercent,
      cpuInferencePercent:
        typeof raw.cpu_inference_percent === 'number'
          ? raw.cpu_inference_percent
          : prev.cpuInferencePercent,
      wakeWordLatencyMs:
        typeof raw.wake_word_latency_ms === 'number'
          ? raw.wake_word_latency_ms
          : prev.wakeWordLatencyMs,
      kwsModelStatus:
        typeof raw.kws_model_status === 'string'
          ? raw.kws_model_status
          : esp32Connected === 'CONNECTED'
            ? 'FIRMWARE KWS ACTIVE'
            : prev.kwsModelStatus,
      detectionConfidence:
        typeof raw.detection_confidence === 'number'
          ? raw.detection_confidence
          : prev.detectionConfidence,
      audioInputStatus:
        typeof raw.audio_input_status === 'string'
          ? raw.audio_input_status
          : micActive === 'CONNECTED'
            ? 'INMP441 I2S STREAMING'
            : prev.audioInputStatus,
      sampleRateHz: typeof raw.sample_rate_hz === 'number' ? raw.sample_rate_hz : prev.sampleRateHz,
      audioBufferStatus:
        typeof raw.audio_buffer_status === 'string'
          ? raw.audio_buffer_status
          : prev.audioBufferStatus,
      inferenceState:
        typeof raw.inference_state === 'string' ? raw.inference_state : prev.inferenceState,
      wakeWordState: wakeState,
      lastCommandText:
        typeof raw.command_text === 'string' ? raw.command_text : prev.lastCommandText,
      correctDetections,
      falseAcceptances,
      missedDetections,
      testSamples,
      validationStatus,
      temperatureC: tempVal,
      servoAngle:
        typeof raw.servo === 'number'
          ? raw.servo
          : typeof raw.servo_angle === 'number'
            ? raw.servo_angle
            : prev.servoAngle,
      hazardActive: typeof raw.harm === 'boolean' ? raw.harm : prev.hazardActive,
      leds: ledsParsed,
      oledText: typeof raw.oled_text === 'string' ? raw.oled_text : prev.oledText,
      buzzerActive: typeof raw.buzzer_active === 'boolean' ? raw.buzzer_active : prev.buzzerActive,
      components: {
        esp32: esp32Connected,
        inmp441: micActive,
        ds18b20: parseHealth(
          compRaw.ds18b20,
          tempVal !== null ? 'CONNECTED' : prev.components.ds18b20,
        ),
        oled: parseHealth(compRaw.oled, prev.components.oled),
        servo: parseHealth(compRaw.servo, prev.components.servo),
        leds: parseHealth(compRaw.leds, prev.components.leds),
        buzzer: parseHealth(compRaw.buzzer, prev.components.buzzer),
      },
      lastTelemetryTimestamp: Date.now(),
    },
  };
}

// Minimal Web Serial API wrapper for Chrome/Edge direct ESP32-S3 USB connection
export interface WebSerialHandle {
  close: () => Promise<void>;
  sendCommand: (cmd: CommandPayload) => Promise<void>;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const HM10_UART_SERVICE = '0000ffe0-0000-1000-8000-00805f9b34fb';

interface BluetoothCharacteristicLike extends EventTarget {
  value: DataView | null;
  properties: { write: boolean; writeWithoutResponse: boolean };
  startNotifications: () => Promise<BluetoothCharacteristicLike>;
  writeValue: (value: BufferSource) => Promise<void>;
}

interface BluetoothServiceLike {
  getCharacteristic: (uuid: string) => Promise<BluetoothCharacteristicLike>;
}

interface BluetoothServerLike {
  getPrimaryService: (uuid: string) => Promise<BluetoothServiceLike>;
  disconnect: () => void;
}

interface BluetoothDeviceLike extends EventTarget {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BluetoothServerLike>;
    disconnect: () => void;
  };
}

export interface WebBluetoothHandle {
  deviceName: string;
  close: () => Promise<void>;
  sendCommand: (cmd: CommandPayload) => Promise<void>;
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export async function connectBluetooth(
  onJsonLine: (data: Record<string, unknown>) => void,
  onDisconnect: (reason?: string) => void,
): Promise<WebBluetoothHandle> {
  const bluetooth = (navigator as Navigator & {
    bluetooth?: {
      requestDevice: (options: {
        filters: Array<{ namePrefix: string }>;
        optionalServices: string[];
      }) => Promise<BluetoothDeviceLike>;
    };
  }).bluetooth;
  if (!bluetooth) {
    throw new Error('Web Bluetooth is not supported in this browser. Use Chrome or Edge over HTTPS.');
  }

  const device = await bluetooth.requestDevice({
    filters: [{ namePrefix: 'Jarvis' }],
    optionalServices: [NORDIC_UART_SERVICE, HM10_UART_SERVICE],
  });
  if (!device.gatt) throw new Error('The selected Bluetooth device does not support GATT.');

  const server = await device.gatt.connect();
  let notifyCharacteristic: BluetoothCharacteristicLike | null = null;
  let writeCharacteristic: BluetoothCharacteristicLike | null = null;
  const profiles = [
    {
      service: NORDIC_UART_SERVICE,
      notify: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
      write: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
    },
    {
      service: HM10_UART_SERVICE,
      notify: '0000ffe1-0000-1000-8000-00805f9b34fb',
      write: '0000ffe1-0000-1000-8000-00805f9b34fb',
    },
  ];

  for (const profile of profiles) {
    try {
      const service = await server.getPrimaryService(profile.service);
      notifyCharacteristic = await service.getCharacteristic(profile.notify);
      try {
        writeCharacteristic = await service.getCharacteristic(profile.write);
      } catch {
        writeCharacteristic = null;
      }
      break;
    } catch {
      notifyCharacteristic = null;
    }
  }

  if (!notifyCharacteristic) {
    device.gatt.disconnect();
    throw new Error('No supported BLE UART service found (Nordic UART or HM-10).');
  }

  let lineBuffer = '';
  let closed = false;
  const decoder = new TextDecoder();
  const handleText = (text: string) => {
    lineBuffer += text;
    const lines = lineBuffer.split(/\r?\n/);
    lineBuffer = lines.pop() ?? '';
    for (const line of lines) {
      try {
        onJsonLine(JSON.parse(line.trim()) as Record<string, unknown>);
      } catch {
        // Ignore partial lines and non-JSON Bluetooth data.
      }
    }
    if (lineBuffer.trim().startsWith('{')) {
      try {
        onJsonLine(JSON.parse(lineBuffer.trim()) as Record<string, unknown>);
        lineBuffer = '';
      } catch {
        // Wait for the rest of a fragmented JSON packet.
      }
    }
  };
  const onValueChanged = (event: Event) => {
    const characteristic = event.target as BluetoothCharacteristicLike | null;
    if (characteristic?.value) {
      handleText(decoder.decode(characteristic.value, { stream: true }));
    }
  };
  const onGattDisconnect = () => {
    if (!closed) onDisconnect('Jarvis-Station Bluetooth link lost');
  };

  device.addEventListener('gattserverdisconnected', onGattDisconnect);
  notifyCharacteristic.addEventListener('characteristicvaluechanged', onValueChanged);
  try {
    await notifyCharacteristic.startNotifications();
  } catch (error) {
    device.removeEventListener('gattserverdisconnected', onGattDisconnect);
    notifyCharacteristic.removeEventListener('characteristicvaluechanged', onValueChanged);
    device.gatt.disconnect();
    throw error;
  }

  return {
    deviceName: device.name || 'Jarvis-Station',
    sendCommand: async (cmd) => {
      if (
        !writeCharacteristic ||
        (!writeCharacteristic.properties.write && !writeCharacteristic.properties.writeWithoutResponse)
      ) {
        throw new Error('The connected Bluetooth device does not support writes.');
      }
      await writeCharacteristic.writeValue(new TextEncoder().encode(`${JSON.stringify(cmd)}\n`));
    },
    close: async () => {
      closed = true;
      notifyCharacteristic?.removeEventListener('characteristicvaluechanged', onValueChanged);
      device.removeEventListener('gattserverdisconnected', onGattDisconnect);
      if (device.gatt?.connected) device.gatt.disconnect();
    },
  };
}

export async function connectDirectWebSerial(
  onJsonLine: (data: Record<string, unknown>) => void,
  onDisconnect: (reason?: string) => void,
  baudRate = 115200,
): Promise<WebSerialHandle> {
  const navSerial = (navigator as Navigator & { serial?: { requestPort: () => Promise<unknown> } })
    .serial;
  if (!navSerial) {
    throw new Error('Web Serial API is not supported in this browser. Use Chrome/Edge or the Python Bridge.');
  }

  const port = (await navSerial.requestPort()) as {
    open: (opts: { baudRate: number }) => Promise<void>;
    close: () => Promise<void>;
    readable: ReadableStream<Uint8Array> | null;
    writable: WritableStream<Uint8Array> | null;
  };

  await port.open({ baudRate });

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let reading = true;
  let lineBuffer = '';
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

  (async () => {
    try {
      if (!port.readable) return;
      reader = port.readable.getReader();
      while (reading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          lineBuffer += decoder.decode(value, { stream: true });
          const lines = lineBuffer.split('\n');
          lineBuffer = lines.pop() ?? '';
          for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed.startsWith('{')) continue;
            try {
              const parsed = JSON.parse(trimmed) as Record<string, unknown>;
              onJsonLine(parsed);
            } catch {
              // Ignore non-JSON debug serial lines
            }
          }
        }
      }
    } catch (err) {
      if (reading) {
        onDisconnect(err instanceof Error ? err.message : 'USB serial read interrupted');
      }
    } finally {
      reader?.releaseLock();
    }
  })();

  return {
    sendCommand: async (cmd: CommandPayload) => {
      if (!port.writable) throw new Error('Serial port is not writable');
      const writer = port.writable.getWriter();
      try {
        await writer.write(encoder.encode(JSON.stringify(cmd) + '\n'));
      } finally {
        writer.releaseLock();
      }
    },
    close: async () => {
      reading = false;
      try {
        await reader?.cancel();
      } catch {
        // ignore cancel error
      }
      try {
        await port.close();
      } catch {
        // ignore close error
      }
    },
  };
}
