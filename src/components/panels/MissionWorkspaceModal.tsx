import React from 'react';
import { motion } from 'motion/react';
import { Mic, SlidersHorizontal, Terminal, Thermometer, X } from 'lucide-react';
import {
  CommandPayload,
  MissionApplication,
  OperationMode,
  TelemetryState,
} from '../../types/jarvis';

interface MissionWorkspaceModalProps {
  mission: MissionApplication | null;
  mode: OperationMode;
  telemetry: TelemetryState;
  onClose: () => void;
  onRunVoiceCommand: (commandText: string, mission: MissionApplication) => void;
  onOpenHardwareControls: () => void;
  onSendCommand: (cmd: Omit<CommandPayload, 'type' | 'requestId'>) => void;
}

export const MissionWorkspaceModal: React.FC<MissionWorkspaceModalProps> = ({
  mission,
  mode,
  telemetry,
  onClose,
  onRunVoiceCommand,
  onOpenHardwareControls,
  onSendCommand,
}) => {
  if (!mission) return null;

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
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[2rem] bg-[#0e1310] border border-white/20 p-5 sm:p-7 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={mission.title}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#dcff3c]">
              {mission.shortCode} · {mission.accentTag}
            </span>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-1">{mission.title}</h2>
            <p className="text-xs sm:text-sm text-white/65 mt-1">{mission.description}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mission workspace"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Mission Readings */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="rounded-xl bg-white/[0.04] border border-white/15 p-3">
            <div className="text-[10px] font-mono text-white/55 uppercase">DS18B20 Temp</div>
            <div className="text-lg font-mono font-semibold text-white mt-1 flex items-center gap-1.5 tabular-nums">
              <Thermometer className="w-4 h-4 text-[#dcff3c]" />
              <span>
                {telemetry.temperatureC !== null ? `${telemetry.temperatureC.toFixed(1)}°C` : 'N/A'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/15 p-3">
            <div className="text-[10px] font-mono text-white/55 uppercase">SG90 Servo</div>
            <div className="text-lg font-mono font-semibold text-[#dcff3c] mt-1 tabular-nums">
              {telemetry.servoAngle}°
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/15 p-3">
            <div className="text-[10px] font-mono text-white/55 uppercase">Active LEDs</div>
            <div className="text-lg font-mono font-semibold text-white mt-1 tabular-nums">
              {telemetry.leds.filter(Boolean).length} / 5
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/15 p-3">
            <div className="text-[10px] font-mono text-white/55 uppercase">Wake Engine</div>
            <div className="text-xs font-mono font-semibold text-[#dcff3c] mt-2 truncate">
              {telemetry.wakeWordState}
            </div>
          </div>
        </div>

        {/* Mission Capabilities */}
        <div className="mt-5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-white/60 mb-2.5">
            Mission Capabilities
          </h3>
          <div className="flex flex-wrap gap-2">
            {mission.features.map((feat) => (
              <span
                key={feat}
                className="text-xs text-white/85 bg-white/[0.06] border border-white/15 rounded-full px-3 py-1.5"
              >
                {feat}
              </span>
            ))}
          </div>
        </div>

        {/* Example Voice Commands */}
        <div className="mt-5 rounded-2xl bg-white/[0.04] border border-white/15 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#dcff3c]" />
              <h3 className="text-sm font-semibold text-white">
                Voice Command Interface ({mode === 'DEMO' ? 'Click to Simulate' : 'Test Dispatch'})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-white/55">Offline ASR</span>
          </div>

          <div className="space-y-2">
            {mission.exampleCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onRunVoiceCommand(cmd, mission)}
                className="w-full text-left rounded-xl bg-black/40 border border-white/10 hover:border-[#dcff3c]/60 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Terminal className="w-3.5 h-3.5 text-[#dcff3c] shrink-0" />
                  <span className="text-xs sm:text-sm font-mono text-white truncate">
                    &ldquo;{cmd}&rdquo;
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#dcff3c] opacity-80 group-hover:opacity-100 shrink-0">
                  {mode === 'DEMO' ? 'Simulate →' : 'Dispatch →'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() =>
              onSendCommand({
                action: 'OLED_MESSAGE',
                message: `${mission.shortCode} ACTIVE`,
              })
            }
            className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white cursor-pointer"
          >
            Sync Status to OLED
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHardwareControls();
            }}
            className="px-4 py-2 rounded-full bg-[#dcff3c] text-[#050505] hover:bg-[#e5ff6e] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Open Hardware Controls</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
