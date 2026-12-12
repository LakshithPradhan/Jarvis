import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Mic,
  MicOff,
  SlidersHorizontal,
  Thermometer,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { jarvisAudio } from '../../services/audioEngine';
import {
  ComponentHealth,
  OperationMode,
  PerfChartMetric,
  TelemetryHistoryPoint,
  TelemetryState,
} from '../../types/jarvis';

interface AnimatedNumberProps {
  value: number | null;
  decimals?: number;
  suffix?: string;
  fallback?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  suffix = '',
  fallback = 'N/A',
}) => {
  const [display, setDisplay] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null) return;
    let raf = 0;
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    const startTime = performance.now();
    const duration = 360;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (value === null) {
    return <span className="font-mono tabular-nums text-white/60">{fallback}</span>;
  }

  return (
    <span className="font-mono tabular-nums">
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
};

// === CARD C: LEFT TELEMETRY CARD — AI WAKE WORD INTELLIGENCE ===
interface WakeWordCardProps {
  telemetry: TelemetryState;
  mode: OperationMode;
  micEnabled: boolean;
  onToggleMic: () => void;
  onTriggerDemoWake: () => void;
  onOpenAnalytics: () => void;
}

export const WakeWordCard: React.FC<WakeWordCardProps> = ({
  telemetry,
  mode,
  micEnabled,
  onToggleMic,
  onTriggerDemoWake,
  onOpenAnalytics,
}) => {
  const barCount = 24;
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: barCount }, () => 0.18));

  useEffect(() => {
    let raf = 0;
    let phase = 0;
    const update = () => {
      phase += 0.09;
      const liveBars = jarvisAudio.sampleFrequencyBars(barCount);
      if (liveBars) {
        setBars(liveBars);
      } else if (
        mode === 'DEMO' ||
        telemetry.wakeWordState === 'LISTENING' ||
        telemetry.wakeWordState === 'WAKE WORD DETECTED' ||
        telemetry.wakeWordState === 'PROCESSING'
      ) {
        const boost =
          telemetry.wakeWordState === 'WAKE WORD DETECTED' ||
          telemetry.wakeWordState === 'COMMAND RECEIVED'
            ? 0.92
            : telemetry.wakeWordState === 'PROCESSING'
              ? 0.65
              : 0.34;
        setBars(
          Array.from({ length: barCount }, (_, i) => {
            const wave =
              Math.abs(Math.sin(phase + i * 0.42)) * 0.55 +
              Math.abs(Math.cos(phase * 0.7 - i * 0.28)) * 0.35;
            return Math.min(1, Math.max(0.12, wave * boost));
          }),
        );
      } else {
        setBars(Array.from({ length: barCount }, () => 0.1));
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [mode, telemetry.wakeWordState]);

  const isActivated =
    telemetry.wakeWordState === 'WAKE WORD DETECTED' ||
    telemetry.wakeWordState === 'COMMAND RECEIVED';

  const stateBadgeTone =
    telemetry.hazardActive
      ? 'text-red-100 border-red-300/70 bg-red-600/80'
      : telemetry.wakeWordState === 'ERROR'
      ? 'text-[#ff7878] border-[#ff7878]/40 bg-[#ff7878]/15'
      : isActivated
        ? 'text-[#050505] border-[#dcff3c] bg-[#dcff3c]'
        : telemetry.wakeWordState === 'LISTENING'
          ? 'text-[#dcff3c] border-[#dcff3c]/45 bg-[#dcff3c]/15'
          : 'text-white/80 border-white/25 bg-white/10';

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25 }}
      className={`jarvis-glass rounded-[1.75rem] p-4 sm:p-5 flex flex-col justify-between gap-3.5 ${telemetry.hazardActive ? 'ring-2 ring-red-500' : ''}`}
      aria-label="Wake Word Intelligence"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/70">
            AI Wake Engine
          </p>
          <h2 className="text-base sm:text-lg font-semibold text-white mt-0.5">
            Wake Word Intelligence
          </h2>
        </div>

        <button
          type="button"
          onClick={mode === 'DEMO' ? onTriggerDemoWake : onOpenAnalytics}
          title={mode === 'DEMO' ? 'Simulate Wake Word Activation' : 'Open Wake Word Analytics'}
          className="w-9 h-9 rounded-full bg-white text-[#050505] hover:bg-[#dcff3c] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
          aria-label={mode === 'DEMO' ? 'Simulate JARVIS wake word' : 'Open wake word analytics'}
        >
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Wake state & activation banner */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/70">Wake word:</span>
          <span className="text-xs font-mono font-semibold text-white tracking-wider">
            {telemetry.wakeWord}
          </span>
        </div>
        <span
          className={`text-[10px] font-mono font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border transition-colors ${stateBadgeTone}`}
        >
          {telemetry.hazardActive ? 'HAZARD ALERT' : isActivated ? 'JARVIS ACTIVATED' : telemetry.wakeWordState}
        </span>
      </div>

      {/* Audio Waveform Visualizer */}
      <div className="jarvis-glass-dark rounded-2xl p-3">
        <div className="flex items-center justify-between text-[11px] mb-2">
          <span className="text-white/70 truncate pr-2">{telemetry.audioInputStatus}</span>
          <button
            type="button"
            onClick={onToggleMic}
            className={`flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border transition-colors cursor-pointer shrink-0 ${
              micEnabled
                ? 'border-[#dcff3c] text-[#dcff3c] bg-[#dcff3c]/15'
                : 'border-white/25 text-white/75 hover:text-white'
            }`}
          >
            {micEnabled ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            <span>{micEnabled ? 'LIVE MIC' : 'MIC TEST'}</span>
          </button>
        </div>

        <div className="h-12 flex items-end justify-between gap-[3px]" aria-hidden="true">
          {bars.map((val, i) => (
            <div
              key={i}
              className="flex-1 rounded-full transition-[height] duration-75"
              style={{
                height: `${Math.round(val * 100)}%`,
                backgroundColor: isActivated
                  ? '#dcff3c'
                  : i % 3 === 0
                    ? 'rgba(220,255,60,0.85)'
                    : 'rgba(255,255,255,0.58)',
              }}
            />
          ))}
        </div>
      </div>

      {/* KWS Status & Confidence */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-black/20 border border-white/10 px-3 py-2">
          <div className="text-[10px] text-white/60 uppercase tracking-wider">KWS Model</div>
          <div className="font-mono text-[11px] text-white truncate mt-0.5">
            {telemetry.kwsModelStatus}
          </div>
        </div>
        <div className="rounded-xl bg-black/20 border border-white/10 px-3 py-2">
          <div className="text-[10px] text-white/60 uppercase tracking-wider">
            Confidence {mode === 'DEMO' ? '(Sim)' : ''}
          </div>
          <div className="text-sm font-semibold text-[#dcff3c] mt-0.5">
            {telemetry.detectionConfidence !== null ? (
              <AnimatedNumber value={telemetry.detectionConfidence * 100} decimals={1} suffix="%" />
            ) : (
              <span className="font-mono text-xs text-white/60">N/A</span>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
};

// === CARD D: UPPER-RIGHT TELEMETRY CARD — SYSTEM PERFORMANCE ===
interface SystemPerformanceCardProps {
  telemetry: TelemetryState;
  history: TelemetryHistoryPoint[];
  onOpenAnalytics: () => void;
}

export const SystemPerformanceCard: React.FC<SystemPerformanceCardProps> = ({
  telemetry,
  history,
  onOpenAnalytics,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<PerfChartMetric>('RAM');

  const ramPct =
    telemetry.ramKb !== null ? Math.min(100, (telemetry.ramKb / 256) * 100) : 0;
  const cpuPct =
    telemetry.cpuIdlePercent !== null ? Math.min(100, telemetry.cpuIdlePercent) : 0;
  const latencyPct =
    telemetry.wakeWordLatencyMs !== null
      ? Math.min(100, (telemetry.wakeWordLatencyMs / 250) * 100)
      : 0;

  const chartDataKey =
    selectedMetric === 'RAM'
      ? 'ramKb'
      : selectedMetric === 'CPU'
        ? 'cpuIdle'
        : 'latencyMs';

  const hasChartData = history.some((p) => p[chartDataKey] !== null);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.32 }}
      className="jarvis-glass rounded-[1.75rem] p-4 sm:p-5 flex flex-col justify-between gap-3"
      aria-label="System Performance"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/70">
            ESP32-S3 Runtime
          </p>
          <h2 className="text-sm sm:text-base font-semibold uppercase tracking-wide text-white mt-0.5">
            SYSTEM PERFORMANCE
          </h2>
        </div>

        {/* Segmented Control */}
        <div className="flex items-center gap-0.5 p-1 rounded-full bg-black/25 border border-white/15">
          {(['RAM', 'CPU', 'LATENCY'] as PerfChartMetric[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMetric(m)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                selectedMetric === m
                  ? 'bg-[#dcff3c] text-[#050505] font-semibold'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Key Metrics */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-black/20 border border-white/10 p-2.5">
          <div className="text-[10px] text-white/65 uppercase">RAM (&lt;256 KB)</div>
          <div className="text-sm sm:text-base font-semibold text-white mt-0.5">
            <AnimatedNumber value={telemetry.ramKb} decimals={1} suffix=" KB" />
          </div>
          <div className="h-1 rounded-full bg-white/15 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#dcff3c] transition-all duration-300"
              style={{ width: `${ramPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-black/20 border border-white/10 p-2.5">
          <div className="text-[10px] text-white/65 uppercase">Idle CPU (&lt;10%)</div>
          <div className="text-sm sm:text-base font-semibold text-white mt-0.5">
            <AnimatedNumber value={telemetry.cpuIdlePercent} decimals={1} suffix="%" />
          </div>
          <div className="h-1 rounded-full bg-white/15 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#dcff3c] transition-all duration-300"
              style={{ width: `${Math.min(100, cpuPct * 4)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-black/20 border border-white/10 p-2.5">
          <div className="text-[10px] text-white/65 uppercase">Latency</div>
          <div className="text-sm sm:text-base font-semibold text-white mt-0.5">
            <AnimatedNumber value={telemetry.wakeWordLatencyMs} decimals={0} suffix=" ms" />
          </div>
          <div className="h-1 rounded-full bg-white/15 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-white/80 transition-all duration-300"
              style={{ width: `${latencyPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Inner Dark Chart Container */}
      <div className="jarvis-glass-dark rounded-2xl p-2.5 h-24 relative">
        {hasChartData ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="jarvisPerfGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dcff3c" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#dcff3c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" hide />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b0e0c',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '10px',
                  fontSize: '11px',
                  color: '#fff',
                }}
              />
              <Area
                type="monotone"
                dataKey={chartDataKey}
                stroke="#dcff3c"
                strokeWidth={2}
                fill="url(#jarvisPerfGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex items-center justify-between px-3 text-xs text-white/55 font-mono">
            <span>Waiting for telemetry stream...</span>
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="text-[#dcff3c] hover:underline cursor-pointer"
            >
              Details
            </button>
          </div>
        )}
      </div>
    </motion.section>
  );
};

// === CARD E: LOWER-LEFT TELEMETRY CARD — DETECTION ACCURACY ===
interface DetectionAccuracyCardProps {
  telemetry: TelemetryState;
  mode: OperationMode;
  onOpenAnalytics: () => void;
}

export const DetectionAccuracyCard: React.FC<DetectionAccuracyCardProps> = ({
  telemetry,
  mode,
  onOpenAnalytics,
}) => {
  const canComputeAccuracy =
    telemetry.testSamples !== null &&
    telemetry.testSamples > 0 &&
    telemetry.correctDetections !== null;

  const accuracyPct = canComputeAccuracy
    ? (telemetry.correctDetections! / telemetry.testSamples!) * 100
    : null;

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    accuracyPct !== null
      ? circumference - (Math.min(100, accuracyPct) / 100) * circumference
      : circumference;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.38 }}
      className="jarvis-glass rounded-[1.75rem] p-4 sm:p-5 flex flex-col justify-between gap-3"
      aria-label="Detection Accuracy"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/70">
            Evaluation Metrics {mode === 'DEMO' ? '· Sim' : ''}
          </p>
          <h2 className="text-sm sm:text-base font-semibold uppercase tracking-wide text-white mt-0.5">
            DETECTION ACCURACY
          </h2>
        </div>

        <span
          className={`text-[10px] font-mono px-2.5 py-1 rounded-full border whitespace-nowrap ${
            telemetry.validationStatus === 'TEST COMPLETED'
              ? 'border-[#dcff3c]/50 text-[#dcff3c] bg-[#dcff3c]/15'
              : telemetry.validationStatus === 'VALIDATION IN PROGRESS'
                ? 'border-amber-300/50 text-amber-200 bg-amber-300/15'
                : 'border-white/25 text-white/70 bg-white/10'
          }`}
        >
          {telemetry.validationStatus}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Circular Ring Visualization */}
        <button
          type="button"
          onClick={onOpenAnalytics}
          className="relative w-20 h-20 shrink-0 flex items-center justify-center cursor-pointer group"
          title="View detailed wake-word evaluation report"
        >
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
            <circle
              cx="38"
              cy="38"
              r={radius}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="6"
              fill="none"
            />
            <circle
              cx="38"
              cy="38"
              r={radius}
              stroke="#dcff3c"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-semibold text-white">
              {accuracyPct !== null ? (
                <AnimatedNumber value={accuracyPct} decimals={1} suffix="%" />
              ) : (
                <span className="font-mono text-xs text-white/55">N/A</span>
              )}
            </span>
          </div>
        </button>

        {/* 4 Breakdown Counters */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 flex-1 text-xs">
          <div>
            <div className="text-[10px] text-white/60">Correct</div>
            <div className="font-mono font-semibold text-white">
              {telemetry.correctDetections ?? 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-white/60">False Accept</div>
            <div className="font-mono font-semibold text-white">
              {telemetry.falseAcceptances ?? 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-white/60">Missed</div>
            <div className="font-mono font-semibold text-white">
              {telemetry.missedDetections ?? 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-white/60">Test Samples</div>
            <div className="font-mono font-semibold text-[#dcff3c]">
              {telemetry.testSamples ?? 'N/A'}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

// === CARD F: LOWER-RIGHT TELEMETRY CARD — HARDWARE STATUS ===
interface HardwareTelemetryCardProps {
  telemetry: TelemetryState;
  onOpenHardwareControls: () => void;
}

function statusColor(status: ComponentHealth): string {
  if (status === 'CONNECTED') return 'text-[#dcff3c]';
  if (status === 'ERROR') return 'text-[#ff7b7b]';
  return 'text-white/45';
}

export const HardwareTelemetryCard: React.FC<HardwareTelemetryCardProps> = ({
  telemetry,
  onOpenHardwareControls,
}) => {
  const hardwareRows: Array<{ label: string; status: ComponentHealth; detail?: string }> = [
    { label: 'ESP32-S3 (USB)', status: telemetry.components.esp32 },
    { label: 'INMP441 Mic', status: telemetry.components.inmp441 },
    {
      label: 'Cabin Temperature',
      status: telemetry.components.ds18b20,
      detail:
        telemetry.temperatureC !== null ? `${telemetry.temperatureC.toFixed(1)}°C` : 'N/A',
    },
    { label: 'SSD1306 OLED', status: telemetry.components.oled },
    {
      label: 'Ground Station Servo Angle',
      status: telemetry.components.servo,
      detail: `${telemetry.servoAngle}°`,
    },
    {
      label: '5× LEDs',
      status: telemetry.components.leds,
      detail: `${telemetry.leds.filter(Boolean).length}/5 ON`,
    },
    { label: 'Buzzer', status: telemetry.components.buzzer },
  ];

  const activityBars = [
    telemetry.components.esp32 === 'CONNECTED' ? 0.92 : 0.15,
    telemetry.components.inmp441 === 'CONNECTED' ? 0.85 : 0.12,
    telemetry.components.ds18b20 === 'CONNECTED' ? 0.72 : 0.12,
    telemetry.components.oled === 'CONNECTED' ? 0.65 : 0.12,
    telemetry.leds.filter(Boolean).length > 0 ? 0.9 : 0.2,
    telemetry.servoAngle / 180,
    telemetry.buzzerActive ? 0.98 : 0.18,
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.44 }}
      className="jarvis-glass rounded-[1.75rem] p-4 sm:p-5 flex flex-col justify-between gap-3"
      aria-label="Hardware Telemetry"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/70">
            Physical Bus
          </p>
          <h2 className="text-sm sm:text-base font-semibold uppercase tracking-wide text-white mt-0.5">
            HARDWARE TELEMETRY
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenHardwareControls}
          className="px-3 py-1.5 rounded-full bg-white text-[#050505] hover:bg-[#dcff3c] transition-colors text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span>Controls</span>
        </button>
      </div>

      {/* Component Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
        {hardwareRows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-2 py-1 border-b border-white/10"
          >
            <span className="text-white/85 truncate">{row.label}</span>
            <span className={`font-mono text-[10px] shrink-0 ${statusColor(row.status)}`}>
              {row.detail ? `${row.detail} · ` : ''}
              {row.status}
            </span>
          </div>
        ))}
      </div>

      {/* Hardware Activity Mini Bars + DS18B20 Readout */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1.5 text-xs text-white/80">
          <Thermometer className="w-3.5 h-3.5 text-[#dcff3c]" />
          <span className="font-mono tabular-nums">
            {telemetry.temperatureC !== null
              ? `${telemetry.temperatureC.toFixed(1)} °C`
              : 'Temp: N/A'}
          </span>
        </div>

        <div className="flex items-end gap-1 h-5" aria-label="Hardware bus activity">
          <Activity className="w-3 h-3 text-white/50 mr-1" />
          {activityBars.map((val, idx) => (
            <div
              key={idx}
              className="w-1.5 rounded-full bg-[#dcff3c]/85 transition-all duration-300"
              style={{ height: `${Math.max(20, Math.round(val * 100))}%` }}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
};
