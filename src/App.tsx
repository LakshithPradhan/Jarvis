import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, Link2, Sparkles, Terminal } from 'lucide-react';
import {
  MISSION_APPLICATIONS,
  SearchableEntry,
} from './data/missions';
import {
  ActivityLogEntry,
  CommandPayload,
  ConnectionTransport,
  MissionApplication,
  MissionCategory,
  MissionId,
  OperationMode,
  SystemNotification,
  TelemetryHistoryPoint,
  TelemetryState,
  ToastMessage,
} from './types/jarvis';
import {
  connectBluetooth,
  connectDirectWebSerial,
  createDemoTelemetry,
  createLiveInitialTelemetry,
  parseBridgeJsonPacket,
  WebBluetoothHandle,
  WebSerialHandle,
} from './services/jarvisConnection';
import { jarvisAudio } from './services/audioEngine';
import { TopNav } from './components/layout/TopNav';
import { SpacecraftHeroCanvas } from './components/three/SpacecraftHeroCanvas';
import {
  DetectionAccuracyCard,
  HardwareTelemetryCard,
  SystemPerformanceCard,
  WakeWordCard,
} from './components/hero/TelemetryCards';
import { MissionApplicationsSection } from './components/missions/MissionApplicationsSection';
import { HardwareControlModal } from './components/panels/HardwareControlModal';
import { PerformanceAnalyticsModal } from './components/panels/PerformanceAnalyticsModal';
import { BridgeSetupModal } from './components/panels/BridgeSetupModal';
import { MissionWorkspaceModal } from './components/panels/MissionWorkspaceModal';
import { CustomCursor } from './components/ui/CustomCursor';
import { ToastPill } from './components/ui/ToastPill';

function formatClockTime(date = new Date()): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const [mode, setMode] = useState<OperationMode>('DEMO');
  const [transport, setTransport] = useState<ConnectionTransport>('SIMULATED');
  const [wsUrl, setWsUrl] = useState('ws://localhost:8765');

  const [telemetry, setTelemetry] = useState<TelemetryState>(() => createDemoTelemetry());
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [bluetoothConnecting, setBluetoothConnecting] = useState(false);
  const [bluetoothDeviceName, setBluetoothDeviceName] = useState('Jarvis-Station');
  const [history, setHistory] = useState<TelemetryHistoryPoint[]>(() => {
    const now = Date.now();
    return Array.from({ length: 12 }, (_, idx) => ({
      time: formatClockTime(new Date(now - (11 - idx) * 2000)),
      ramKb: Number((181 + Math.sin(idx * 0.7) * 4.5).toFixed(1)),
      cpuIdle: Number((6.2 + Math.cos(idx * 0.6) * 1.1).toFixed(1)),
      cpuInference: Number((33 + Math.sin(idx * 0.9) * 3.5).toFixed(1)),
      latencyMs: Math.round(66 + Math.cos(idx * 0.8) * 6),
    }));
  });

  const [activeMissionId, setActiveMissionId] = useState<MissionId>('astronaut-assistant');
  const [activeFilter, setActiveFilter] = useState<MissionCategory>('All Missions');
  const [pageIndex, setPageIndex] = useState(0);
  const [cardsPerPage, setCardsPerPage] = useState(3);

  const [hoveringSpacecraft, setHoveringSpacecraft] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Modals
  const [hardwareModalOpen, setHardwareModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [bridgeModalOpen, setBridgeModalOpen] = useState(false);
  const [openedMissionModal, setOpenedMissionModal] = useState<MissionApplication | null>(null);

  // Toast & Notifications
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [notifications, setNotifications] = useState<SystemNotification[]>([
    {
      id: 'init-1',
      title: 'JARVIS Mission Control Ready',
      detail: 'Running in DEMO MODE with simulated telemetry. Connect ESP32-S3 for LIVE mode.',
      timestamp: formatClockTime(),
      level: 'info',
    },
  ]);

  const toastTimerRef = useRef<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const serialRef = useRef<WebSerialHandle | null>(null);
  const bluetoothRef = useRef<WebBluetoothHandle | null>(null);
  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;
  const hazardActiveRef = useRef(telemetry.hazardActive);
  hazardActiveRef.current = telemetry.hazardActive;
  const pendingTimersRef = useRef<Map<string, number>>(new Map());

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'success') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: `${Date.now()}-${Math.random()}`, text, variant });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    [],
  );

  const pushNotification = useCallback(
    (title: string, detail: string, level: SystemNotification['level'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          title,
          detail,
          timestamp: formatClockTime(),
          level,
        },
        ...prev.slice(0, 19),
      ]);
    },
    [],
  );

  // Responsive cards-per-page calculation
  useEffect(() => {
    const updateCount = () => {
      if (window.innerWidth >= 1280) setCardsPerPage(3);
      else if (window.innerWidth >= 768) setCardsPerPage(2);
      else setCardsPerPage(4); // mobile uses horizontal scroll-snap row showing all filtered
    };
    updateCount();
    window.addEventListener('resize', updateCount);
    return () => window.removeEventListener('resize', updateCount);
  }, []);

  // Escape key closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHardwareModalOpen(false);
        setAnalyticsModalOpen(false);
        setBridgeModalOpen(false);
        setOpenedMissionModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // DEMO MODE simulated telemetry stream (strictly disabled in LIVE mode)
  useEffect(() => {
    if (mode !== 'DEMO') return;
    const interval = window.setInterval(() => {
      setTelemetry((prev) => {
        const nextRam = Number(
          Math.max(174, Math.min(206, (prev.ramKb ?? 184) + (Math.random() - 0.5) * 2.8)).toFixed(
            1,
          ),
        );
        const nextCpuIdle = Number(
          Math.max(4.5, Math.min(8.8, (prev.cpuIdlePercent ?? 6.4) + (Math.random() - 0.5) * 0.7)).toFixed(
            1,
          ),
        );
        const nextCpuInf = Number(
          Math.max(28, Math.min(44, (prev.cpuInferencePercent ?? 34) + (Math.random() - 0.5) * 3.2)).toFixed(
            1,
          ),
        );
        const nextLatency = Math.round(
          Math.max(52, Math.min(89, (prev.wakeWordLatencyMs ?? 68) + (Math.random() - 0.5) * 6)),
        );
        const nextTemp = Number(
          Math.max(20.5, Math.min(28.5, (prev.temperatureC ?? 23.4) + (Math.random() - 0.5) * 0.25)).toFixed(
            2,
          ),
        );

        const point: TelemetryHistoryPoint = {
          time: formatClockTime(),
          ramKb: nextRam,
          cpuIdle: nextCpuIdle,
          cpuInference: nextCpuInf,
          latencyMs: nextLatency,
        };
        setHistory((h) => [...h.slice(-23), point]);

        return {
          ...prev,
          ramKb: nextRam,
          ramMaxKb: Math.max(prev.ramMaxKb ?? 0, nextRam),
          cpuIdlePercent: nextCpuIdle,
          cpuInferencePercent: nextCpuInf,
          wakeWordLatencyMs: nextLatency,
          temperatureC: nextTemp,
          lastTelemetryTimestamp: Date.now(),
        };
      });
    }, 2200);

    return () => window.clearInterval(interval);
  }, [mode]);

  const disconnectLiveTransports = useCallback(async () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (serialRef.current) {
      await serialRef.current.close();
      serialRef.current = null;
    }
    if (bluetoothRef.current) {
      const handle = bluetoothRef.current;
      bluetoothRef.current = null;
      await handle.close();
    }
    pendingTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    pendingTimersRef.current.clear();
  }, []);

  const handleIncomingLivePacket = useCallback(
    (raw: Record<string, unknown>) => {
      const parsed = parseBridgeJsonPacket(raw, telemetryRef.current);
      if (typeof raw.log === 'string') {
        setActivityLog((entries) => [
          ...entries.slice(-99),
          { timestamp: formatClockTime(), message: raw.log as string },
        ]);
      }

      const previousHazardState = hazardActiveRef.current;
      if (typeof parsed.patch?.hazardActive === 'boolean') {
        hazardActiveRef.current = parsed.patch.hazardActive;
      }
      if (parsed.patch?.hazardActive && !previousHazardState) {
        jarvisAudio.playTone('alert', soundMuted);
        showToast('Hazard warning received from Jarvis-Station', 'error');
        pushNotification('Hazard Alert', 'Incoming telemetry marked a hazard as active.', 'error');
      }

      if (parsed.kind === 'error') {
        showToast(parsed.ackMessage || 'Hardware bridge error', 'error');
        pushNotification('Bridge Error', parsed.ackMessage || 'Unknown error', 'error');
        return;
      }

      if (parsed.kind === 'ack') {
        if (parsed.ackRequestId && pendingTimersRef.current.has(parsed.ackRequestId)) {
          window.clearTimeout(pendingTimersRef.current.get(parsed.ackRequestId));
          pendingTimersRef.current.delete(parsed.ackRequestId);
        }
        if (parsed.patch) {
          setTelemetry((prev) => ({ ...prev, ...parsed.patch }));
        }
        if (parsed.ackSuccess) {
          jarvisAudio.playTone('confirm', soundMuted);
          showToast(parsed.ackMessage || 'Command confirmed by ESP32-S3', 'success');
        } else {
          jarvisAudio.playTone('alert', soundMuted);
          showToast(parsed.ackMessage || 'Hardware command rejected', 'error');
        }
        return;
      }

      if (parsed.patch) {
        setTelemetry((prev) => {
          const next = { ...prev, ...parsed.patch };
          if (
            next.ramKb !== null ||
            next.cpuIdlePercent !== null ||
            next.wakeWordLatencyMs !== null
          ) {
            setHistory((h) => [
              ...h.slice(-23),
              {
                time: formatClockTime(),
                ramKb: next.ramKb,
                cpuIdle: next.cpuIdlePercent,
                cpuInference: next.cpuInferencePercent,
                latencyMs: next.wakeWordLatencyMs,
              },
            ]);
          }
          return next;
        });

        if (parsed.patch.wakeWordState === 'WAKE WORD DETECTED') {
          jarvisAudio.playTone('wake', soundMuted);
          showToast('JARVIS activated successfully', 'success');
          pushNotification('Wake Word Detected', 'ESP32-S3 triggered local JARVIS KWS', 'success');
        } else if (parsed.commandText) {
          showToast(`Command received: ${parsed.commandText}`, 'info');
        }
      }
    },
    [pushNotification, showToast, soundMuted],
  );

  const switchMode = useCallback(
    async (nextMode: OperationMode) => {
      if (nextMode === mode) return;
      await disconnectLiveTransports();
      setMode(nextMode);

      if (nextMode === 'DEMO') {
        setTransport('SIMULATED');
        setTelemetry(createDemoTelemetry());
        const now = Date.now();
        setHistory(
          Array.from({ length: 12 }, (_, idx) => ({
            time: formatClockTime(new Date(now - (11 - idx) * 2000)),
            ramKb: Number((181 + Math.sin(idx * 0.7) * 4.5).toFixed(1)),
            cpuIdle: Number((6.2 + Math.cos(idx * 0.6) * 1.1).toFixed(1)),
            cpuInference: Number((33 + Math.sin(idx * 0.9) * 3.5).toFixed(1)),
            latencyMs: Math.round(66 + Math.cos(idx * 0.8) * 6),
          })),
        );
        showToast('Switched to DEMO MODE (Simulated)', 'info');
        pushNotification('Mode Changed', 'DEMO MODE active with simulated telemetry.', 'info');
      } else {
        setTransport('DISCONNECTED');
        setTelemetry(createLiveInitialTelemetry());
        setHistory([]);
        showToast('LIVE MODE active — awaiting ESP32-S3 link', 'info');
        pushNotification('LIVE Mode Active', 'Waiting for Python WebSocket Bridge or Web Serial.', 'warning');
      }
    },
    [disconnectLiveTransports, mode, pushNotification, showToast],
  );

  const connectWebSocketBridge = useCallback(async () => {
    await disconnectLiveTransports();
    setMode('LIVE');
    setTelemetry(createLiveInitialTelemetry());
    setHistory([]);

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setTransport('WEBSOCKET_BRIDGE');
        showToast('Connected to local Python Bridge', 'success');
        pushNotification('WebSocket Bridge Connected', `Streaming from ${wsUrl}`, 'success');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as Record<string, unknown>;
          handleIncomingLivePacket(data);
        } catch {
          // Ignore malformed JSON frames
        }
      };

      ws.onerror = () => {
        showToast('Python Bridge connection failed', 'error');
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          setTransport('DISCONNECTED');
          setTelemetry((prev) => ({
            ...prev,
            components: { ...prev.components, esp32: 'DISCONNECTED' },
          }));
          showToast('ESP32 bridge disconnected', 'error');
        }
      };
    } catch {
      showToast('Invalid WebSocket bridge URL', 'error');
    }
  }, [disconnectLiveTransports, handleIncomingLivePacket, pushNotification, showToast, wsUrl]);

  const connectWebSerial = useCallback(async () => {
    await disconnectLiveTransports();
    setMode('LIVE');
    setTelemetry(createLiveInitialTelemetry());
    setHistory([]);

    try {
      const handle = await connectDirectWebSerial(
        handleIncomingLivePacket,
        (reason) => {
          serialRef.current = null;
          setTransport('DISCONNECTED');
          setTelemetry((prev) => ({
            ...prev,
            components: { ...prev.components, esp32: 'DISCONNECTED' },
          }));
          showToast(reason ? `ESP32 disconnected: ${reason}` : 'ESP32 disconnected', 'error');
        },
        115200,
      );
      serialRef.current = handle;
      setTransport('WEB_SERIAL');
      setTelemetry((prev) => ({
        ...prev,
        kwsModelStatus: 'SERIAL LINK OPEN (AWAITING PACKETS)',
        components: { ...prev.components, esp32: 'CONNECTED' },
      }));
      showToast('USB Serial connected to ESP32-S3', 'success');
      pushNotification('Web Serial Active', 'Direct 115200 baud link established.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'USB Serial connection cancelled', 'error');
    }
  }, [disconnectLiveTransports, handleIncomingLivePacket, pushNotification, showToast]);

  const connectBluetoothStation = useCallback(async () => {
    setBluetoothConnecting(true);
    const connectionPromise = connectBluetooth(
      handleIncomingLivePacket,
      (reason) => {
        bluetoothRef.current = null;
        setTransport('DISCONNECTED');
        setTelemetry((prev) => ({
          ...prev,
          components: { ...prev.components, esp32: 'DISCONNECTED' },
        }));
        showToast(reason || 'Jarvis-Station disconnected', 'error');
      },
    );
    await disconnectLiveTransports();
    setMode('LIVE');
    setTransport('DISCONNECTED');
    setTelemetry(createLiveInitialTelemetry());
    setHistory([]);

    try {
      const handle = await connectionPromise;
      bluetoothRef.current = handle;
      setBluetoothDeviceName(handle.deviceName);
      setTransport('WEB_BLUETOOTH');
      setTelemetry((prev) => ({
        ...prev,
        kwsModelStatus: 'BLUETOOTH LINK OPEN (AWAITING PACKETS)',
        components: { ...prev.components, esp32: 'CONNECTED' },
      }));
      showToast(`Connected to ${handle.deviceName} over Bluetooth`, 'success');
      pushNotification('Bluetooth Connected', `${handle.deviceName} is streaming BLE telemetry.`, 'success');
    } catch (error) {
      setTransport('DISCONNECTED');
      showToast(error instanceof Error ? error.message : 'Bluetooth connection failed', 'error');
    } finally {
      setBluetoothConnecting(false);
    }
  }, [disconnectLiveTransports, handleIncomingLivePacket, pushNotification, showToast]);

  const handleDisconnectLive = useCallback(async () => {
    await disconnectLiveTransports();
    setTransport('DISCONNECTED');
    setTelemetry(createLiveInitialTelemetry());
    showToast('ESP32 disconnected', 'info');
  }, [disconnectLiveTransports, showToast]);

  // Unified Hardware Command Dispatcher (strict confirmation discipline in LIVE mode)
  const sendHardwareCommand = useCallback(
    async (partialCmd: Omit<CommandPayload, 'type' | 'requestId'>) => {
      const requestId = `cmd-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const payload: CommandPayload = {
        type: 'command',
        requestId,
        ...partialCmd,
      };

      // DEMO MODE: simulate physical ESP32 latency & confirmation
      if (mode === 'DEMO') {
        if (partialCmd.action === 'LED_SET' && typeof partialCmd.index === 'number') {
          setTelemetry((prev) => {
            const nextLeds: [boolean, boolean, boolean, boolean, boolean] = [...prev.leds];
            nextLeds[partialCmd.index!] = Boolean(partialCmd.state);
            return { ...prev, leds: nextLeds };
          });
          jarvisAudio.playTone('confirm', soundMuted);
          showToast(`[SIMULATED] LED ${partialCmd.index + 1} updated`, 'success');
        } else if (partialCmd.action === 'LED_ALL_ON') {
          setTelemetry((prev) => ({ ...prev, leds: [true, true, true, true, true] }));
          jarvisAudio.playTone('confirm', soundMuted);
          showToast('[SIMULATED] LEDs activated', 'success');
        } else if (partialCmd.action === 'LED_ALL_OFF') {
          setTelemetry((prev) => ({ ...prev, leds: [false, false, false, false, false] }));
          jarvisAudio.playTone('confirm', soundMuted);
          showToast('[SIMULATED] All LEDs turned off', 'info');
        } else if (partialCmd.action === 'SERVO' && typeof partialCmd.angle === 'number') {
          setTelemetry((prev) => ({ ...prev, servoAngle: partialCmd.angle! }));
          jarvisAudio.playTone('confirm', soundMuted);
          showToast(`[SIMULATED] Antenna position updated (${partialCmd.angle}°)`, 'success');
        } else if (partialCmd.action === 'BUZZER_TEST') {
          setTelemetry((prev) => ({ ...prev, buzzerActive: true }));
          jarvisAudio.playTone('confirm', soundMuted);
          showToast('[SIMULATED] Buzzer test triggered', 'success');
          window.setTimeout(() => {
            setTelemetry((prev) => ({ ...prev, buzzerActive: false }));
          }, 800);
        } else if (partialCmd.action === 'BUZZER_ALERT') {
          setTelemetry((prev) => ({ ...prev, buzzerActive: true }));
          jarvisAudio.playTone('alert', soundMuted);
          showToast('[SIMULATED] Emergency alert active', 'error');
          window.setTimeout(() => {
            setTelemetry((prev) => ({ ...prev, buzzerActive: false }));
          }, 1600);
        } else if (partialCmd.action === 'OLED_MESSAGE' && partialCmd.message) {
          setTelemetry((prev) => ({ ...prev, oledText: partialCmd.message! }));
          jarvisAudio.playTone('confirm', soundMuted);
          showToast('[SIMULATED] OLED display updated', 'success');
        }
        return;
      }

      // LIVE MODE: Require active link and wait for real ESP32 ack
      const isLiveConnected =
        (transport === 'WEBSOCKET_BRIDGE' && wsRef.current?.readyState === WebSocket.OPEN) ||
        (transport === 'WEB_SERIAL' && serialRef.current !== null) ||
        (transport === 'WEB_BLUETOOTH' && bluetoothRef.current !== null);

      if (!isLiveConnected) {
        showToast('ESP32 disconnected — cannot send command', 'error');
        return;
      }

      // Mark pending state without faking success
      setTelemetry((prev) => ({
        ...prev,
        ledsPending:
          partialCmd.action.startsWith('LED') ? true : prev.ledsPending,
        servoPending: partialCmd.action === 'SERVO' ? true : prev.servoPending,
        buzzerPending: partialCmd.action.startsWith('BUZZER') ? true : prev.buzzerPending,
        oledPending: partialCmd.action === 'OLED_MESSAGE' ? true : prev.oledPending,
      }));

      const timer = window.setTimeout(() => {
        pendingTimersRef.current.delete(requestId);
        setTelemetry((prev) => ({
          ...prev,
          ledsPending: false,
          servoPending: false,
          buzzerPending: false,
          oledPending: false,
        }));
        showToast('No ESP32 confirmation received (timeout)', 'error');
      }, 3200);
      pendingTimersRef.current.set(requestId, timer);

      try {
        if (transport === 'WEBSOCKET_BRIDGE' && wsRef.current) {
          wsRef.current.send(JSON.stringify(payload));
        } else if (transport === 'WEB_SERIAL' && serialRef.current) {
          await serialRef.current.sendCommand(payload);
        } else if (transport === 'WEB_BLUETOOTH' && bluetoothRef.current) {
          await bluetoothRef.current.sendCommand(payload);
        }
      } catch {
        window.clearTimeout(timer);
        pendingTimersRef.current.delete(requestId);
        setTelemetry((prev) => ({
          ...prev,
          ledsPending: false,
          servoPending: false,
          buzzerPending: false,
          oledPending: false,
        }));
        showToast('Hardware command dispatch failed', 'error');
      }
    },
    [mode, showToast, soundMuted, transport],
  );

  // Trigger simulated Wake Word activation in DEMO mode
  const handleTriggerDemoWake = useCallback(() => {
    if (mode !== 'DEMO') return;
    jarvisAudio.playTone('wake', soundMuted);
    setTelemetry((prev) => ({
      ...prev,
      wakeWordState: 'WAKE WORD DETECTED',
      detectionConfidence: 0.94,
    }));
    showToast('JARVIS activated successfully', 'success');
    pushNotification('Wake Word Activated', 'Simulated "JARVIS" keyword recognized (68 ms).', 'success');

    window.setTimeout(() => {
      setTelemetry((prev) => ({
        ...prev,
        wakeWordState: 'COMMAND RECEIVED',
        lastCommandText: 'System telemetry nominal',
      }));
    }, 1100);

    window.setTimeout(() => {
      setTelemetry((prev) => ({
        ...prev,
        wakeWordState: 'LISTENING',
      }));
    }, 2800);
  }, [mode, pushNotification, showToast, soundMuted]);

  const handleRunDemoEvaluation = useCallback(() => {
    if (mode !== 'DEMO') return;
    setTelemetry((prev) => ({
      ...prev,
      validationStatus: 'VALIDATION IN PROGRESS',
    }));
    showToast('Running wake-word evaluation suite...', 'info');
    window.setTimeout(() => {
      setTelemetry((prev) => ({
        ...prev,
        correctDetections: 47,
        falseAcceptances: 1,
        missedDetections: 2,
        testSamples: 50,
        validationStatus: 'TEST COMPLETED',
      }));
      jarvisAudio.playTone('confirm', soundMuted);
      showToast('Evaluation complete (50 samples)', 'success');
    }, 1100);
  }, [mode, showToast, soundMuted]);

  const handleToggleMic = useCallback(async () => {
    if (micEnabled) {
      jarvisAudio.disableMicrophone();
      setMicEnabled(false);
      showToast('Browser microphone muted', 'info');
    } else {
      try {
        await jarvisAudio.enableMicrophone();
        setMicEnabled(true);
        showToast('Live Web Audio microphone active', 'success');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Microphone permission denied',
          'error',
        );
      }
    }
  }, [micEnabled, showToast]);

  // Mission filtering & pagination
  const filteredMissions = useMemo(() => {
    if (activeFilter === 'All Missions') return MISSION_APPLICATIONS;
    if (activeFilter === 'Hardware Ready') {
      return MISSION_APPLICATIONS.filter((m) =>
        m.hardwareRequired.every((key) => telemetry.components[key] === 'CONNECTED'),
      );
    }
    return MISSION_APPLICATIONS.filter((m) => m.category === activeFilter);
  }, [activeFilter, telemetry.components]);

  const totalPages = Math.max(1, Math.ceil(filteredMissions.length / cardsPerPage));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const visibleMissions = useMemo(() => {
    const start = safePageIndex * cardsPerPage;
    return filteredMissions.slice(start, start + cardsPerPage);
  }, [cardsPerPage, filteredMissions, safePageIndex]);

  const handleSelectFilter = (filter: MissionCategory) => {
    setActiveFilter(filter);
    setPageIndex(0);
    showToast(`Filter: ${filter}`, 'info');
  };

  const handleOpenMission = (mission: MissionApplication) => {
    setActiveMissionId(mission.id);
    setOpenedMissionModal(mission);
    showToast(`Mission mode: ${mission.shortCode}`, 'success');
  };

  const handleRunMissionVoiceCommand = (commandText: string, mission: MissionApplication) => {
    if (mode === 'DEMO') {
      jarvisAudio.playTone('wake', soundMuted);
      setTelemetry((prev) => ({
        ...prev,
        wakeWordState: 'COMMAND RECEIVED',
        lastCommandText: commandText,
      }));
      const lower = commandText.toLowerCase();
      if (lower.includes('light')) {
        void sendHardwareCommand({ action: 'LED_SET', index: 4, state: true });
      } else if (lower.includes('warning') || lower.includes('alert')) {
        void sendHardwareCommand({ action: 'LED_SET', index: 0, state: true });
        void sendHardwareCommand({ action: 'BUZZER_ALERT' });
      } else if (lower.includes('antenna') || lower.includes('position')) {
        void sendHardwareCommand({ action: 'SERVO', angle: 135 });
      } else {
        void sendHardwareCommand({
          action: 'OLED_MESSAGE',
          message: `${mission.shortCode}: OK`,
        });
      }
      showToast(`Command received: ${commandText}`, 'success');
      window.setTimeout(() => {
        setTelemetry((prev) => ({ ...prev, wakeWordState: 'LISTENING' }));
      }, 2200);
    } else {
      void sendHardwareCommand({
        action: 'OLED_MESSAGE',
        message: commandText.slice(0, 20),
      });
    }
  };

  const handleSelectSearchResult = (entry: SearchableEntry) => {
    if (entry.targetId === 'panel:hardware') {
      setHardwareModalOpen(true);
    } else if (entry.targetId === 'panel:analytics') {
      setAnalyticsModalOpen(true);
    } else if (entry.targetId === 'panel:bridge') {
      setBridgeModalOpen(true);
    } else {
      const mission = MISSION_APPLICATIONS.find((m) => m.id === entry.targetId);
      if (mission) {
        handleOpenMission(mission);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white px-2 sm:px-4 py-2 sm:py-4">
      <CustomCursor hoveringSpacecraft={hoveringSpacecraft} disabled={reducedMotion} />

      {/* Outer Rounded Artboard */}
      <div className={`max-w-[1460px] mx-auto rounded-[2.4rem] overflow-hidden bg-[#050505] border shadow-[0_30px_100px_rgba(0,0,0,0.8)] ${telemetry.hazardActive ? 'border-red-500 ring-2 ring-red-500/70' : 'border-white/10'}`}>
        {/* === HERO SECTION (~61% desktop composition, sage-green gradient) === */}
        <motion.main
          initial={reducedMotion ? false : { filter: 'blur(10px)', opacity: 0.7 }}
          animate={{ filter: 'blur(0px)', opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className={`relative rounded-[2.4rem] bg-gradient-to-br from-[#7f9484] via-[#8ea192] to-[#a2ae9f] overflow-hidden ${telemetry.hazardActive ? 'ring-2 ring-inset ring-red-500' : ''}`}
        >
          {/* Subtle atmospheric radial luminance */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(255,255,255,0.18)_0%,rgba(127,148,132,0.05)_48%,rgba(18,28,22,0.22)_100%)]"
          />

          {/* Top Navigation */}
          <TopNav
            mode={mode}
            transport={transport}
            esp32Connected={telemetry.components.esp32 === 'CONNECTED'}
            bluetoothConnected={transport === 'WEB_BLUETOOTH'}
            bluetoothConnecting={bluetoothConnecting}
            bluetoothDeviceName={bluetoothDeviceName}
            wakeWordActivated={telemetry.wakeWordState === 'WAKE WORD DETECTED' || telemetry.wakeWordState === 'COMMAND RECEIVED'}
            notifications={notifications}
            onBackReset={() => {
              setActiveFilter('All Missions');
              setPageIndex(0);
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast('Mission Control overview active', 'info');
            }}
            onSelectSearchResult={handleSelectSearchResult}
            onOpenSettings={() => setBridgeModalOpen(true)}
            onOpenHardware={() => setHardwareModalOpen(true)}
            onOpenAnalytics={() => setAnalyticsModalOpen(true)}
            onToggleMode={() => void switchMode(mode === 'DEMO' ? 'LIVE' : 'DEMO')}
            onConnectBluetooth={() => void connectBluetoothStation()}
          />

          {telemetry.hazardActive && (
            <div
              role="alert"
              className="relative z-30 mx-4 sm:mx-7 mb-3 flex items-center gap-2 rounded-xl border border-red-300/70 bg-red-950/85 px-4 py-2.5 text-xs font-mono font-semibold uppercase text-red-100 shadow-lg"
            >
              <Activity className="h-4 w-4 shrink-0 text-red-300" />
              <span>Hazard warning active · Jarvis-Station reports unsafe conditions</span>
            </div>
          )}

          {/* Central Interactive 3D Spacecraft Viewport (Desktop: full-bleed center stage; Mobile: dedicated block below headline) */}
          <div className="hidden lg:block absolute inset-x-0 top-20 bottom-10 z-10 pointer-events-auto">
            <SpacecraftHeroCanvas
              wakeWordState={telemetry.wakeWordState}
              servoAngle={telemetry.servoAngle}
              leds={telemetry.leds}
              activeMissionId={activeMissionId}
              reducedMotion={reducedMotion}
              onHoverChange={setHoveringSpacecraft}
            />
          </div>

          {/* Foreground Hero Grid: Headline + Left & Right Telemetry Columns */}
          <div className="relative z-20 pointer-events-none px-4 sm:px-7 pt-3 sm:pt-5 pb-6 sm:pb-8 flex flex-col justify-between lg:min-h-[680px]">
            {/* Top Row: Main Headline + Upper-Right System Performance Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* A. Main Headline */}
              <div className="lg:col-span-5 pointer-events-auto">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="overflow-hidden">
                    <motion.h1
                      initial={reducedMotion ? false : { y: 38, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="text-4xl sm:text-5xl xl:text-[3.4rem] font-light tracking-[0.04em] leading-[1.02] text-white uppercase"
                    >
                      YOUR
                      <br />
                      MISSION CONTROL
                    </motion.h1>
                  </div>

                  <span className="px-3.5 py-1 rounded-full border border-[#dcff3c] text-[#dcff3c] text-[11px] font-mono font-semibold tracking-[0.16em] uppercase self-start mt-1.5">
                    AI POWERED
                  </span>
                </div>

                <motion.p
                  initial={reducedMotion ? false : { y: 18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.18 }}
                  className="text-sm sm:text-base text-white/85 mt-3 max-w-md"
                >
                  Offline intelligence. Real-time mission control.
                </motion.p>

                {/* Visible Mode Pill + Quick Action Controls */}
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => setBridgeModalOpen(true)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      mode === 'DEMO'
                        ? 'bg-[#1c221e]/80 border-[#dcff3c]/60 text-[#dcff3c]'
                        : telemetry.components.esp32 === 'CONNECTED'
                          ? 'bg-[#dcff3c] border-[#dcff3c] text-[#050505]'
                          : 'bg-[#1c221e]/80 border-amber-300/70 text-amber-200'
                    }`}
                  >
                    <Link2 className="w-3 h-3" />
                    <span>
                      {mode === 'DEMO'
                        ? 'DEMO MODE — SIMULATED DATA'
                        : telemetry.components.esp32 === 'CONNECTED'
                          ? 'LIVE MODE — ESP32 CONNECTED'
                          : 'LIVE MODE — AWAITING BRIDGE'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHardwareModalOpen(true)}
                    className="px-3 py-1.5 rounded-full jarvis-glass text-[11px] font-medium text-white hover:bg-white/25 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Terminal className="w-3 h-3 text-[#dcff3c]" />
                    <span>Hardware Controls</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAnalyticsModalOpen(true)}
                    className="px-3 py-1.5 rounded-full jarvis-glass text-[11px] font-medium text-white hover:bg-white/25 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Cpu className="w-3 h-3 text-[#dcff3c]" />
                    <span>Analytics</span>
                  </button>

                  {mode === 'DEMO' && (
                    <button
                      type="button"
                      onClick={handleTriggerDemoWake}
                      className="px-3 py-1.5 rounded-full bg-[#dcff3c] text-[#050505] text-[11px] font-semibold hover:bg-[#e8ff7a] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Simulate Wake Word</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile / Tablet Dedicated 3D Spacecraft Viewport (<= 900px / < lg) */}
              <div className="lg:hidden pointer-events-auto h-[320px] sm:h-[380px] w-full rounded-[1.8rem] overflow-hidden relative">
                <SpacecraftHeroCanvas
                  wakeWordState={telemetry.wakeWordState}
                  servoAngle={telemetry.servoAngle}
                  leds={telemetry.leds}
                  activeMissionId={activeMissionId}
                  reducedMotion={reducedMotion}
                  onHoverChange={setHoveringSpacecraft}
                />
              </div>

              {/* Spacer over 3D Spacecraft on Desktop */}
              <div className="hidden lg:block lg:col-span-3" />

              {/* D. Upper-Right Telemetry Card — System Performance */}
              <div className="lg:col-span-4 pointer-events-auto">
                <SystemPerformanceCard
                  telemetry={telemetry}
                  history={history}
                  onOpenAnalytics={() => setAnalyticsModalOpen(true)}
                />
              </div>
            </div>

            {/* Bottom Row of Hero: Left Telemetry Stack + Center Status Caption + Lower-Right Hardware Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end mt-5 lg:mt-6">
              {/* C + E Left Telemetry Cards */}
              <div className="lg:col-span-4 space-y-4 pointer-events-auto">
                <WakeWordCard
                  telemetry={telemetry}
                  mode={mode}
                  micEnabled={micEnabled}
                  onToggleMic={() => void handleToggleMic()}
                  onTriggerDemoWake={handleTriggerDemoWake}
                  onOpenAnalytics={() => setAnalyticsModalOpen(true)}
                />
              </div>

              <div className="lg:col-span-4 flex flex-col justify-end gap-4 pointer-events-auto">
                <DetectionAccuracyCard
                  telemetry={telemetry}
                  mode={mode}
                  onOpenAnalytics={() => setAnalyticsModalOpen(true)}
                />

                {/* Spacecraft Interaction Status Caption */}
                <div className="hidden lg:flex items-center justify-center pb-1 pointer-events-none">
                  <div className="px-4 py-1.5 rounded-full bg-black/25 border border-white/20 backdrop-blur-md text-[11px] font-mono tracking-[0.14em] text-white flex items-center gap-2">
                    <span className="text-[#dcff3c]">●</span>
                    <span>
                      {hoveringSpacecraft
                        ? 'EXPLORING SPACE · 2.4×'
                        : 'JARVIS SYSTEM ACTIVE'}
                    </span>
                  </div>
                </div>
              </div>

              {/* F. Lower-Right Telemetry Card — Hardware Telemetry */}
              <div className="md:col-span-2 lg:col-span-4 pointer-events-auto">
                <HardwareTelemetryCard
                  telemetry={telemetry}
                  onOpenHardwareControls={() => setHardwareModalOpen(true)}
                />
              </div>
            </div>
          </div>
        </motion.main>

        {/* === LOWER PURE-BLACK SECTION — MISSION APPLICATIONS === */}
        <MissionApplicationsSection
          missions={visibleMissions}
          activeMissionId={activeMissionId}
          activeFilter={activeFilter}
          pageIndex={safePageIndex}
          totalPages={totalPages}
          componentsHealth={telemetry.components}
          onSelectFilter={handleSelectFilter}
          onPageChange={setPageIndex}
          onOpenMission={handleOpenMission}
          onToggleHardwareQuickFilter={() =>
            handleSelectFilter(
              activeFilter === 'Hardware Ready' ? 'All Missions' : 'Hardware Ready',
            )
          }
        />

        {/* Minimal Footer */}
        <footer className="bg-[#050505] border-t border-white/10 px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/45">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-[#dcff3c]" />
            <span>JARVIS · Offline Intelligent Voice Activation &amp; Command System</span>
          </div>
          <div className="font-mono">
            ESP32-S3 · INMP441 · DS18B20 · SSD1306 · SG90 · Local Serial Bridge
          </div>
        </footer>
      </div>

      {/* === INTERACTIVE PANELS / MODALS === */}
      <HardwareControlModal
        open={hardwareModalOpen}
        mode={mode}
        esp32Connected={telemetry.components.esp32 === 'CONNECTED'}
        telemetry={telemetry}
        activityLog={activityLog}
        onClose={() => setHardwareModalOpen(false)}
        onSendCommand={(cmd) => void sendHardwareCommand(cmd)}
      />

      <PerformanceAnalyticsModal
        open={analyticsModalOpen}
        mode={mode}
        telemetry={telemetry}
        history={history}
        micEnabled={micEnabled}
        onToggleMic={() => void handleToggleMic()}
        onRunDemoEvaluation={handleRunDemoEvaluation}
        onClose={() => setAnalyticsModalOpen(false)}
      />

      <BridgeSetupModal
        open={bridgeModalOpen}
        mode={mode}
        transport={transport}
        wsUrl={wsUrl}
        esp32Connected={telemetry.components.esp32 === 'CONNECTED'}
        bluetoothConnected={transport === 'WEB_BLUETOOTH'}
        bluetoothConnecting={bluetoothConnecting}
        bluetoothDeviceName={bluetoothDeviceName}
        reducedMotion={reducedMotion}
        soundMuted={soundMuted}
        onChangeMode={(next) => void switchMode(next)}
        onChangeWsUrl={setWsUrl}
        onConnectWebSocket={() => void connectWebSocketBridge()}
        onConnectWebSerial={() => void connectWebSerial()}
        onConnectBluetooth={() => void connectBluetoothStation()}
        onDisconnectLive={() => void handleDisconnectLive()}
        onToggleReducedMotion={() => setReducedMotion((r) => !r)}
        onToggleSoundMuted={() => setSoundMuted((m) => !m)}
        onClose={() => setBridgeModalOpen(false)}
      />

      <MissionWorkspaceModal
        mission={openedMissionModal}
        mode={mode}
        telemetry={telemetry}
        onClose={() => setOpenedMissionModal(null)}
        onRunVoiceCommand={handleRunMissionVoiceCommand}
        onOpenHardwareControls={() => setHardwareModalOpen(true)}
        onSendCommand={(cmd) => void sendHardwareCommand(cmd)}
      />

      <ToastPill toast={toast} />
    </div>
  );
}
