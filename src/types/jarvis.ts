export type OperationMode = 'DEMO' | 'LIVE';

export type ConnectionTransport =
  | 'SIMULATED'
  | 'WEBSOCKET_BRIDGE'
  | 'WEB_SERIAL'
  | 'WEB_BLUETOOTH'
  | 'DISCONNECTED';

export type WakeWordState =
  | 'LISTENING'
  | 'PROCESSING'
  | 'WAKE WORD DETECTED'
  | 'COMMAND RECEIVED'
  | 'IDLE'
  | 'ERROR';

export type ComponentHealth = 'CONNECTED' | 'DISCONNECTED' | 'ERROR';

export type ValidationStatus = 'VALIDATION IN PROGRESS' | 'TEST COMPLETED' | 'AWAITING DATA';

export type PerfChartMetric = 'RAM' | 'CPU' | 'LATENCY';

export type MissionCategory = 'All Missions' | 'Spacecraft' | 'Satellite' | 'Expedition' | 'Hardware Ready';

export type MissionId =
  | 'astronaut-assistant'
  | 'satellite-ground'
  | 'hazardous-env'
  | 'scientific-expedition';

export interface HardwareComponentsState {
  esp32: ComponentHealth;
  inmp441: ComponentHealth;
  ds18b20: ComponentHealth;
  oled: ComponentHealth;
  servo: ComponentHealth;
  leds: ComponentHealth;
  buzzer: ComponentHealth;
}

export interface RamAllocationBreakdown {
  modelArenaKb: number;
  audioBufferKb: number;
  firmwareRuntimeKb: number;
}

export interface TelemetryState {
  // System performance
  ramKb: number | null;
  ramMaxKb: number | null;
  ramBreakdown: RamAllocationBreakdown | null;
  cpuIdlePercent: number | null;
  cpuInferencePercent: number | null;
  wakeWordLatencyMs: number | null;

  // Wake word & audio
  wakeWord: string;
  kwsModelStatus: string;
  detectionConfidence: number | null;
  audioInputStatus: string;
  sampleRateHz: number | null;
  audioBufferStatus: string;
  inferenceState: string;
  wakeWordState: WakeWordState;
  lastCommandText: string | null;

  // Accuracy & evaluation
  correctDetections: number | null;
  falseAcceptances: number | null;
  missedDetections: number | null;
  testSamples: number | null;
  validationStatus: ValidationStatus;

  // Physical hardware readings
  temperatureC: number | null;
  servoAngle: number;
  hazardActive: boolean;
  servoPending: boolean;
  leds: [boolean, boolean, boolean, boolean, boolean];
  ledsPending: boolean;
  buzzerActive: boolean;
  buzzerPending: boolean;
  oledText: string;
  oledPending: boolean;

  // Component health
  components: HardwareComponentsState;
  lastTelemetryTimestamp: number | null;
}

export interface TelemetryHistoryPoint {
  time: string;
  ramKb: number | null;
  cpuIdle: number | null;
  cpuInference: number | null;
  latencyMs: number | null;
}

export interface ActivityLogEntry {
  timestamp: string;
  message: string;
}

export interface MissionApplication {
  id: MissionId;
  title: string;
  shortCode: string;
  category: Exclude<MissionCategory, 'All Missions' | 'Hardware Ready'>;
  description: string;
  features: string[];
  hardwareRequired: Array<keyof HardwareComponentsState>;
  hardwareSummary: string;
  exampleCommands: string[];
  accentTag: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'error' | 'info';
}

export interface SystemNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export interface CommandPayload {
  type: 'command';
  requestId: string;
  action:
    | 'LED_SET'
    | 'LED_ALL_ON'
    | 'LED_ALL_OFF'
    | 'SERVO'
    | 'BUZZER_TEST'
    | 'BUZZER_ALERT'
    | 'OLED_MESSAGE'
    | 'SET_MISSION'
    | 'PING';
  index?: number;
  state?: boolean;
  angle?: number;
  message?: string;
  missionId?: MissionId;
}
