import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Bluetooth,
  Copy,
  Link2,
  PlugZap,
  ShieldCheck,
  Usb,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { isWebBluetoothSupported, isWebSerialSupported } from '../../services/jarvisConnection';
import { ConnectionTransport, OperationMode } from '../../types/jarvis';

interface BridgeSetupModalProps {
  open: boolean;
  mode: OperationMode;
  transport: ConnectionTransport;
  wsUrl: string;
  esp32Connected: boolean;
  bluetoothConnected: boolean;
  bluetoothConnecting: boolean;
  bluetoothDeviceName: string;
  reducedMotion: boolean;
  soundMuted: boolean;
  onChangeMode: (mode: OperationMode) => void;
  onChangeWsUrl: (url: string) => void;
  onConnectWebSocket: () => void;
  onConnectWebSerial: () => void;
  onConnectBluetooth: () => void;
  onDisconnectLive: () => void;
  onToggleReducedMotion: () => void;
  onToggleSoundMuted: () => void;
  onClose: () => void;
}

const BRIDGE_SNIPPET = `# Windows PowerShell
cd bridge
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install pyserial websockets
python jarvis_bridge.py --port COM5 --baud 115200 --ws-port 8765`;

export const BridgeSetupModal: React.FC<BridgeSetupModalProps> = ({
  open,
  mode,
  transport,
  wsUrl,
  esp32Connected,
  bluetoothConnected,
  bluetoothConnecting,
  bluetoothDeviceName,
  reducedMotion,
  soundMuted,
  onChangeMode,
  onChangeWsUrl,
  onConnectWebSocket,
  onConnectWebSerial,
  onConnectBluetooth,
  onDisconnectLive,
  onToggleReducedMotion,
  onToggleSoundMuted,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const serialSupported = isWebSerialSupported();
  const bluetoothSupported = isWebBluetoothSupported();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(BRIDGE_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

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
        aria-label="Connection and System Settings"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#dcff3c]">
              Offline Architecture &amp; Settings
            </span>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-1">
              ESP32-S3 Connection &amp; Bridge Setup
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="mt-5 rounded-2xl bg-white/[0.04] border border-white/15 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Operating Mode</h3>
              <p className="text-xs text-white/60 mt-0.5">
                Zero cloud APIs. Switch between simulated demonstration data and real USB hardware.
              </p>
            </div>
            <div className="flex items-center gap-1.5 p-1 rounded-full bg-black/50 border border-white/15 shrink-0">
              <button
                type="button"
                onClick={() => onChangeMode('DEMO')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  mode === 'DEMO'
                    ? 'bg-[#dcff3c] text-[#050505]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                DEMO MODE
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('LIVE')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  mode === 'LIVE'
                    ? 'bg-[#dcff3c] text-[#050505]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                LIVE MODE
              </button>
            </div>
          </div>

        </div>

        {/* Live Transport Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* Local Python Bridge */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-sm font-semibold text-white">
                    Local Python Bridge (Recommended)
                  </h3>
                </div>
                {transport === 'WEBSOCKET_BRIDGE' && (
                  <span className="text-[10px] font-mono text-[#dcff3c]">ACTIVE</span>
                )}
              </div>
              <p className="text-xs text-white/60 mt-1.5">
                ESP32-S3 → USB Serial → Python Bridge → WebSocket JSON stream to dashboard.
              </p>

              <label className="block mt-3 text-[11px] font-mono text-white/65">
                Local WebSocket Endpoint
                <input
                  type="text"
                  value={wsUrl}
                  onChange={(e) => onChangeWsUrl(e.target.value)}
                  className="mt-1 w-full bg-black/45 border border-white/20 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#dcff3c]"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onConnectWebSocket}
                className="flex-1 py-2 rounded-xl bg-[#dcff3c] text-[#050505] text-xs font-semibold hover:bg-[#e7ff75] cursor-pointer flex items-center justify-center gap-1.5"
              >
                <PlugZap className="w-3.5 h-3.5" />
                <span>Connect Bridge</span>
              </button>
              {transport !== 'DISCONNECTED' && transport !== 'SIMULATED' && (
                <button
                  type="button"
                  onClick={onDisconnectLive}
                  className="px-3 py-2 rounded-xl bg-white/10 text-white text-xs hover:bg-white/20 cursor-pointer"
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>

          {/* Direct Web Serial API */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Usb className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-sm font-semibold text-white">Direct Web Serial API</h3>
                </div>
                {transport === 'WEB_SERIAL' && (
                  <span className="text-[10px] font-mono text-[#dcff3c]">
                    {esp32Connected ? 'CONNECTED' : 'OPEN'}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/60 mt-1.5">
                Connect directly from Chrome or Edge to ESP32-S3 USB CDC/UART at 115200 baud (newline JSON).
              </p>
              <div className="mt-3 text-[11px] font-mono text-white/55">
                Browser Support: {serialSupported ? 'Web Serial Ready' : 'Unavailable (use Python Bridge)'}
              </div>
            </div>

            <button
              type="button"
              disabled={!serialSupported}
              onClick={onConnectWebSerial}
              className="w-full py-2 rounded-xl bg-white text-[#050505] text-xs font-semibold hover:bg-[#dcff3c] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Select ESP32-S3 Serial Port
            </button>
          </div>

          {/* Direct Web Bluetooth API */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bluetooth className="w-4 h-4 text-[#dcff3c]" />
                  <h3 className="text-sm font-semibold text-white">Direct Web Bluetooth</h3>
                </div>
                <span className={`text-[10px] font-mono ${bluetoothConnected ? 'text-[#dcff3c]' : 'text-white/55'}`}>
                  {bluetoothConnected ? 'CONNECTED' : 'DISCONNECTED'}
                </span>
              </div>
              <p className="text-xs text-white/60 mt-1.5">
                Connect wirelessly to {bluetoothDeviceName} using Nordic UART or HM-10 BLE UART.
              </p>
              <div className="mt-3 text-[11px] font-mono text-white/55">
                Browser Support: {bluetoothSupported ? 'Web Bluetooth Ready' : 'Unavailable in this browser'}
              </div>
            </div>
            <button
              type="button"
              onClick={onConnectBluetooth}
              disabled={bluetoothConnecting}
              className="w-full py-2 rounded-xl bg-white text-[#050505] text-xs font-semibold hover:bg-[#dcff3c] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
            >
              {bluetoothConnecting ? 'Connecting to Jarvis-Station...' : 'Connect Bluetooth'}
            </button>
          </div>
        </div>

        {/* Python Bridge Windows Quick Start */}
        <div className="mt-4 rounded-2xl bg-black/50 border border-white/15 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono uppercase tracking-wider text-white/75">
              Windows PowerShell Bridge Launch
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="text-[11px] font-mono text-[#dcff3c] flex items-center gap-1 hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="text-[11px] font-mono text-white/80 overflow-x-auto leading-relaxed">
            {BRIDGE_SNIPPET}
          </pre>
        </div>

        {/* Accessibility & Audio Preferences */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-left hover:border-white/35 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#dcff3c]" />
              <div>
                <div className="text-xs font-semibold text-white">Reduced Motion Mode</div>
                <div className="text-[11px] text-white/55">Minimize 3D &amp; UI motion</div>
              </div>
            </div>
            <span className="text-xs font-mono text-[#dcff3c]">
              {reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSoundMuted}
            className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-left hover:border-white/35 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              {soundMuted ? (
                <VolumeX className="w-4 h-4 text-white/60" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#dcff3c]" />
              )}
              <div>
                <div className="text-xs font-semibold text-white">Audio Confirmation Cues</div>
                <div className="text-[11px] text-white/55">Subtle Web Audio feedback</div>
              </div>
            </div>
            <span className="text-xs font-mono text-[#dcff3c]">
              {soundMuted ? 'MUTED' : 'ACTIVE'}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
