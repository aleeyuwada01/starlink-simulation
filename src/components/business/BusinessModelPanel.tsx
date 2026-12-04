import {
  Briefcase,
  Megaphone,
  Smartphone,
  Ticket,
  TrendingUp,
  Wifi,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AIRLINES } from '../../config/airlines';
import { useSimulationStore } from '../../stores/useSimulationStore';
import {
  computeBusinessModelProjection,
  formatNgnCompact,
} from '../../utils/simulationLogic';
import { AirlineLogoMark } from '../ui/AirlineLogoMark';

const MONETIZATION_STREAMS = [
  {
    icon: Wifi,
    title: 'Tiered In-Flight Wi-Fi Passes',
    tag: '₦10,000 – ₦25,000 / flight',
    detail:
      'Direct passenger checkout via onboard portal (Standard ₦10,000, Priority Stream & Call ₦18,000, Executive Multi-Device ₦25,000).',
  },
  {
    icon: Megaphone,
    title: 'Captive Portal Sponsorships & Ads',
    tag: 'Banks · Telcos · Fintech',
    detail:
      'High-attention sponsored landing banners and free 10-minute sponsored Wi-Fi sessions funded by Nigerian enterprise brands.',
  },
  {
    icon: Ticket,
    title: 'Fare Bundles & Loyalty Upsells',
    tag: 'Ticket Checkout Add-On',
    detail:
      'Pre-sell Starlink Wi-Fi during online booking or bundle complimentary access into Business, Flex, and frequent-flyer tiers.',
  },
  {
    icon: Briefcase,
    title: 'Charter, Corporate & Hajj Premium',
    tag: 'B2B & VIP Routes',
    detail:
      'Include guaranteed high-speed connectivity packages in corporate contracts, VIP charters, and seasonal international flights.',
  },
];

export function BusinessModelPanel() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const businessModelOpen = useSimulationStore((s) => s.businessModelOpen);
  const setBusinessModelOpen = useSimulationStore((s) => s.setBusinessModelOpen);
  const setWifiDemoOpen = useSimulationStore((s) => s.setWifiDemoOpen);

  const airline = AIRLINES[airlineId];
  const defaults = airline.businessDefaults;

  const [fleetCount, setFleetCount] = useState(defaults.fleetAircraftCount);
  const [flightsPerDay, setFlightsPerDay] = useState(defaults.flightsPerDayPerAircraft);
  const [takeRatePct, setTakeRatePct] = useState(defaults.wifiTakeRatePct);
  const [avgPlanPriceNgn, setAvgPlanPriceNgn] = useState(defaults.avgPlanPriceNgn);

  // Sync defaults smoothly whenever presenter switches Rano Air <-> Max Air
  useEffect(() => {
    setFleetCount(defaults.fleetAircraftCount);
    setFlightsPerDay(defaults.flightsPerDayPerAircraft);
    setTakeRatePct(defaults.wifiTakeRatePct);
    setAvgPlanPriceNgn(defaults.avgPlanPriceNgn);
  }, [
    airlineId,
    defaults.fleetAircraftCount,
    defaults.flightsPerDayPerAircraft,
    defaults.wifiTakeRatePct,
    defaults.avgPlanPriceNgn,
  ]);

  // Allow Escape key to close panel smoothly
  useEffect(() => {
    if (!businessModelOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBusinessModelOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [businessModelOpen, setBusinessModelOpen]);

  const projection = computeBusinessModelProjection({
    seatCount: airline.aircraft.illustrativeSeatCount,
    fleetAircraftCount: fleetCount,
    flightsPerDayPerAircraft: flightsPerDay,
    operatingDaysPerMonth: defaults.operatingDaysPerMonth,
    avgLoadFactorPct: defaults.avgLoadFactorPct,
    wifiTakeRatePct: takeRatePct,
    avgPlanPriceNgn,
    monthlySponsorshipPerAircraftNgn: defaults.monthlySponsorshipPerAircraftNgn,
    charterPremiumMonthlyPerAircraftNgn: defaults.charterPremiumMonthlyPerAircraftNgn,
  });

  const wifiSharePct = Math.round(
    (projection.monthlyPassengerWifiPerAircraftNgn / Math.max(1, projection.monthlyTotalPerAircraftNgn)) *
      100,
  );
  const sponsorSharePct = Math.round(
    (projection.monthlySponsorshipPerAircraftNgn / Math.max(1, projection.monthlyTotalPerAircraftNgn)) *
      100,
  );
  const charterSharePct = Math.max(0, 100 - wifiSharePct - sponsorSharePct);

  return (
    <AnimatePresence>
      {businessModelOpen && (
        <motion.section
          key="business-model-panel"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16, ease: 'easeOut' } }}
          transition={{ type: 'spring', stiffness: 330, damping: 30 }}
          aria-label={`${airline.name} Starlink Business Model & Revenue Simulator`}
          data-testid="business-model-panel"
          className="fixed inset-x-4 top-[74px] bottom-[84px] sm:inset-x-auto sm:right-6 sm:w-[min(760px,calc(100vw-48px))] z-30 hud-surface-elevated rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-black/25 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <AirlineLogoMark airlineId={airlineId} variant="wordmark" size={32} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                {airline.name} Revenue &amp; Business Model
              </h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/25 shrink-0">
                ILLUSTRATIVE MODEL
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              How {airline.name} turns Starlink Wi-Fi into recurring Naira ancillary revenue ({airline.aircraft.illustrativeSeatCount}-seat {airline.aircraft.cabinLayout} cabin)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setBusinessModelOpen(false)}
          aria-label="Close business model panel"
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-5">
        {/* Top Hero Revenue KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="text-[11px] text-slate-400">Est. Revenue / Flight</div>
            <div
              data-testid="biz-revenue-per-flight"
              className="text-xl font-extrabold font-mono-tabular text-white mt-1"
            >
              ₦{projection.revenuePerFlightNgn.toLocaleString('en-NG')}
            </div>
            <div className="text-[11px] text-sky-300 mt-1">
              {projection.paidUsersPerFlight} paid buyers / {projection.passengersPerFlight} pax
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="text-[11px] text-slate-400">Monthly Fleet Gross (All Streams)</div>
            <div
              data-testid="biz-monthly-fleet"
              className="text-xl font-extrabold font-mono-tabular text-emerald-400 mt-1"
            >
              {formatNgnCompact(projection.monthlyFleetTotalNgn)}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              {formatNgnCompact(projection.monthlyTotalPerAircraftNgn)} / aircraft · {fleetCount} jets
            </div>
          </div>

          <div
            className="p-4 rounded-xl border border-white/15"
            style={{
              background: `linear-gradient(135deg, ${airline.colors.primary}38 0%, rgba(15,23,42,0.85) 100%)`,
            }}
          >
            <div className="text-[11px] text-slate-200 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Projected Annual Fleet Revenue</span>
            </div>
            <div
              data-testid="biz-annual-fleet"
              className="text-2xl font-extrabold font-mono-tabular text-white mt-1"
            >
              {formatNgnCompact(projection.annualFleetTotalNgn)}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              ≈ ${projection.annualFleetUsdApprox.toLocaleString('en-US')} / yr (Illustrative)
            </div>
          </div>
        </div>

        {/* Fleet & Daily Schedule Basis Banner */}
        <div
          data-testid="biz-fleet-basis"
          className="px-3.5 py-2.5 rounded-xl bg-sky-500/8 border border-sky-400/20 flex flex-wrap items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-slate-200 font-medium">{defaults.fleetBasisSummary}</span>
          <span className="font-mono-tabular text-sky-300 font-semibold">
            {projection.dailyFleetFlights} flights/day · {projection.operatingDaysPerMonth} active days/mo ({projection.monthlyFleetFlights.toLocaleString('en-NG')} flights/mo)
          </span>
        </div>

        {/* Interactive Naira Calculator Sliders */}
        <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Interactive Revenue Calculator ({airline.name})
            </h3>
            <span className="text-[11px] text-slate-400">Adjust assumptions live</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="biz-plan-price" className="text-slate-300">Avg. Wi-Fi Plan Price</label>
                <span className="font-mono-tabular font-bold text-white">
                  ₦{avgPlanPriceNgn.toLocaleString('en-NG')}
                </span>
              </div>
              <input
                id="biz-plan-price"
                type="range"
                min={10000}
                max={25000}
                step={500}
                value={avgPlanPriceNgn}
                onChange={(e) => setAvgPlanPriceNgn(Number(e.target.value))}
                className="w-full aero-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="biz-take-rate" className="text-slate-300">Passenger Adoption Rate</label>
                <span className="font-mono-tabular font-bold text-sky-300">{takeRatePct}%</span>
              </div>
              <input
                id="biz-take-rate"
                type="range"
                min={8}
                max={45}
                step={1}
                value={takeRatePct}
                onChange={(e) => setTakeRatePct(Number(e.target.value))}
                className="w-full aero-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="biz-fleet-count" className="text-slate-300">Equipped Aircraft in Fleet</label>
                <span className="font-mono-tabular font-bold text-white">{fleetCount} aircraft</span>
              </div>
              <input
                id="biz-fleet-count"
                type="range"
                min={1}
                max={defaults.maxFleetSlider}
                step={1}
                value={fleetCount}
                onChange={(e) => setFleetCount(Number(e.target.value))}
                className="w-full aero-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="biz-flights-day" className="text-slate-300">Flights / Day per Aircraft</label>
                <span className="font-mono-tabular font-bold text-white">{flightsPerDay} flights</span>
              </div>
              <input
                id="biz-flights-day"
                type="range"
                min={1}
                max={6}
                step={1}
                value={flightsPerDay}
                onChange={(e) => setFlightsPerDay(Number(e.target.value))}
                className="w-full aero-slider"
              />
            </div>
          </div>

          {/* Revenue Mix Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-white/10">
              <div
                className="h-full bg-sky-400 transition-all duration-300"
                style={{ width: `${wifiSharePct}%` }}
              />
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${sponsorSharePct}%` }}
              />
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${charterSharePct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                Paid Wi-Fi Passes ({wifiSharePct}%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Portal Sponsorships ({sponsorSharePct}%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Bundles &amp; Charter ({charterSharePct}%)
              </span>
            </div>
          </div>
        </div>

        {/* 4 Revenue Streams Breakdown */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
            Four Ways {airline.name} Generates Revenue
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MONETIZATION_STREAMS.map((stream) => {
              const Icon = stream.icon;
              return (
                <div
                  key={stream.title}
                  className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <Icon className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>{stream.title}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-300 whitespace-nowrap">
                      {stream.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{stream.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer CTA to launch native ₦10,000 Purchase App */}
      <div className="px-5 py-3.5 border-t border-white/10 bg-black/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <p className="text-[10px] text-slate-400 max-w-md">
          Illustrative gross revenue model before Starlink Aviation service fees, STC/hardware amortization, and payment gateway charges.
        </p>
        <button
          type="button"
          data-testid="biz-try-purchase-app"
          onClick={() => setWifiDemoOpen(true)}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
          style={{ backgroundColor: airline.colors.primary }}
        >
          <Smartphone className="w-4 h-4" />
          <span>Try ₦10,000 In-Flight Purchase App</span>
        </button>
      </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
