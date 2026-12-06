import { useEffect } from 'react';
import { BusinessModelPanel } from './components/business/BusinessModelPanel';
import { TopHeader } from './components/navigation/TopHeader';
import { PassengerWifiPortal } from './components/passenger/PassengerWifiPortal';
import { ContextualInspector } from './components/presentation/ContextualInspector';
import { BottomControlDock } from './components/simulation/BottomControlDock';
import { CinematicLoader } from './components/ui/CinematicLoader';
import { AIRLINES } from './config/airlines';
import { SimulationCanvas } from './scenes/SimulationCanvas';
import { useSimulationStore } from './stores/useSimulationStore';
import { resolveAirlineFromLocation } from './utils/simulationLogic';

export default function App() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const mode = useSimulationStore((s) => s.mode);
  const cameraPreset = useSimulationStore((s) => s.cameraPreset);
  const currentChapterIndex = useSimulationStore((s) => s.currentChapterIndex);

  // Sync airline when navigating via /max-air, /rano-air, /aa-rano-air, ?airline=..., or #/...
  useEffect(() => {
    const syncFromLocation = () => {
      const targetAirline = resolveAirlineFromLocation(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      );
      if (useSimulationStore.getState().airlineId !== targetAirline) {
        useSimulationStore.getState().setAirline(targetAirline);
      }
    };
    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    const airline = AIRLINES[airlineId];
    document.title = `${airline.name} — Starlink In-Flight Connectivity Simulator`;
  }, [airlineId]);

  // Executive presentation keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const store = useSimulationStore.getState();
      if (e.key === 'ArrowRight') {
        store.nextChapter();
      } else if (e.key === 'ArrowLeft') {
        store.prevChapter();
      } else if (e.key === 'h' || e.key === 'H') {
        store.toggleControlsCollapsed();
      } else if (e.key === ' ') {
        e.preventDefault();
        store.togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main
      data-airline={airlineId}
      data-mode={mode}
      data-camera={cameraPreset}
      data-chapter={currentChapterIndex + 1}
      className="relative w-screen h-screen overflow-hidden bg-[#050914] select-none"
    >
      {/* Full-Viewport 3D WebGL Aerospace Engine */}
      <SimulationCanvas />

      {/* Simplified Top Executive Airline Switcher & Presentation Header */}
      <TopHeader />

      {/* Contextual Chapter Briefing & System Inspector (toggled cleanly on demand) */}
      <ContextualInspector />

      {/* Interactive Business Model & Naira Revenue Simulator */}
      <BusinessModelPanel />

      {/* Native-Style Smartphone In-Flight Wi-Fi Purchase & Access App */}
      <PassengerWifiPortal />

      {/* Sleek Single-Row Bottom Simulation Dock */}
      <BottomControlDock />

      {/* Cinematic Opening Reveal (bypassed via ?autostart=1) */}
      <CinematicLoader />
    </main>
  );
}
