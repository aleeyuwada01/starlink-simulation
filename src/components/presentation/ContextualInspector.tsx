import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { AIRLINES } from '../../config/airlines';
import {
  INSTALLATION_COMPONENTS,
  NETWORK_NODES,
  PASSENGER_SCENARIOS,
  PRESENTATION_CHAPTERS,
  WINDOW_INSTALLATION_COMPONENTS,
} from '../../config/simulation/chapters';
import { useSimulationStore } from '../../stores/useSimulationStore';

export function ContextualInspector() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const mode = useSimulationStore((s) => s.mode);
  const antennaPlacement = useSimulationStore((s) => s.antennaPlacement);
  const windowStation = useSimulationStore((s) => s.windowStation);
  const guidedMode = useSimulationStore((s) => s.guidedMode);
  const currentChapterIndex = useSimulationStore((s) => s.currentChapterIndex);
  const inspectorOpen = useSimulationStore((s) => s.inspectorOpen);
  const handoffInfo = useSimulationStore((s) => s.handoffInfo);
  const explodeRatio = useSimulationStore((s) => s.explodeRatio);
  const showAntenna = useSimulationStore((s) => s.showAntenna);
  const highlightAntennaRoof = useSimulationStore((s) => s.highlightAntennaRoof);
  const selectedInstallComponentId = useSimulationStore((s) => s.selectedInstallComponentId);
  const selectedNetworkNodeId = useSimulationStore((s) => s.selectedNetworkNodeId);
  const selectedPassengerScenario = useSimulationStore((s) => s.selectedPassengerScenario);

  const setAntennaPlacement = useSimulationStore((s) => s.setAntennaPlacement);
  const setWindowStation = useSimulationStore((s) => s.setWindowStation);
  const setInspectorOpen = useSimulationStore((s) => s.setInspectorOpen);
  const goToChapter = useSimulationStore((s) => s.goToChapter);
  const prevChapter = useSimulationStore((s) => s.prevChapter);
  const nextChapter = useSimulationStore((s) => s.nextChapter);
  const triggerManualHandoff = useSimulationStore((s) => s.triggerManualHandoff);
  const setExplodeRatio = useSimulationStore((s) => s.setExplodeRatio);
  const toggleAntenna = useSimulationStore((s) => s.toggleAntenna);
  const toggleHighlightAntennaRoof = useSimulationStore((s) => s.toggleHighlightAntennaRoof);
  const setSelectedInstallComponent = useSimulationStore((s) => s.setSelectedInstallComponent);
  const setSelectedNetworkNode = useSimulationStore((s) => s.setSelectedNetworkNode);
  const setPassengerScenario = useSimulationStore((s) => s.setPassengerScenario);
  const setWifiDemoOpen = useSimulationStore((s) => s.setWifiDemoOpen);
  const setBusinessModelOpen = useSimulationStore((s) => s.setBusinessModelOpen);

  useEffect(() => {
    if (!inspectorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectorOpen, setInspectorOpen]);

  const airline = AIRLINES[airlineId];
  const chapter = PRESENTATION_CHAPTERS[currentChapterIndex];
  const isWindowArray = antennaPlacement === 'window-array';
  const activeInstallList = isWindowArray ? WINDOW_INSTALLATION_COMPONENTS : INSTALLATION_COMPONENTS;
  const selectedInstallComp =
    activeInstallList.find((c) => c.id === selectedInstallComponentId) || activeInstallList[1];
  const selectedNetworkNode =
    NETWORK_NODES.find((n) => n.id === selectedNetworkNodeId) || NETWORK_NODES[0];
  const activeScenario =
    PASSENGER_SCENARIOS.find((p) => p.id === selectedPassengerScenario) || PASSENGER_SCENARIOS[1];

  return (
    <AnimatePresence>
      {inspectorOpen && (
        <motion.aside
          key="contextual-inspector"
          initial={{ opacity: 0, x: -18, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -12, scale: 0.98, transition: { duration: 0.16, ease: 'easeOut' } }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          aria-label="Executive presentation briefing and system inspector"
          className="fixed top-[74px] left-4 sm:left-6 z-20 w-[min(350px,calc(100vw-32px))] max-h-[calc(100vh-236px)] flex flex-col hud-surface-elevated rounded-xl shadow-2xl overflow-hidden"
        >
      {/* Card Header */}
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-sky-300 flex items-center gap-1.5">
            <span>{guidedMode ? chapter.code : 'Interactive Mode'}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 truncate">{airline.name}</span>
          </div>
          <h2 className="text-sm font-semibold text-white truncate mt-0.5">
            {guidedMode ? chapter.title : mode.charAt(0).toUpperCase() + mode.slice(1) + ' View'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setInspectorOpen(false)}
          aria-label="Close briefing panel"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="px-4 py-3.5 overflow-y-auto slim-scroll space-y-3.5 text-xs text-slate-300 leading-relaxed">
        {/* Executive Chapter Narrative */}
        <div>
          <p className="text-[13px] font-medium text-white mb-1">
            {mode === 'installation' && isWindowArray
              ? 'Dual Opposite Window Starlinks (2× Opposite)'
              : chapter.subtitle}
          </p>
          <p className="text-slate-300">
            {mode === 'installation' && isWindowArray
              ? 'Two flat phased-array Starlink terminals mount on opposite sides of the aircraft (Port & Starboard windows) facing opposite directions—requiring zero roof cutouts.'
              : chapter.summary}
          </p>
        </div>

        {/* Mode-Specific Interactive Sections */}

        {/* 1. Flight Overview / Vision (Chapter 1) */}
        {mode === 'flight' && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Concept Airframe</span>
              <span className="text-white font-medium">{airline.aircraft.conceptModelName}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Starlink Mount</span>
              <span className="text-sky-300 font-medium">
                {isWindowArray ? '2× Opposite Windows (Default)' : 'Top Roof Radome'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Connectivity Link</span>
              <span className="text-emerald-400 font-semibold">
                CONNECTED · {handoffInfo.activeSatelliteId} (Simulated)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 pt-1">{airline.deploymentNote}</p>
          </div>
        )}

        {/* 2. Satellite Constellation Telemetry & Handoff (Chapter 2) */}
        {mode === 'satellite' && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="grid grid-cols-2 gap-2 font-mono-tabular">
              <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/8">
                <div className="text-[10px] text-slate-400 font-sans">Active Satellite</div>
                <div className="text-xs font-semibold text-sky-300 mt-0.5">
                  {handoffInfo.activeSatelliteId}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/8">
                <div className="text-[10px] text-slate-400 font-sans">Next Handoff Target</div>
                <div className="text-xs font-semibold text-emerald-300 mt-0.5">
                  {handoffInfo.nextSatelliteId}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/8">
                <div className="text-[10px] text-slate-400 font-sans">Elevation / Slant Range</div>
                <div className="text-xs font-semibold text-white mt-0.5">
                  {handoffInfo.elevationDeg}° / {handoffInfo.slantRangeKm} km
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/8">
                <div className="text-[10px] text-slate-400 font-sans">Simulated Link</div>
                <div className="text-xs font-semibold text-white mt-0.5">
                  {handoffInfo.simulatedThroughputMbps} Mbps · {handoffInfo.simulatedLatencyMs} ms
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={triggerManualHandoff}
              className="w-full py-2 px-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Demonstrate Satellite Handoff</span>
            </button>
            <p className="text-[11px] text-slate-400">
              Orbital positions, slant range, latency, and throughput are simulated to illustrate continuous LEO make-before-break handoffs.
            </p>
          </div>
        )}

        {/* 3. Aircraft Installation Exploded View Controls (Chapter 3) */}
        {mode === 'installation' && (
          <div className="space-y-3 pt-2 border-t border-white/10">
            {/* Mount Architecture Toggle (Default: 2x Opposite Windows vs Alternate: Top Roof Radome) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-200">
                Starlink Mounting Architecture
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => setAntennaPlacement('window-array')}
                  aria-pressed={isWindowArray}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    isWindowArray
                      ? 'bg-emerald-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  Windows 2× (Default)
                </button>
                <button
                  type="button"
                  onClick={() => setAntennaPlacement('roof-radome')}
                  aria-pressed={!isWindowArray}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    !isWindowArray
                      ? 'bg-sky-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  Top Roof Radome
                </button>
              </div>
            </div>

            {/* Selectable Window Location for the 2 Opposite-Facing Starlinks */}
            {isWindowArray && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-300">
                  2× Opposite Pair Window Location
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                  {(
                    [
                      { id: 'cabin', label: 'Cabin' },
                      { id: 'pilot', label: 'Pilot' },
                      { id: 'toilet', label: 'Toilet' },
                    ] as const
                  ).map((loc) => {
                    const active = windowStation === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        data-testid={`window-station-${loc.id}`}
                        aria-pressed={active}
                        onClick={() => setWindowStation(loc.id)}
                        className={`py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-400/90 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {loc.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <label htmlFor="explode-slider" className="text-slate-200 font-medium">
                  Exploded Assembly Separation
                </label>
                <span className="font-mono-tabular text-sky-300">
                  {Math.round(explodeRatio * 100)}%
                </span>
              </div>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeRatio * 100)}
                onChange={(e) => setExplodeRatio(Number(e.target.value) / 100)}
                className="w-full aero-slider"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleAntenna}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-white/8 hover:bg-white/14 text-[11px] font-medium text-white transition-colors cursor-pointer"
              >
                {showAntenna ? 'Hide Starlinks' : 'Show Starlinks'}
              </button>
              <button
                type="button"
                onClick={toggleHighlightAntennaRoof}
                className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  highlightAntennaRoof
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'bg-white/8 text-slate-300 hover:text-white'
                }`}
              >
                {highlightAntennaRoof
                  ? isWindowArray
                    ? 'Window Zones Active'
                    : 'Roof Zone Active'
                  : isWindowArray
                    ? 'Highlight Windows'
                    : 'Highlight Roof Zone'}
              </button>
            </div>

            {/* Component Selector List */}
            <div className="grid grid-cols-2 gap-1.5">
              {activeInstallList.map((comp) => {
                const active = comp.id === selectedInstallComp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setSelectedInstallComponent(comp.id)}
                    className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 text-white border border-sky-400/40 font-medium'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {comp.stepNumber}. {comp.name.split(' ').slice(0, 2).join(' ')}
                  </button>
                );
              })}
            </div>

            {/* Selected Component Business Explanation */}
            <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 space-y-1.5">
              <div className="text-xs font-semibold text-white">{selectedInstallComp.name}</div>
              <p className="text-[11px] text-slate-300">{selectedInstallComp.role}</p>
              <p className="text-[11px] text-slate-400">{selectedInstallComp.howItWorks}</p>
              <p className="text-[11px] text-amber-300/90 pt-1">{selectedInstallComp.businessNote}</p>
            </div>
          </div>
        )}

        {/* 4. Onboard Network Architecture Diagram & Inspector (Chapter 4) */}
        {mode === 'network' && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="text-[11px] font-medium text-slate-400">
              Select a stage in the conceptual onboard chain:
            </div>
            <div className="flex flex-col items-stretch gap-1">
              {NETWORK_NODES.map((node, i) => {
                const active = node.id === selectedNetworkNode.id;
                return (
                  <div key={node.id} className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedNetworkNode(node.id)}
                      className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 text-white border border-sky-400/45'
                          : 'bg-white/[0.04] text-slate-300 hover:bg-white/10 border border-transparent'
                      }`}
                    >
                      <span>{i + 1}. {node.name}</span>
                      <span className="text-[10px] text-sky-300">{active ? 'Selected' : 'Inspect'}</span>
                    </button>
                    {i < NETWORK_NODES.length - 1 && (
                      <ArrowDown className="w-3.5 h-3.5 text-sky-400/70 my-0.5" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10 space-y-1.5">
              <div className="text-xs font-semibold text-white">{selectedNetworkNode.name}</div>
              <p className="text-[11px] text-slate-200">{selectedNetworkNode.role}</p>
              <p className="text-[11px] text-slate-400">{selectedNetworkNode.howItWorks}</p>
              <p className="text-[11px] text-emerald-300/90 pt-0.5">
                Executive impact: {selectedNetworkNode.whyImportant}
              </p>
            </div>
            <p className="text-[10px] text-slate-400">
              Conceptual architecture only; router and access point models are not yet specified or certified for this aircraft.
            </p>
          </div>
        )}

        {/* 5. Passenger Cabin Scenarios (Chapters 5 & 6) */}
        {(mode === 'cabin' || mode === 'performance') && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Cabin Layout</span>
              <span className="text-white font-medium">
                {airline.aircraft.cabinLayout} Seating · {airline.name}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {PASSENGER_SCENARIOS.map((sc) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setPassengerScenario(sc.id)}
                    className={`px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 border border-sky-400/45 text-white'
                        : 'bg-white/[0.04] border border-transparent text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="truncate">{sc.code}: {sc.label}</span>
                      <span className="font-mono-tabular text-sky-300 shrink-0">{sc.seatLabel}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{sc.activityTitle}</div>
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-medium">{activeScenario.deviceType}</span>
                <span className="font-mono-tabular text-emerald-400">
                  ~{activeScenario.illustrativeDemandMbps} Mbps · {activeScenario.illustrativeLatencyMs} ms (Sim)
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{activeScenario.description}</p>
            </div>

            <button
              type="button"
              onClick={() => setWifiDemoOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Launch Interactive Passenger Wi-Fi &amp; Speed Test
            </button>
          </div>
        )}

        {/* 6. Chapter 7: Executive Value Proposition & Reference Visuals */}
        {mode === 'opportunity' && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="grid grid-cols-2 gap-2">
              <img
                src={airline.aircraft.referenceImages.exterior}
                alt={`${airline.name} exterior reference`}
                referrerPolicy="no-referrer"
                className="w-full h-20 object-cover rounded-lg border border-white/10"
              />
              <img
                src={airline.aircraft.referenceImages.cabin}
                alt={`${airline.name} cabin reference`}
                referrerPolicy="no-referrer"
                className="w-full h-20 object-cover rounded-lg border border-white/10"
              />
            </div>

            <div className="space-y-2">
              {airline.opportunityPillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="p-2.5 rounded-lg bg-white/[0.04] border border-white/8"
                >
                  <div className="text-[10px] text-sky-300 font-medium">{pillar.category}</div>
                  <div className="text-xs font-semibold text-white mt-0.5">{pillar.title}</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{pillar.detail}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setBusinessModelOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Open Revenue &amp; Business Model Simulator
            </button>
            <p className="text-[10px] text-amber-300/90">
              Disclaimer: This interactive showcase is a conceptual sales &amp; technical visualization. No Starlink installation, certification, or airline deployment timeline is claimed or implied.
            </p>
          </div>
        )}
      </div>

      {/* Guided Presentation Chapter Navigation Footer */}
      <div className="px-4 py-2.5 border-t border-white/10 bg-black/25 shrink-0 space-y-2">
        {/* Chapter Quick Dots */}
        <div className="flex items-center justify-between gap-1" role="tablist" aria-label="Presentation chapters">
          {PRESENTATION_CHAPTERS.map((ch, idx) => {
            const active = idx === currentChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${ch.code}: ${ch.title}`}
                onClick={() => goToChapter(idx)}
                className={`flex-1 h-1.5 rounded-full transition-colors cursor-pointer ${
                  active ? 'bg-sky-400' : 'bg-white/15 hover:bg-white/30'
                }`}
                title={`${ch.code}: ${ch.title}`}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={prevChapter}
            className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <span className="text-[11px] font-mono-tabular text-slate-400">
            {currentChapterIndex + 1} / {PRESENTATION_CHAPTERS.length}
          </span>

          <button
            type="button"
            onClick={nextChapter}
            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
