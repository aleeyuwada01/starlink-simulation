import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AIRLINES } from '../../config/airlines';
import { useSimulationStore } from '../../stores/useSimulationStore';
import { AirlineLogoMark } from './AirlineLogoMark';

export function CinematicLoader() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    if (!visible) return;
    let dismissTimer: number | null = null;
    const interval = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          window.clearInterval(interval);
          dismissTimer = window.setTimeout(() => setVisible(false), 240);
          return 100;
        }
        return Math.min(100, p + 18);
      });
    }, 160);
    return () => {
      window.clearInterval(interval);
      if (dismissTimer !== null) window.clearTimeout(dismissTimer);
    };
  }, [visible]);

  const airline = AIRLINES[airlineId];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cinematic-loader"
          data-testid="cinematic-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-50 bg-[#050914] flex flex-col items-center justify-center px-6 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md w-full space-y-6"
          >
            <div className="flex items-center justify-center">
              <AirlineLogoMark airlineId={airlineId} variant="wordmark" size={48} />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-sky-400 tracking-wide">
                Executive Aviation Connectivity Showcase
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                {airline.name} · Starlink In-Flight Connectivity
              </h1>
              <p className="text-sm text-slate-400">
                Preparing 3D aerospace environment for {airline.name}
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-200 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-400">
                <span>Initializing 3D Airframe &amp; LEO Constellation</span>
                <span>{progress}%</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setVisible(false)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Enter Simulation
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
