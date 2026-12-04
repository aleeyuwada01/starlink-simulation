import {
  ChevronDown,
  ChevronUp,
  Eye,
  Network,
  Orbit,
  Pause,
  Play,
  Users,
  Wrench,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { SimulationMode } from '../../config/simulation/chapters';
import { useSimulationStore } from '../../stores/useSimulationStore';

const VIEW_TABS: Array<{
  id: string;
  label: string;
  mode: SimulationMode;
  icon: typeof Eye;
}> = [
  { id: 'overview', label: 'Flight', mode: 'flight', icon: Eye },
  { id: 'satellite', label: 'Orbit', mode: 'satellite', icon: Orbit },
  { id: 'installation', label: 'Antenna', mode: 'installation', icon: Wrench },
  { id: 'network', label: 'Network', mode: 'network', icon: Network },
  { id: 'cabin', label: 'Cabin', mode: 'cabin', icon: Users },
];

export function BottomControlDock() {
  const mode = useSimulationStore((s) => s.mode);
  const antennaPlacement = useSimulationStore((s) => s.antennaPlacement);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const controlsCollapsed = useSimulationStore((s) => s.controlsCollapsed);
  const telemetry = useSimulationStore((s) => s.telemetry);

  const setMode = useSimulationStore((s) => s.setMode);
  const setAntennaPlacement = useSimulationStore((s) => s.setAntennaPlacement);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const toggleControlsCollapsed = useSimulationStore((s) => s.toggleControlsCollapsed);

  const activeTabMode: SimulationMode =
    mode === 'performance' ? 'cabin' : mode === 'opportunity' ? 'flight' : mode;

  return (
    <div className="fixed bottom-3.5 inset-x-0 z-30 pointer-events-none flex flex-col items-center px-3">
      <AnimatePresence mode="wait" initial={false}>
        {controlsCollapsed ? (
          <motion.button
            key="dock-collapsed"
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={toggleControlsCollapsed}
            aria-expanded={false}
            className="pointer-events-auto hud-surface rounded-full px-4 py-1.5 text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5 shadow-xl cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </motion.button>
        ) : (
          <motion.div
            key="dock-expanded"
            data-testid="bottom-control-dock"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="pointer-events-auto hud-surface-elevated rounded-2xl px-2.5 py-2 shadow-2xl flex flex-wrap md:flex-nowrap items-center justify-center gap-2 max-w-[1120px]"
          >
            {/* Play / Pause */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause simulation' : 'Start simulation'}
              className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-white transition-colors active:scale-95 cursor-pointer shrink-0"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            {/* Clean Primary View Switcher with Smooth Spring-Sliding Pill */}
            <div className="flex items-center gap-1 overflow-x-auto" role="group" aria-label="Camera views">
              {VIEW_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTabMode === tab.mode;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(tab.mode)}
                    className={`relative px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-slate-950' : 'text-slate-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dock-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-sky-400 shadow-sm"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:block h-5 w-px bg-white/12 mx-0.5" />

            {/* Compact Starlink Mount Architecture Toggle: 2x Opposite Windows (Default) vs Top Roof */}
            <div
              className="flex items-center rounded-xl bg-white/[0.06] p-0.5 border border-white/10 shrink-0"
              role="group"
              aria-label="Starlink mount position"
            >
              <button
                type="button"
                data-testid="mount-switch-windows"
                aria-pressed={antennaPlacement === 'window-array'}
                onClick={() => setAntennaPlacement('window-array')}
                title="Default: 2 opposite-facing Starlinks on Port & Starboard windows"
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  antennaPlacement === 'window-array'
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Windows 2×
              </button>
              <button
                type="button"
                data-testid="mount-switch-roof"
                aria-pressed={antennaPlacement === 'roof-radome'}
                onClick={() => setAntennaPlacement('roof-radome')}
                title="Alternate: Top dorsal fuselage roof Starlink radome"
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  antennaPlacement === 'roof-radome'
                    ? 'bg-sky-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Roof Top
              </button>
            </div>

            <div className="hidden xl:block h-5 w-px bg-white/12 mx-0.5" />

            {/* Clean Minimal Simulated Telemetry Readout */}
            <div className="hidden xl:flex items-center gap-2.5 px-1.5 text-[11px] font-mono-tabular text-slate-300 whitespace-nowrap">
              <span className="text-emerald-400 font-semibold">{telemetry.activeSatelliteId}</span>
              <span className="text-slate-600">·</span>
              <span className="text-sky-300 font-semibold">{telemetry.simulatedThroughputMbps} Mbps</span>
              <span className="text-slate-600">·</span>
              <span>{telemetry.simulatedLatencyMs} ms</span>
              <span className="text-amber-300/90 font-sans text-[10px] font-semibold">SIM</span>
            </div>

            {/* Collapse handle */}
            <button
              type="button"
              onClick={toggleControlsCollapsed}
              aria-label="Hide controls"
              title="Hide Controls (H)"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
