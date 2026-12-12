import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  Lightbulb,
  Monitor,
  Radio,
  RotateCw,
  Send,
  Thermometer,
  Volume2,
  X,
} from 'lucide-react';
import { LED_METADATA } from '../../data/missions';
import { ActivityLogEntry, CommandPayload, OperationMode, TelemetryState } from '../../types/jarvis';

interface HardwareControlModalProps {
  open: boolean;
  mode: OperationMode;
  esp32Connected: boolean;
  telemetry: TelemetryState;
  activityLog: ActivityLogEntry[];
  onClose: () => void;
  onSendCommand: (cmd: Omit<CommandPayload, 'type' | 'requestId'>) => void;
}

export const HardwareControlModal: React.FC<HardwareControlModalProps> = ({
  open,
  mode,
  esp32Connected,
  telemetry,
  activityLog,
  onClose,
  onSendCommand,
}) => {
  const [requestedServo, setRequestedServo] = useState(telemetry.servoAngle);
  const [oledInput, setOledInput] = useState(telemetry.oledText.replace('\n', ' | '));

  useEffect(() => {
    setRequestedServo(telemetry.servoAngle);
  }, [telemetry.servoAngle]);

  if (!open) return null;

  const isLiveDisconnected = mode === 'LIVE' && !esp32Connected;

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
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[2rem] bg-[#0e1310] border border-white/20 p-5 sm:p-7 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Hardware Control Panel"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#dcff3c]">
                ESP32-S3 Hardware Interface
              </span>
              <span
                className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                  mode === 'DEMO'
                    ? 'border-amber-400/50 text-amber-200 bg-amber-400/15'
                    : esp32Connected
                      ? 'border-[#dcff3c]/50 text-[#dcff3c] bg-[#dcff3c]/15'
                      : 'border-red-400/50 text-red-300 bg-red-500/15'
                }`}
              >
                {mode === 'DEMO'
                  ? 'DEMO MODE — SIMULATED HARDWARE'
                  : esp32Connected
                    ? 'LIVE SERIAL CONFIRMED'
                    : 'LIVE — ESP32 DISCONNECTED'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-1">
              Physical Hardware Control
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close hardware control panel"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLiveDisconnected && (
          <div className="mt-4 rounded-2xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            ESP32-S3 is not connected in LIVE mode. Commands cannot be confirmed until you connect via the Python WebSocket Bridge or Web Serial in Connection Settings.
          </div>
        )}

        {telemetry.hazardActive && (
          <div role="alert" className="mt-4 rounded-xl border border-red-400/60 bg-red-500/15 px-4 py-3 text-xs font-mono font-semibold uppercase text-red-200">
            Hazard warning active · Check Jarvis-Station telemetry
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
          {/* 1. LED CONTROL */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#dcff3c]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                  5-Channel LED Array
                </h3>
              </div>
              {telemetry.ledsPending && (
                <span className="text-[10px] font-mono text-amber-300">
                  Awaiting ESP32 ack...
                </span>
              )}
            </div>

            <div className="space-y-2">
              {LED_METADATA.map((led) => {
                const isOn = telemetry.leds[led.index];
                return (
                  <div
                    key={led.index}
                    className="flex items-center justify-between gap-3 rounded-xl bg-black/35 border border-white/10 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25 transition-all"
                        style={{
                          backgroundColor: isOn ? led.hex : 'rgba(255,255,255,0.08)',
                          boxShadow: isOn ? `0 0 14px ${led.hex}` : 'none',
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white">
                          {led.label} — {led.colorName}
                        </div>
                        <div className="text-[11px] text-white/50 truncate">{led.role}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isLiveDisconnected || telemetry.ledsPending}
                      onClick={() =>
                        onSendCommand({
                          action: 'LED_SET',
                          index: led.index,
                          state: !isOn,
                        })
                      }
                      className={`px-3 py-1 rounded-full text-[11px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isOn
                          ? 'bg-[#dcff3c] text-[#050505]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {isOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button
                type="button"
                disabled={isLiveDisconnected || telemetry.ledsPending}
                onClick={() => onSendCommand({ action: 'LED_ALL_ON' })}
                className="py-2 rounded-xl bg-[#dcff3c] text-[#050505] text-xs font-semibold hover:bg-[#e5ff6e] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                All LEDs ON
              </button>
              <button
                type="button"
                disabled={isLiveDisconnected || telemetry.ledsPending}
                onClick={() => onSendCommand({ action: 'LED_ALL_OFF' })}
                className="py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 border border-white/15 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                All LEDs OFF
              </button>
            </div>
          </div>

          {/* 2. SERVO, BUZZER, TEMPERATURE */}
          <div className="space-y-5">
            {/* SG90 Servo */}
            <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <RotateCw className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    SG90 Servo Actuator
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#dcff3c] tabular-nums">
                  {telemetry.servoPending
                    ? `Req ${requestedServo}° · Pending ack`
                    : `Confirmed: ${telemetry.servoAngle}°`}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={180}
                step={1}
                value={requestedServo}
                onChange={(e) => setRequestedServo(Number(e.target.value))}
                className="jarvis-slider w-full"
                aria-label="SG90 Servo angle from 0 to 180 degrees"
              />

              <div className="flex items-center justify-between text-[11px] font-mono text-white/55 mt-2">
                <span>0°</span>
                <span>Requested: {requestedServo}°</span>
                <span>180°</span>
              </div>

              <div className="flex items-center gap-2 mt-3">
                {[0, 45, 90, 135, 180].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isLiveDisconnected}
                    onClick={() => {
                      setRequestedServo(preset);
                      onSendCommand({ action: 'SERVO', angle: preset });
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-black/40 border border-white/15 text-[11px] font-mono text-white/80 hover:border-[#dcff3c] hover:text-[#dcff3c] cursor-pointer disabled:opacity-40"
                  >
                    {preset}°
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isLiveDisconnected || telemetry.servoPending}
                  onClick={() => onSendCommand({ action: 'SERVO', angle: requestedServo })}
                  className="px-4 py-1.5 rounded-lg bg-[#dcff3c] text-[#050505] text-xs font-semibold hover:bg-[#e5ff6e] cursor-pointer disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Buzzer + DS18B20 Temp */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Volume2 className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                    Piezo Buzzer
                  </h3>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={isLiveDisconnected || telemetry.buzzerPending}
                    onClick={() => onSendCommand({ action: 'BUZZER_TEST' })}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <Radio className="w-3.5 h-3.5 text-[#dcff3c]" />
                    <span>Test Buzzer</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLiveDisconnected || telemetry.buzzerPending}
                    onClick={() => onSendCommand({ action: 'BUZZER_ALERT' })}
                    className="w-full py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-xs font-medium text-red-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" />
                    <span>Alert Simulation</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-[#dcff3c]" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                      DS18B20 Sensor
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-[#dcff3c]">
                    {telemetry.components.ds18b20}
                  </span>
                </div>

                <div className="my-2">
                  <div className="text-3xl font-mono font-semibold text-white tabular-nums">
                    {telemetry.temperatureC !== null
                      ? `${telemetry.temperatureC.toFixed(2)} °C`
                      : 'N/A'}
                  </div>
                  <div className="text-[11px] text-white/55 mt-1">
                    {mode === 'DEMO'
                      ? 'Simulated waterproof probe telemetry'
                      : 'Live 1-Wire probe reading'}
                  </div>
                </div>
              </div>
            </div>

            {/* SSD1306 OLED */}
            <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                    SSD1306 OLED Display (128×64)
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-white/60">
                  {telemetry.oledPending ? 'Sending...' : telemetry.components.oled}
                </span>
              </div>

              <div className="rounded-xl bg-[#040a0f] border-2 border-[#1f3b4d] p-3 font-mono text-xs text-[#7ce8ff] whitespace-pre-line min-h-[54px]">
                {telemetry.oledText}
              </div>

              <form
                className="flex items-center gap-2 mt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!oledInput.trim()) return;
                  onSendCommand({ action: 'OLED_MESSAGE', message: oledInput.trim() });
                }}
              >
                <input
                  type="text"
                  maxLength={42}
                  value={oledInput}
                  onChange={(e) => setOledInput(e.target.value)}
                  placeholder="Mission status text for OLED..."
                  className="flex-1 bg-black/45 border border-white/20 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#dcff3c]"
                />
                <button
                  type="submit"
                  disabled={isLiveDisconnected || telemetry.oledPending}
                  className="px-4 py-2 rounded-xl bg-[#dcff3c] text-[#050505] text-xs font-semibold hover:bg-[#e5ff6e] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        <section className="mt-5 rounded-2xl border border-white/15 bg-black/50 p-4" aria-label="Serial Monitor Activity Log">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h3 className="text-xs font-semibold font-mono uppercase tracking-wider text-white">
              Serial Monitor / Activity Log
            </h3>
            <span className="text-[10px] font-mono text-white/50">LIVE · {activityLog.length} ENTRIES</span>
          </div>
          <div className="h-32 overflow-y-auto rounded-xl bg-[#030806] border border-white/10 p-3 font-mono text-[11px] leading-relaxed">
            {activityLog.length === 0 ? (
              <p className="text-white/45">Waiting for incoming log messages...</p>
            ) : (
              activityLog.map((entry, index) => (
                <p key={`${entry.timestamp}-${index}`} className="text-emerald-200/90 break-words">
                  <span className="text-white/45">[{entry.timestamp}]</span> {entry.message}
                </p>
              ))
            )}
          </div>
        </section>
      </motion.div>
    </div>
  );
};
