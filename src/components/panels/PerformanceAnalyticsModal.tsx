import React from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, HardDrive, Mic, Play, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  OperationMode,
  TelemetryHistoryPoint,
  TelemetryState,
} from '../../types/jarvis';

interface PerformanceAnalyticsModalProps {
  open: boolean;
  mode: OperationMode;
  telemetry: TelemetryState;
  history: TelemetryHistoryPoint[];
  micEnabled: boolean;
  onToggleMic: () => void;
  onRunDemoEvaluation: () => void;
  onClose: () => void;
}

export const PerformanceAnalyticsModal: React.FC<PerformanceAnalyticsModalProps> = ({
  open,
  mode,
  telemetry,
  history,
  micEnabled,
  onToggleMic,
  onRunDemoEvaluation,
  onClose,
}) => {
  if (!open) return null;

  const totalSamples = telemetry.testSamples ?? 0;
  const accuracy =
    totalSamples > 0 && telemetry.correctDetections !== null
      ? ((telemetry.correctDetections / totalSamples) * 100).toFixed(1)
      : 'N/A';
  const far =
    totalSamples > 0 && telemetry.falseAcceptances !== null
      ? ((telemetry.falseAcceptances / totalSamples) * 100).toFixed(1)
      : 'N/A';
  const frr =
    totalSamples > 0 && telemetry.missedDetections !== null
      ? ((telemetry.missedDetections / totalSamples) * 100).toFixed(1)
      : 'N/A';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-[2rem] bg-[#0e1310] border border-white/20 p-5 sm:p-7 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Performance Analytics"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#dcff3c]">
                Edge KWS Engineering Telemetry
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full border border-white/20 text-white/75">
                {mode === 'DEMO' ? 'DEMO MODE — SIMULATED METRICS' : 'LIVE MODE — FIRMWARE DATA ONLY'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-1">
              Performance &amp; Model Analytics
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics view"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
          {/* 1. RAM USAGE */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#dcff3c]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  RAM Usage (Target &lt; 256 KB)
                </h3>
              </div>
              <span className="text-xs font-mono text-white/70 tabular-nums">
                Max: {telemetry.ramMaxKb !== null ? `${telemetry.ramMaxKb.toFixed(1)} KB` : 'N/A'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              <div className="rounded-xl bg-black/35 border border-white/10 p-2.5">
                <div className="text-[10px] text-white/55">Current KWS</div>
                <div className="text-sm font-mono font-semibold text-[#dcff3c] mt-0.5 tabular-nums">
                  {telemetry.ramKb !== null ? `${telemetry.ramKb.toFixed(1)} KB` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-2.5">
                <div className="text-[10px] text-white/55">Tensor Arena</div>
                <div className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.ramBreakdown ? `${telemetry.ramBreakdown.modelArenaKb.toFixed(1)} KB` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-2.5">
                <div className="text-[10px] text-white/55">Audio Buffer</div>
                <div className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.ramBreakdown ? `${telemetry.ramBreakdown.audioBufferKb.toFixed(1)} KB` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-2.5">
                <div className="text-[10px] text-white/55">Runtime</div>
                <div className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.ramBreakdown
                    ? `${telemetry.ramBreakdown.firmwareRuntimeKb.toFixed(1)} KB`
                    : 'N/A'}
                </div>
              </div>
            </div>

            <div className="h-44 rounded-xl bg-black/35 border border-white/10 p-2">
              {history.some((h) => h.ramKb !== null) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }} />
                    <YAxis
                      domain={[0, 280]}
                      tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b0e0c',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '10px',
                        fontSize: '11px',
                      }}
                    />
                    <ReferenceLine
                      y={256}
                      stroke="#ff6b6b"
                      strokeDasharray="4 4"
                      label={{ value: '256 KB Limit', fill: '#ff6b6b', fontSize: 10, position: 'insideTopRight' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="ramKb"
                      name="RAM (KB)"
                      stroke="#dcff3c"
                      fill="#dcff3c"
                      fillOpacity={0.18}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/50">
                  Waiting for firmware RAM telemetry...
                </div>
              )}
            </div>
          </div>

          {/* 2. CPU UTILIZATION */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#dcff3c]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  CPU Utilization (Idle Target &lt; 10%)
                </h3>
              </div>
              <span className="text-xs font-mono text-white/70 tabular-nums">
                Active Inference:{' '}
                {telemetry.cpuInferencePercent !== null
                  ? `${telemetry.cpuInferencePercent.toFixed(1)}%`
                  : 'N/A'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Idle CPU Load</div>
                <div className="text-lg font-mono font-semibold text-[#dcff3c] mt-0.5 tabular-nums">
                  {telemetry.cpuIdlePercent !== null
                    ? `${telemetry.cpuIdlePercent.toFixed(1)}%`
                    : 'Waiting for telemetry'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Active Inference Load</div>
                <div className="text-lg font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.cpuInferencePercent !== null
                    ? `${telemetry.cpuInferencePercent.toFixed(1)}%`
                    : 'Waiting for telemetry'}
                </div>
              </div>
            </div>

            <div className="h-44 rounded-xl bg-black/35 border border-white/10 p-2">
              {history.some((h) => h.cpuIdle !== null) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }} />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b0e0c',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '10px',
                        fontSize: '11px',
                      }}
                    />
                    <ReferenceLine
                      y={10}
                      stroke="#dcff3c"
                      strokeDasharray="4 4"
                      label={{ value: '10% Idle Target', fill: '#dcff3c', fontSize: 10, position: 'insideTopRight' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cpuIdle"
                      name="Idle CPU (%)"
                      stroke="#dcff3c"
                      fill="#dcff3c"
                      fillOpacity={0.18}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="cpuInference"
                      name="Inference CPU (%)"
                      stroke="#74f0ff"
                      fill="#74f0ff"
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/50">
                  Waiting for firmware CPU telemetry...
                </div>
              )}
            </div>
          </div>

          {/* 3. WAKE-WORD EVALUATION */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#dcff3c]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  Wake-Word Evaluation
                </h3>
              </div>
              {mode === 'DEMO' && (
                <button
                  type="button"
                  onClick={onRunDemoEvaluation}
                  className="px-3 py-1 rounded-full bg-[#dcff3c] text-[#050505] text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-[#e7ff75]"
                >
                  <Play className="w-3 h-3" />
                  <span>Run Demo Test</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Accuracy</div>
                <div className="text-lg font-mono font-semibold text-[#dcff3c] tabular-nums">
                  {accuracy === 'N/A' ? 'N/A' : `${accuracy}%`}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">False Accept (FAR)</div>
                <div className="text-lg font-mono font-semibold text-white tabular-nums">
                  {far === 'N/A' ? 'N/A' : `${far}%`}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">False Reject (FRR)</div>
                <div className="text-lg font-mono font-semibold text-white tabular-nums">
                  {frr === 'N/A' ? 'N/A' : `${frr}%`}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Test Samples</div>
                <div className="text-base font-mono font-semibold text-white tabular-nums">
                  {telemetry.testSamples ?? 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Detection Latency</div>
                <div className="text-base font-mono font-semibold text-white tabular-nums">
                  {telemetry.wakeWordLatencyMs !== null ? `${telemetry.wakeWordLatencyMs} ms` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Status</div>
                <div className="text-[11px] font-mono text-[#dcff3c] mt-1">
                  {telemetry.validationStatus}
                </div>
              </div>
            </div>
          </div>

          {/* 4. AUDIO PROCESSING */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#dcff3c]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  Audio Processing Pipeline
                </h3>
              </div>

              <button
                type="button"
                onClick={onToggleMic}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border cursor-pointer ${
                  micEnabled
                    ? 'bg-[#dcff3c] text-[#050505] border-[#dcff3c] font-semibold'
                    : 'border-white/25 text-white/80 hover:border-white'
                }`}
              >
                {micEnabled ? 'Browser Mic Active' : 'Enable Browser Mic'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Audio Input</div>
                <div className="font-mono text-white mt-0.5 truncate">
                  {telemetry.audioInputStatus}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Sample Rate</div>
                <div className="font-mono text-white mt-0.5 tabular-nums">
                  {telemetry.sampleRateHz ? `${telemetry.sampleRateHz.toLocaleString()} Hz` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Audio Buffer</div>
                <div className="font-mono text-white mt-0.5 truncate">
                  {telemetry.audioBufferStatus}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Inference State</div>
                <div className="font-mono text-[#dcff3c] mt-0.5 truncate">
                  {telemetry.inferenceState}
                </div>
              </div>
            </div>
          </div>

          <section className="lg:col-span-2 rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5" aria-label="Live hardware readings">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-3">
              Live Hardware Readings
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Cabin Temperature</div>
                <div className="text-lg font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.temperatureC !== null ? `${telemetry.temperatureC.toFixed(1)} °C` : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="text-[10px] text-white/55">Ground Station / Servo Angle</div>
                <div className="text-lg font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {telemetry.servoAngle}°
                </div>
              </div>
            </div>
          </section>
        </div>
      </motion.div>
    </div>
  );
};
