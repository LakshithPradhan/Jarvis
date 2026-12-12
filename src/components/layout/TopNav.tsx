import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bluetooth,
  Cpu,
  Search,
  Settings,
  User,
  Usb,
  X,
} from 'lucide-react';
import { JarvisLogoMark } from '../icons/JarvisIcons';
import { SEARCH_REGISTRY, SearchableEntry } from '../../data/missions';
import {
  ConnectionTransport,
  OperationMode,
  SystemNotification,
} from '../../types/jarvis';

interface TopNavProps {
  mode: OperationMode;
  transport: ConnectionTransport;
  esp32Connected: boolean;
  bluetoothConnected: boolean;
  bluetoothConnecting: boolean;
  bluetoothDeviceName: string;
  wakeWordActivated: boolean;
  notifications: SystemNotification[];
  onBackReset: () => void;
  onSelectSearchResult: (entry: SearchableEntry) => void;
  onOpenSettings: () => void;
  onOpenHardware: () => void;
  onOpenAnalytics: () => void;
  onToggleMode: () => void;
  onConnectBluetooth: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  mode,
  transport,
  esp32Connected,
  bluetoothConnected,
  bluetoothConnecting,
  bluetoothDeviceName,
  wakeWordActivated,
  notifications,
  onBackReset,
  onSelectSearchResult,
  onOpenSettings,
  onOpenHardware,
  onOpenAnalytics,
  onToggleMode,
  onConnectBluetooth,
}) => {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_REGISTRY.slice(0, 5);
    return SEARCH_REGISTRY.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [query]);

  const usbStatusLabel = useMemo(() => {
    if (mode === 'DEMO') return 'SIMULATED USB';
    if (transport === 'WEB_BLUETOOTH' && esp32Connected) return 'BLUETOOTH ACTIVE';
    if (transport === 'WEB_SERIAL' && esp32Connected) return 'USB SERIAL ACTIVE';
    if (transport === 'WEBSOCKET_BRIDGE' && esp32Connected) return 'BRIDGE + ESP32';
    if (transport === 'WEBSOCKET_BRIDGE') return 'BRIDGE WAIT ESP32';
    return 'USB DISCONNECTED';
  }, [mode, transport, esp32Connected]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredResults.length > 0) {
      onSelectSearchResult(filteredResults[0]);
      setSearchFocused(false);
    }
  };

  return (
    <header className="relative z-40 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 sm:gap-5 px-4 sm:px-7 pt-4 sm:pt-6 pb-2">
      {/* LEFT: Back button + JARVIS brand */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onBackReset}
          title="Reset mission view"
          className="w-10 h-10 rounded-full jarvis-glass flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
          aria-label="Reset view to Mission Control overview"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <JarvisLogoMark className="w-9 h-9 text-white shrink-0" />
          <div className="leading-none">
            <div className="text-lg sm:text-xl font-semibold tracking-[0.14em] text-white whitespace-nowrap">
              JARVIS
            </div>
            <div className={`text-[10px] tracking-[0.2em] uppercase whitespace-nowrap mt-0.5 ${wakeWordActivated ? 'text-[#dcff3c] font-semibold' : 'text-white/75'}`}>
              {wakeWordActivated ? 'JARVIS ACTIVATED' : 'OFFLINE MISSION CONTROL'}
            </div>
          </div>
        </div>
      </div>

      {/* CENTER: Glass search & USB connection status pill */}
      <div
        ref={searchWrapRef}
        className="relative order-3 lg:order-2 w-full lg:w-auto lg:flex-1 lg:max-w-[540px]"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="jarvis-glass rounded-full px-3.5 sm:px-4 py-1.5 flex items-center gap-2.5 w-full"
        >
          <Search className="w-4 h-4 text-white/75 shrink-0" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search missions, commands, telemetry..."
            aria-label="Search missions, commands, and telemetry"
            className="bg-transparent text-xs sm:text-sm text-white placeholder:text-white/60 focus:outline-none flex-1 min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="hidden sm:block h-5 w-px bg-white/25 shrink-0" />

          <button
            type="button"
            onClick={onToggleMode}
            title="Switch between DEMO and LIVE hardware mode"
            className="hidden sm:flex items-center gap-2 text-[11px] font-mono tracking-wider text-white/90 hover:text-[#dcff3c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                mode === 'LIVE'
                  ? esp32Connected
                    ? 'bg-[#dcff3c]'
                    : 'bg-amber-400'
                  : 'bg-[#dcff3c]/80'
              }`}
            />
            <span>{usbStatusLabel}</span>
          </button>

          <button
            type="submit"
            aria-label="Run search"
            className="w-8 h-8 rounded-full bg-white text-[#050505] hover:bg-[#dcff3c] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Search Results Dropdown */}
        {searchFocused && (
          <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#101512]/95 border border-white/20 backdrop-blur-xl shadow-2xl p-2 z-50">
            {filteredResults.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-white/60">
                No matching missions, voice commands, or telemetry panels.
              </div>
            ) : (
              <ul className="space-y-1">
                {filteredResults.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectSearchResult(entry);
                        setSearchFocused(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {entry.label}
                        </div>
                        <div className="text-[11px] text-white/55 truncate">{entry.detail}</div>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#dcff3c] shrink-0">
                        {entry.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* RIGHT: Notification, Settings, Hardware Indicator, Operator Avatar */}
      <div className="flex items-center gap-2 sm:gap-2.5 order-2 lg:order-3 shrink-0 relative">
        <button
          type="button"
          onClick={() => setNotifOpen((prev) => !prev)}
          aria-label="System notifications"
          className="relative w-10 h-10 rounded-full jarvis-glass flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {notifications.length > 0 && (
            <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#dcff3c]" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="System settings and bridge setup"
          title="Connection & System Settings"
          className="w-10 h-10 rounded-full jarvis-glass flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenHardware}
          aria-label="Hardware controls and ESP32 status"
          title="Open Hardware Controls"
          className="h-10 px-3 rounded-full jarvis-glass flex items-center gap-2 text-xs font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Usb
            className={`w-3.5 h-3.5 ${
              esp32Connected || mode === 'DEMO' ? 'text-[#dcff3c]' : 'text-white/60'
            }`}
          />
          <span className="hidden xl:inline font-mono text-[11px]">
            {mode === 'DEMO' ? 'ESP32 SIM' : esp32Connected ? 'ESP32 LIVE' : 'CONNECT'}
          </span>
        </button>

        <button
          type="button"
          onClick={onConnectBluetooth}
          disabled={bluetoothConnecting}
          aria-label={`Connect Bluetooth to ${bluetoothDeviceName}`}
          title={`Jarvis-Station Bluetooth: ${bluetoothConnected ? 'Connected' : 'Disconnected'}`}
          className={`h-10 px-2.5 rounded-full border flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${
            bluetoothConnected
              ? 'border-[#dcff3c]/50 bg-[#dcff3c]/15 text-[#dcff3c]'
              : 'border-white/25 bg-white/10 text-white hover:border-[#dcff3c]'
          }`}
        >
          <Bluetooth className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden 2xl:inline text-[10px] font-mono">
            {bluetoothConnected ? bluetoothDeviceName : 'Connect Bluetooth'}
          </span>
          <span className="text-[9px] font-mono whitespace-nowrap">
            {bluetoothConnecting ? 'CONNECTING' : bluetoothConnected ? 'CONNECTED' : 'DISCONNECTED'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAnalytics}
          aria-label="Open performance analytics"
          title="Performance Analytics"
          className="w-10 h-10 rounded-full bg-[#1c221e]/85 border border-white/30 flex items-center justify-center text-[#dcff3c] hover:border-[#dcff3c] transition-colors cursor-pointer"
        >
          <Cpu className="w-4 h-4" />
        </button>

        <div
          className="hidden sm:flex w-10 h-10 rounded-full bg-white/15 border border-white/30 items-center justify-center text-white"
          title="Mission Flight Operator"
        >
          <User className="w-4 h-4" />
        </div>

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="absolute right-0 top-12 w-80 rounded-2xl bg-[#101512]/95 border border-white/20 backdrop-blur-xl shadow-2xl p-3 z-50">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
              <span className="text-xs font-semibold uppercase tracking-wider text-white">
                Mission Log
              </span>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-white/55 py-2">No events logged yet.</p>
              ) : (
                notifications.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-white truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono text-white/50 shrink-0">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/65 mt-0.5">{item.detail}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
