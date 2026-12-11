import { MissionApplication } from '../types/jarvis';

export const LED_METADATA = [
  { index: 0, label: 'LED 1', colorName: 'Red', hex: '#ff4d4d', role: 'Emergency / Thermal Alert' },
  { index: 1, label: 'LED 2', colorName: 'Green', hex: '#3ee87a', role: 'System Nominal / Ready' },
  { index: 2, label: 'LED 3', colorName: 'Blue', hex: '#4db8ff', role: 'Comms / Tracking Active' },
  { index: 3, label: 'LED 4', colorName: 'Yellow', hex: '#ffd84d', role: 'Warning / Standby' },
  { index: 4, label: 'LED 5', colorName: 'White', hex: '#f4f7f5', role: 'Mission Cabin Lighting' },
] as const;

export const MISSION_APPLICATIONS: MissionApplication[] = [
  {
    id: 'astronaut-assistant',
    title: 'ASTRONAUT MISSION ASSISTANT',
    shortCode: 'CREW-01',
    category: 'Spacecraft',
    description: 'Hands-free voice control for simulated spacecraft operations.',
    features: [
      'Cabin temperature monitoring',
      'Mission status',
      'Voice-controlled mission lighting',
      'Equipment status',
      'Emergency alert simulation',
    ],
    hardwareRequired: ['esp32', 'inmp441', 'ds18b20', 'oled', 'leds', 'buzzer'],
    hardwareSummary: 'ESP32-S3 · INMP441 · DS18B20 · OLED · 5× LED · Buzzer',
    exampleCommands: [
      'Hey Jarvis, check cabin temperature.',
      'Hey Jarvis, activate mission lights.',
      'Hey Jarvis, mission status.',
    ],
    accentTag: 'Spacecraft Operations',
  },
  {
    id: 'satellite-ground',
    title: 'SATELLITE GROUND STATION',
    shortCode: 'SAT-02',
    category: 'Satellite',
    description: 'Voice-controlled simulated satellite and antenna operations.',
    features: [
      'Antenna positioning using SG90 servo',
      'Satellite status display',
      'Communication status simulation',
      'Orbit information display',
    ],
    hardwareRequired: ['esp32', 'inmp441', 'servo', 'oled', 'leds'],
    hardwareSummary: 'ESP32-S3 · INMP441 · SG90 Servo · OLED · LEDs',
    exampleCommands: [
      'Hey Jarvis, position antenna.',
      'Hey Jarvis, satellite status.',
      'Hey Jarvis, activate tracking.',
    ],
    accentTag: 'Orbital Telemetry',
  },
  {
    id: 'hazardous-env',
    title: 'HAZARDOUS ENVIRONMENT MONITORING',
    shortCode: 'HAZ-03',
    category: 'Spacecraft',
    description: 'Hands-free monitoring and alert simulation for remote industrial environments.',
    features: [
      'Temperature monitoring (DS18B20)',
      'Warning indicators',
      'LED-based status alerts',
      'Voice-controlled emergency notifications',
    ],
    hardwareRequired: ['esp32', 'inmp441', 'ds18b20', 'leds', 'buzzer', 'oled'],
    hardwareSummary: 'ESP32-S3 · INMP441 · DS18B20 · Alert LEDs · Buzzer',
    exampleCommands: [
      'Hey Jarvis, check temperature.',
      'Hey Jarvis, activate warning.',
      'Hey Jarvis, system status.',
    ],
    accentTag: 'Thermal & Safety',
  },
  {
    id: 'scientific-expedition',
    title: 'REMOTE SCIENTIFIC EXPEDITION',
    shortCode: 'EXP-04',
    category: 'Expedition',
    description: 'Voice-controlled scientific equipment and expedition monitoring.',
    features: [
      'Temperature monitoring',
      'Equipment status',
      'Mission lighting',
      'Servo-controlled equipment positioning',
      'Voice-triggered status reports',
    ],
    hardwareRequired: ['esp32', 'inmp441', 'ds18b20', 'servo', 'oled', 'leds'],
    hardwareSummary: 'ESP32-S3 · INMP441 · DS18B20 · SG90 Servo · OLED · LEDs',
    exampleCommands: [
      'Hey Jarvis, start expedition mode.',
      'Hey Jarvis, show equipment status.',
      'Hey Jarvis, activate exploration lights.',
    ],
    accentTag: 'Field Science',
  },
];

export interface SearchableEntry {
  id: string;
  label: string;
  category: 'Mission' | 'Command' | 'Panel';
  targetId: string;
  detail: string;
}

export const SEARCH_REGISTRY: SearchableEntry[] = [
  ...MISSION_APPLICATIONS.map((m) => ({
    id: `mission-${m.id}`,
    label: m.title,
    category: 'Mission' as const,
    targetId: m.id,
    detail: m.description,
  })),
  ...MISSION_APPLICATIONS.flatMap((m) =>
    m.exampleCommands.map((cmd, i) => ({
      id: `cmd-${m.id}-${i}`,
      label: cmd,
      category: 'Command' as const,
      targetId: m.id,
      detail: `Voice command for ${m.title}`,
    })),
  ),
  {
    id: 'panel-hardware',
    label: 'Hardware Control Panel (LEDs, Servo, Buzzer, OLED)',
    category: 'Panel',
    targetId: 'panel:hardware',
    detail: 'Direct ESP32-S3 actuator & display controls',
  },
  {
    id: 'panel-analytics',
    label: 'Performance Analytics (RAM, CPU, KWS Evaluation)',
    category: 'Panel',
    targetId: 'panel:analytics',
    detail: '256 KB RAM budget, 10% idle CPU target, FAR/FRR metrics',
  },
  {
    id: 'panel-bridge',
    label: 'ESP32-S3 USB Serial & Python Bridge Setup',
    category: 'Panel',
    targetId: 'panel:bridge',
    detail: 'Connect WebSocket bridge or Web Serial in LIVE mode',
  },
];
