import {
  Briefcase,
  Maximize2,
  Minimize2,
  Presentation,
  Smartphone,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AIRLINES } from '../../config/airlines';
import { useSimulationStore } from '../../stores/useSimulationStore';
import { AirlineLogoMark } from '../ui/AirlineLogoMark';

export function TopHeader() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const inspectorOpen = useSimulationStore((s) => s.inspectorOpen);
  const setInspectorOpen = useSimulationStore((s) => s.setInspectorOpen);
  const wifiDemoOpen = useSimulationStore((s) => s.wifiDemoOpen);
  const setWifiDemoOpen = useSimulationStore((s) => s.setWifiDemoOpen);
  const businessModelOpen = useSimulationStore((s) => s.businessModelOpen);
  const setBusinessModelOpen = useSimulationStore((s) => s.setBusinessModelOpen);
  const purchasedSession = useSimulationStore((s) => s.purchasedSessions[s.airlineId]);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeAirline = AIRLINES[airlineId];

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside embedded iframes
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-30 pointer-events-none px-4 sm:px-6 pt-3.5">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Official Active Airline Identity */}
        <div className="pointer-events-auto hud-surface rounded-2xl px-3.5 py-2 flex items-center gap-3 min-w-0">
          <AirlineLogoMark airlineId={airlineId} variant="wordmark" size={28} />
          <div className="hidden sm:block min-w-0">
            <div className="text-xs font-semibold text-white whitespace-nowrap">
              {activeAirline.name} · Starlink Aviation
            </div>
            <div className="text-[10px] text-slate-400 whitespace-nowrap">
              {activeAirline.aircraft.classLabel} · Simulated Concept
            </div>
          </div>
        </div>

        {/* Right: Clean Primary Executive Actions */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="open-business-model"
            aria-pressed={businessModelOpen}
            onClick={() => setBusinessModelOpen(!businessModelOpen)}
            className={`rounded-xl px-3 sm:px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              businessModelOpen
                ? 'bg-sky-400 text-slate-950 border border-sky-300 shadow-lg'
                : 'hud-surface text-slate-100 hover:text-white hover:bg-white/10'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Business Model</span>
          </button>

          <button
            type="button"
            data-testid="open-wifi-app"
            aria-pressed={wifiDemoOpen}
            onClick={() => setWifiDemoOpen(!wifiDemoOpen)}
            className={`rounded-xl px-3 sm:px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              wifiDemoOpen
                ? 'bg-emerald-400 text-slate-950 border border-emerald-300 shadow-lg'
                : purchasedSession
                  ? 'hud-surface text-emerald-300 border-emerald-400/40 hover:bg-white/10'
                  : 'hud-surface text-slate-100 hover:text-white hover:bg-white/10'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {purchasedSession ? 'Wi-Fi Active' : 'Buy Wi-Fi App'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            aria-label="Toggle executive briefing panel"
            aria-pressed={inspectorOpen}
            title="Executive Briefing"
            className={`hud-surface rounded-xl p-2 transition-colors cursor-pointer ${
              inspectorOpen
                ? 'text-sky-300 border-sky-400/40'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Presentation className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hud-surface rounded-xl p-2 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer hidden md:flex"
            title={isFullscreen ? 'Exit Fullscreen' : 'Presentation Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
