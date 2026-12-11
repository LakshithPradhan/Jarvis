import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import {
  AstronautIcon,
  ExpeditionPlanetIcon,
  HazardThermalIcon,
  SatelliteDishIcon,
} from '../icons/JarvisIcons';
import {
  HardwareComponentsState,
  MissionApplication,
  MissionCategory,
  MissionId,
} from '../../types/jarvis';

interface MissionApplicationsSectionProps {
  missions: MissionApplication[];
  activeMissionId: MissionId;
  activeFilter: MissionCategory;
  pageIndex: number;
  totalPages: number;
  componentsHealth: HardwareComponentsState;
  onSelectFilter: (filter: MissionCategory) => void;
  onPageChange: (nextIndex: number) => void;
  onOpenMission: (mission: MissionApplication) => void;
  onToggleHardwareQuickFilter: () => void;
}

const FILTER_OPTIONS: MissionCategory[] = [
  'All Missions',
  'Spacecraft',
  'Satellite',
  'Expedition',
  'Hardware Ready',
];

function renderMissionIcon(id: MissionId) {
  switch (id) {
    case 'astronaut-assistant':
      return <AstronautIcon className="w-12 h-12 text-white" />;
    case 'satellite-ground':
      return <SatelliteDishIcon className="w-12 h-12 text-white" />;
    case 'hazardous-env':
      return <HazardThermalIcon className="w-12 h-12 text-white" />;
    case 'scientific-expedition':
      return <ExpeditionPlanetIcon className="w-12 h-12 text-white" />;
  }
}

export const MissionApplicationsSection: React.FC<MissionApplicationsSectionProps> = ({
  missions,
  activeMissionId,
  activeFilter,
  pageIndex,
  totalPages,
  componentsHealth,
  onSelectFilter,
  onPageChange,
  onOpenMission,
  onToggleHardwareQuickFilter,
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.45 }}
      className="bg-[#050505] pt-8 sm:pt-10 pb-12 px-4 sm:px-8"
      aria-label="Mission Applications"
    >
      {/* Top Row: Heading + Pager */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-light tracking-[0.06em] uppercase text-white">
            MISSION APPLICATIONS
          </h2>
          <p className="text-sm text-white/60 mt-1">
            One intelligent voice engine. Multiple mission environments.
          </p>
        </div>

        {/* Pager */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(0, pageIndex - 1))}
            disabled={pageIndex === 0}
            aria-label="Previous mission page"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:border-[#dcff3c] hover:text-[#dcff3c] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-xs font-mono tabular-nums text-white/75 px-1">
            <span className="text-white font-semibold">0{pageIndex + 1}</span>
            <span className="mx-1 text-white/35">/</span>
            <span>0{totalPages}</span>
          </div>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages - 1, pageIndex + 1))}
            disabled={pageIndex >= totalPages - 1}
            aria-label="Next mission page"
            className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:border-[#dcff3c] hover:text-[#dcff3c] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-7">
        <div className="flex items-center gap-2 flex-wrap">
          {FILTER_OPTIONS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => onSelectFilter(filter)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-[#dcff3c] text-[#050505] border-[#dcff3c] font-semibold'
                    : 'bg-transparent text-white/75 border-white/20 hover:border-white/50 hover:text-white'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* Round Filter Button with Lime Status Dot */}
        <button
          type="button"
          onClick={onToggleHardwareQuickFilter}
          title="Toggle Hardware Ready Filter"
          aria-label="Toggle Hardware Ready quick filter"
          className="relative w-10 h-10 rounded-full border border-white/25 bg-white/[0.04] hover:border-[#dcff3c] flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span
            className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
              activeFilter === 'Hardware Ready' ? 'bg-[#dcff3c]' : 'bg-[#dcff3c]/70'
            }`}
          />
        </button>
      </div>

      {/* Mission Cards Grid / Horizontal Scroll-Snap on Mobile */}
      {missions.length === 0 ? (
        <div className="rounded-[1.8rem] border border-white/15 bg-white/[0.03] p-8 text-center text-sm text-white/60">
          No mission environments match the selected filter with current hardware state.
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeFilter}-${pageIndex}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex md:grid md:grid-cols-2 xl:grid-cols-3 gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0"
          >
            {missions.map((mission, idx) => {
              const isSelected = mission.id === activeMissionId;
              const hardwareReady = mission.hardwareRequired.every(
                (key) => componentsHealth[key] === 'CONNECTED',
              );

              return (
                <motion.article
                  key={mission.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  onClick={() => onOpenMission(mission)}
                  className={`min-w-[84vw] sm:min-w-[340px] md:min-w-0 snap-start rounded-[1.85rem] p-5 sm:p-6 border transition-all cursor-pointer flex flex-col justify-between gap-5 ${
                    isSelected
                      ? 'bg-[#141a16] border-[#dcff3c]/70 shadow-[0_0_32px_rgba(220,255,60,0.12)]'
                      : 'bg-[#0e110f] border-white/15 hover:border-white/35 hover:bg-[#131714]'
                  }`}
                >
                  <div>
                    {/* Top row: Original Aerospace Icon + Status Indicator */}
                    <div className="flex items-start justify-between gap-3">
                      {renderMissionIcon(mission.id)}

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-white/55">
                          {mission.shortCode}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isSelected ? 'bg-[#dcff3c]' : 'bg-[#dcff3c]/45'
                          }`}
                          title={isSelected ? 'Active Mission Module' : 'Available Mission Module'}
                        />
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div className="mt-4">
                      <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#dcff3c]/90">
                        {mission.accentTag}
                      </div>
                      <h3 className="text-lg font-semibold tracking-tight text-white mt-1">
                        {mission.title}
                      </h3>
                      <p className="text-sm text-white/65 mt-1.5 leading-relaxed">
                        {mission.description}
                      </p>
                    </div>

                    {/* Feature Tags */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {mission.features.slice(0, 4).map((feat) => (
                        <span
                          key={feat}
                          className="text-[11px] text-white/80 bg-white/[0.06] border border-white/10 rounded-full px-2.5 py-1"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom: Hardware Availability & Open Application */}
                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                        {hardwareReady ? 'Hardware Ready' : 'Requires Link'}
                      </div>
                      <div className="text-[11px] text-white/70 truncate">
                        {mission.hardwareSummary}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenMission(mission);
                      }}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#dcff3c] text-[#050505]'
                          : 'bg-white text-[#050505] hover:bg-[#dcff3c]'
                      }`}
                    >
                      <span>{isSelected ? 'Active Mission' : 'Open Application'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </motion.section>
  );
};
