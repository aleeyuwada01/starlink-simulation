import {
  ArrowLeft,
  BatteryFull,
  Check,
  CheckCircle2,
  CreditCard,
  Gauge,
  Globe,
  Landmark,
  Loader2,
  Plane,
  Play,
  Receipt,
  Smartphone,
  Video,
  Wifi,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { AIRLINES } from '../../config/airlines';
import type { NetworkConditionId } from '../../config/simulation/chapters';
import { useSimulationStore } from '../../stores/useSimulationStore';
import {
  computeSimulatedSpeedTest,
  INFLIGHT_WIFI_PLANS,
  type SimulatedSpeedResult,
  type WifiPlanOption,
} from '../../utils/simulationLogic';
import { AirlineLogoMark } from '../ui/AirlineLogoMark';

type PhoneScreen = 'plans' | 'checkout' | 'processing' | 'success' | 'connected';
type ConnectedTab = 'home' | 'browser' | 'stream' | 'call';
type PaymentMethodId = 'card' | 'transfer' | 'wallet';

const PAYMENT_METHODS: Array<{
  id: PaymentMethodId;
  label: string;
  detail: string;
  icon: typeof CreditCard;
}> = [
  { id: 'card', label: 'Debit Card', detail: 'Visa / Verve / Mastercard •••• 4242', icon: CreditCard },
  { id: 'transfer', label: 'Bank Transfer', detail: 'Instant Nigerian bank checkout', icon: Landmark },
  { id: 'wallet', label: 'Apple Pay', detail: 'One-tap Express checkout', icon: Smartphone },
];

const CONDITION_IDS: NetworkConditionId[] = ['excellent', 'good', 'moderate', 'congested'];
const SEAT_OPTIONS = ['2A', '4A', '6C', '11F'];

const SCREEN_TRANSITION = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function PassengerWifiPortal() {
  const airlineId = useSimulationStore((s) => s.airlineId);
  const wifiDemoOpen = useSimulationStore((s) => s.wifiDemoOpen);
  const setWifiDemoOpen = useSimulationStore((s) => s.setWifiDemoOpen);
  const networkCondition = useSimulationStore((s) => s.networkCondition);
  const setNetworkCondition = useSimulationStore((s) => s.setNetworkCondition);
  const purchasedSession = useSimulationStore((s) => s.purchasedSessions[s.airlineId]);
  const recordWifiPurchase = useSimulationStore((s) => s.recordWifiPurchase);
  const clearWifiPurchase = useSimulationStore((s) => s.clearWifiPurchase);

  const [screen, setScreen] = useState<PhoneScreen>('plans');
  const [selectedPlanId, setSelectedPlanId] = useState<WifiPlanOption['id']>('full_flight');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('card');
  const [seatNumber, setSeatNumber] = useState('4A');
  const [connectedTab, setConnectedTab] = useState<ConnectedTab>('home');
  const [streamPlaying, setStreamPlaying] = useState(true);
  const [testing, setTesting] = useState(false);
  const [speedResult, setSpeedResult] = useState<SimulatedSpeedResult>(() =>
    computeSimulatedSpeedTest('excellent', 0.72),
  );

  const paymentTimerRef = useRef<number | null>(null);

  const airline = AIRLINES[airlineId];
  const selectedPlan =
    INFLIGHT_WIFI_PLANS.find((p) => p.id === selectedPlanId) || INFLIGHT_WIFI_PLANS[0];

  // Clear any pending payment timer safely
  const clearPaymentTimer = () => {
    if (paymentTimerRef.current !== null) {
      window.clearTimeout(paymentTimerRef.current);
      paymentTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPaymentTimer();
  }, []);

  // Sync phone view when switching between Rano Air and Max Air
  useEffect(() => {
    clearPaymentTimer();
    const existingSession = useSimulationStore.getState().purchasedSessions[airlineId];
    if (existingSession) {
      setScreen('connected');
    } else {
      setScreen('plans');
      setSelectedPlanId('full_flight');
    }
  }, [airlineId]);

  // Allow Escape key to close the phone app cleanly
  useEffect(() => {
    if (!wifiDemoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearPaymentTimer();
        setWifiDemoOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wifiDemoOpen, setWifiDemoOpen]);

  useEffect(() => {
    setSpeedResult(computeSimulatedSpeedTest(networkCondition, 0.7));
  }, [networkCondition]);

  useEffect(() => {
    if (!testing) return;
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      const waveSeed = 0.48 + Math.sin(step * 0.75) * 0.28;
      setSpeedResult(computeSimulatedSpeedTest(networkCondition, waveSeed));
      if (step >= 10) {
        window.clearInterval(timer);
        setTesting(false);
        setSpeedResult(computeSimulatedSpeedTest(networkCondition, 0.76));
      }
    }, 85);
    return () => window.clearInterval(timer);
  }, [testing, networkCondition]);

  const handleConfirmPurchase = () => {
    clearPaymentTimer();
    setScreen('processing');
    const chosenAirlineId = airlineId;
    const chosenPlan = selectedPlan;
    const chosenSeat = seatNumber;
    const chosenMethod = PAYMENT_METHODS.find((m) => m.id === paymentMethod) || PAYMENT_METHODS[0];
    const refPrefix = chosenAirlineId === 'rano' ? 'SL-RANO' : 'SL-MAX';
    const refDigits = String(1000 + Math.floor(Math.random() * 8999));

    paymentTimerRef.current = window.setTimeout(() => {
      paymentTimerRef.current = null;
      recordWifiPurchase({
        airlineId: chosenAirlineId,
        planId: chosenPlan.id,
        planName: chosenPlan.name,
        priceNgn: chosenPlan.priceNgn,
        paymentMethod: chosenMethod.label,
        seatNumber: chosenSeat,
        referenceCode: `${refPrefix}-${refDigits}`,
        purchasedAtLabel: 'Just now · In-Flight',
      });
      setScreen('success');
    }, 680);
  };

  const handleResetPurchase = () => {
    clearPaymentTimer();
    clearWifiPurchase(airlineId);
    setScreen('plans');
  };

  const gaugePct = Math.min(100, (speedResult.downloadMbps / 280) * 100);

  return (
    <AnimatePresence>
      {wifiDemoOpen && (
        <motion.section
          key="passenger-wifi-portal"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.16, ease: 'easeOut' } }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          aria-label={`${airline.name} In-Flight Starlink Wi-Fi Mobile App`}
          data-testid="passenger-wifi-portal"
          className="fixed top-[72px] right-4 sm:right-6 z-30 flex flex-col items-end"
        >
          {/* Minimalist Native Smartphone Frame */}
          <div className="w-[330px] sm:w-[346px] max-h-[calc(100vh-160px)] rounded-[40px] border-[5px] border-slate-700/85 bg-[#0a0f1a] shadow-[0_28px_80px_rgba(0,0,0,0.78)] flex flex-col overflow-hidden ring-1 ring-white/15">
            {/* iOS Status Bar & Dynamic Island */}
            <div className="px-6 pt-3 pb-2 flex items-center justify-between text-[11px] font-semibold text-white bg-[#0a0f1a] shrink-0">
              <span className="font-mono-tabular tracking-tight">14:28</span>
              <div className="w-[82px] h-[18px] rounded-full bg-black border border-white/10" />
              <div className="flex items-center gap-1.5">
                <Plane className="w-3 h-3 text-sky-400" />
                <Wifi
                  className={`w-3.5 h-3.5 transition-colors ${
                    purchasedSession ? 'text-emerald-400' : 'text-slate-300'
                  }`}
                />
                <BatteryFull className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            {/* Clean App Navigation Bar */}
            <div className="px-4 py-2.5 border-b border-white/8 flex items-center justify-between gap-2 shrink-0 bg-[#0d1424]">
              <div className="flex items-center gap-2.5 min-w-0">
                {screen === 'checkout' ? (
                  <button
                    type="button"
                    onClick={() => setScreen('plans')}
                    aria-label="Back to Wi-Fi plans"
                    className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <AirlineLogoMark airlineId={airlineId} size={26} />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {airline.name} Wi-Fi
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {airline.businessDefaults.illustrativeFlightCode} · {airline.businessDefaults.shortRouteCode}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearPaymentTimer();
                  setWifiDemoOpen(false);
                }}
                aria-label="Close mobile Wi-Fi app"
                className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Smoothly Animated Screen Area */}
            <div className="flex-1 overflow-y-auto slim-scroll bg-[#0b111e]">
              <AnimatePresence mode="wait">
                {/* SCREEN 1: SIMPLE PLAN SELECTOR (MINIMUM ₦10,000) */}
                {screen === 'plans' && (
                  <motion.div
                    key="screen-plans"
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={SCREEN_TRANSITION}
                    className="p-4 space-y-4"
                  >
                    {/* Minimalist Hero Card */}
                    <div
                      className="rounded-2xl p-4 text-white"
                      style={{
                        background: `linear-gradient(135deg, ${airline.colors.primary} 0%, #10192e 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <AirlineLogoMark airlineId={airlineId} variant="wordmark" size={24} />
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/30 text-white/90">
                          Starlink · Sim
                        </span>
                      </div>
                      <h3 className="text-[15px] font-bold tracking-tight">
                        Get Online Above the Clouds
                      </h3>
                      <p className="text-[11px] text-white/80 mt-0.5">
                        High-speed satellite internet · Plans from ₦10,000
                      </p>
                    </div>

                    {/* Simple Seat Picker */}
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-medium text-slate-400">Your Seat</span>
                      <div className="flex items-center gap-1.5">
                        {SEAT_OPTIONS.map((seat) => (
                          <button
                            key={seat}
                            type="button"
                            onClick={() => setSeatNumber(seat)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-mono-tabular font-semibold transition-all cursor-pointer ${
                              seatNumber === seat
                                ? 'bg-white text-slate-950 shadow-sm'
                                : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                            }`}
                          >
                            {seat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Clean Plan List (₦10,000 / ₦18,000 / ₦25,000) */}
                    <div className="space-y-2.5" role="radiogroup" aria-label="Starlink in-flight Wi-Fi plans">
                      {INFLIGHT_WIFI_PLANS.map((plan) => {
                        const isSelected = plan.id === selectedPlanId;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            data-testid={`wifi-plan-${plan.id}`}
                            onClick={() => setSelectedPlanId(plan.id)}
                            className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white/[0.08] border-sky-400/90 shadow-[0_0_0_1px_rgba(56,189,248,0.35)]'
                                : 'bg-white/[0.03] border-white/8 hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                    isSelected ? 'border-sky-400 bg-sky-400' : 'border-slate-600'
                                  }`}
                                >
                                  {isSelected && <Check className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate">{plan.name}</span>
                                    {plan.badge && (
                                      <span
                                        className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full text-white shrink-0"
                                        style={{ backgroundColor: airline.colors.primary }}
                                      >
                                        {plan.badge}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                    {plan.subtitle}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="text-sm font-extrabold font-mono-tabular text-white">
                                  ₦{plan.priceNgn.toLocaleString('en-NG')}
                                </div>
                                <div className="text-[10px] text-sky-300">{plan.devicesLabel.split(' · ')[0]}</div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Clean Primary Action Button */}
                    <button
                      type="button"
                      data-testid="wifi-continue-checkout"
                      onClick={() => setScreen('checkout')}
                      className="w-full py-3.5 rounded-2xl text-xs font-bold text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer"
                      style={{ backgroundColor: airline.colors.primary }}
                    >
                      Continue · ₦{selectedPlan.priceNgn.toLocaleString('en-NG')}
                    </button>

                    <p className="text-[10px] text-center text-slate-500">
                      Simulated in-flight checkout · No real charge
                    </p>
                  </motion.div>
                )}

                {/* SCREEN 2: CLEAN NATIVE CHECKOUT */}
                {screen === 'checkout' && (
                  <motion.div
                    key="screen-checkout"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={SCREEN_TRANSITION}
                    className="p-4 space-y-4"
                  >
                    {/* Compact Summary Card */}
                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-white">{selectedPlan.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {airline.name} · Seat {seatNumber}
                          </div>
                        </div>
                        <div className="text-lg font-extrabold font-mono-tabular text-white">
                          ₦{selectedPlan.priceNgn.toLocaleString('en-NG')}
                        </div>
                      </div>
                    </div>

                    {/* Payment Methods */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-medium text-slate-400 px-1">Pay with</div>
                      {PAYMENT_METHODS.map((pm) => {
                        const Icon = pm.icon;
                        const active = paymentMethod === pm.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`w-full p-3 rounded-2xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-white/[0.08] border-sky-400 text-white'
                                : 'bg-white/[0.03] border-white/8 text-slate-300 hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4 text-sky-300" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-white">{pm.label}</div>
                              <div className="text-[10px] text-slate-400 truncate">{pm.detail}</div>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                active ? 'border-sky-400 bg-sky-400' : 'border-slate-600'
                              }`}
                            >
                              {active && <Check className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="wifi-pay-now"
                      onClick={handleConfirmPurchase}
                      className="w-full py-3.5 rounded-2xl text-xs font-bold text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer"
                      style={{ backgroundColor: airline.colors.primary }}
                    >
                      Pay ₦{selectedPlan.priceNgn.toLocaleString('en-NG')} Now
                    </button>

                    <p className="text-[10px] text-center text-slate-500">
                      Demo simulation — tap Pay to unlock live phone Wi-Fi access
                    </p>
                  </motion.div>
                )}

                {/* SCREEN 3: AUTHORIZING */}
                {screen === 'processing' && (
                  <motion.div
                    key="screen-processing"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={SCREEN_TRANSITION}
                    className="py-20 px-6 text-center space-y-4"
                  >
                    <div className="mx-auto w-14 h-14 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
                      <Loader2 className="w-7 h-7 text-sky-400 animate-spin" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        Authorizing ₦{selectedPlan.priceNgn.toLocaleString('en-NG')}...
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Activating Starlink Wi-Fi for Seat {seatNumber}
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* SCREEN 4: PAYMENT SUCCESSFUL & DIGITAL RECEIPT */}
                {screen === 'success' && purchasedSession && (
                  <motion.div
                    key="screen-success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={SCREEN_TRANSITION}
                    data-testid="wifi-purchase-success"
                    className="p-5 text-center space-y-4"
                  >
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.05 }}
                      className="mx-auto w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-9 h-9 text-emerald-400" />
                    </motion.div>

                    <div>
                      <div className="text-base font-extrabold text-white">Payment Successful!</div>
                      <p className="text-xs text-emerald-300 mt-0.5">
                        Your phone is now connected to Starlink Wi-Fi
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 text-left space-y-2 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Paid (Sim)</span>
                        <span className="font-mono-tabular font-bold text-white">
                          ₦{purchasedSession.priceNgn.toLocaleString('en-NG')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Airline</span>
                        <span className="font-semibold text-white">{airline.name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Plan</span>
                        <span className="text-sky-300 font-medium">{purchasedSession.planName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Seat</span>
                        <span className="text-slate-200">
                          {purchasedSession.seatNumber} · {purchasedSession.paymentMethod}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <span className="text-slate-400">Receipt</span>
                        <span className="font-mono-tabular text-slate-300">{purchasedSession.referenceCode}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid="wifi-open-phone-access"
                      onClick={() => setScreen('connected')}
                      className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-all active:scale-[0.985] cursor-pointer"
                    >
                      Open Internet Access →
                    </button>
                  </motion.div>
                )}

                {/* SCREEN 5: LIVE CONNECTED PHONE ACCESS */}
                {screen === 'connected' && purchasedSession && (
                  <motion.div
                    key="screen-connected"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={SCREEN_TRANSITION}
                    data-testid="wifi-phone-connected"
                    className="p-4 space-y-3.5"
                  >
                    {/* Sleek Connected Status Banner */}
                    <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-400/30 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                          <Wifi className="w-3.5 h-3.5" />
                          <span>Connected · {airline.wifiSsid}</span>
                        </div>
                        <div className="text-[10px] text-slate-300 mt-0.5 truncate">
                          ₦{purchasedSession.priceNgn.toLocaleString('en-NG')} Paid · Seat {purchasedSession.seatNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetPurchase}
                        className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                        title="Change plan or test checkout again"
                      >
                        <Receipt className="w-3 h-3" />
                        <span>Plans</span>
                      </button>
                    </div>

                    {/* Clean Segmented Tab Bar */}
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/8">
                      {[
                        { id: 'home', label: 'Speed', icon: Gauge },
                        { id: 'browser', label: 'Web', icon: Globe },
                        { id: 'stream', label: 'Video', icon: Play },
                        { id: 'call', label: 'Call', icon: Video },
                      ].map((t) => {
                        const Icon = t.icon;
                        const active = connectedTab === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setConnectedTab(t.id as ConnectedTab)}
                            className={`py-2 rounded-xl text-[10px] font-semibold flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                              active ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{t.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence mode="wait">
                      {/* Tab 1: Speed Test */}
                      {connectedTab === 'home' && (
                        <motion.div
                          key="tab-home"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="space-y-3"
                        >
                          <div className="p-4 rounded-2xl bg-black/35 border border-white/10 text-center space-y-3">
                            <div className="text-[10px] font-semibold text-amber-300/90">
                              LIVE ACCESS · SIMULATED SPEED
                            </div>
                            <div className="relative mx-auto w-40 h-20 overflow-hidden">
                              <svg viewBox="0 0 200 110" className="w-full h-full">
                                <path
                                  d="M 20 100 A 80 80 0 0 1 180 100"
                                  fill="none"
                                  stroke="rgba(255,255,255,0.10)"
                                  strokeWidth="12"
                                  strokeLinecap="round"
                                />
                                <path
                                  d="M 20 100 A 80 80 0 0 1 180 100"
                                  fill="none"
                                  stroke="#34D399"
                                  strokeWidth="12"
                                  strokeLinecap="round"
                                  strokeDasharray="251.2"
                                  strokeDashoffset={251.2 * (1 - gaugePct / 100)}
                                  className="transition-all duration-300 ease-out"
                                />
                              </svg>
                              <div className="absolute inset-x-0 bottom-0 text-center">
                                <div
                                  data-testid="speedtest-download-value"
                                  className="text-2xl font-extrabold font-mono-tabular text-white leading-none"
                                >
                                  {speedResult.downloadMbps.toFixed(1)}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-1">Mbps Download</div>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 font-mono-tabular">
                              <div className="p-2 rounded-xl bg-white/[0.04]">
                                <div className="text-[9px] text-slate-400 font-sans">Upload</div>
                                <div className="text-[11px] font-bold text-white">{speedResult.uploadMbps} Mbps</div>
                              </div>
                              <div className="p-2 rounded-xl bg-white/[0.04]">
                                <div className="text-[9px] text-slate-400 font-sans">Ping</div>
                                <div className="text-[11px] font-bold text-emerald-300">{speedResult.pingMs} ms</div>
                              </div>
                              <div className="p-2 rounded-xl bg-white/[0.04]">
                                <div className="text-[9px] text-slate-400 font-sans">Ref</div>
                                <div className="text-[10px] font-semibold text-sky-300 truncate">
                                  {purchasedSession.referenceCode.slice(-4)}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setTesting(true)}
                              disabled={testing}
                              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                            >
                              {testing ? 'Testing Starlink Link...' : 'Run Speed Test'}
                            </button>
                          </div>

                          {/* Cabin Load Pills */}
                          <div className="grid grid-cols-4 gap-1.5">
                            {CONDITION_IDS.map((cid) => (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => setNetworkCondition(cid)}
                                className={`py-1.5 rounded-xl text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                                  networkCondition === cid
                                    ? 'bg-white/20 text-white font-semibold'
                                    : 'bg-white/[0.04] text-slate-400 hover:text-white'
                                }`}
                              >
                                {cid}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {/* Tab 2: Mobile Browser */}
                      {connectedTab === 'browser' && (
                        <motion.div
                          key="tab-browser"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="rounded-2xl bg-black/35 border border-white/10 overflow-hidden"
                        >
                          <div className="px-3.5 py-2 bg-white/[0.05] border-b border-white/8 flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                            <span>https://{airline.id}air.com/inflight</span>
                            <span className="text-emerald-400">Online · 0.2s</span>
                          </div>
                          <div className="p-4 space-y-2.5 text-xs">
                            <AirlineLogoMark airlineId={airlineId} variant="wordmark" size={22} />
                            <div className="font-bold text-white">Welcome Online Aboard {airline.name}</div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              Full internet access is active. Send WhatsApp messages, complete bank transfers, or track your arrival live at 35,000 ft.
                            </p>
                            <div className="grid grid-cols-2 gap-2 text-[10px]">
                              <div className="p-2.5 rounded-xl bg-white/[0.05]">
                                <div className="text-slate-400">Destination</div>
                                <div className="text-white font-semibold mt-0.5">Lagos · 29°C Clear</div>
                              </div>
                              <div className="p-2.5 rounded-xl bg-white/[0.05]">
                                <div className="text-slate-400">Pass Status</div>
                                <div className="text-emerald-400 font-semibold mt-0.5">Full Flight Active</div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* Tab 3: HD Video Streaming */}
                      {connectedTab === 'stream' && (
                        <motion.div
                          key="tab-stream"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="rounded-2xl bg-black/45 border border-white/10 overflow-hidden"
                        >
                          <div className="relative h-40 flex flex-col items-center justify-center p-4 text-center">
                            <img
                              src={airline.aircraft.referenceImages.exterior}
                              alt={`${airline.name} video preview`}
                              className="absolute inset-0 w-full h-full object-cover opacity-40"
                            />
                            <div className="relative z-10 space-y-2">
                              <div className="text-xs font-bold text-white">
                                {streamPlaying ? '4K / 1080p Live Stream Playing' : 'Playback Paused'}
                              </div>
                              <div className="text-[10px] font-mono-tabular text-emerald-300">
                                Zero Buffering · {speedResult.downloadMbps.toFixed(0)} Mbps
                              </div>
                              <button
                                type="button"
                                onClick={() => setStreamPlaying(!streamPlaying)}
                                className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                              >
                                {streamPlaying ? 'Pause Video' : 'Play Video'}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* Tab 4: Video Call */}
                      {connectedTab === 'call' && (
                        <motion.div
                          key="tab-call"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-3"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-white">Executive Call · Live</span>
                            <span className="font-mono-tabular text-emerald-400">{speedResult.pingMs} ms</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="h-24 rounded-xl bg-slate-800/80 border border-white/10 flex flex-col items-center justify-center text-[10px]">
                              <span className="font-bold text-white">Seat {purchasedSession.seatNumber}</span>
                              <span className="text-sky-300 mt-0.5">HD Camera On</span>
                            </div>
                            <div className="h-24 rounded-xl bg-slate-800/80 border border-white/10 flex flex-col items-center justify-center text-[10px]">
                              <span className="font-bold text-white">Lagos Office</span>
                              <span className="text-emerald-300 mt-0.5">Clear Audio</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* iOS Home Indicator */}
            <div className="py-2.5 bg-[#0a0f1a] flex justify-center shrink-0">
              <div className="w-28 h-1 rounded-full bg-white/25" />
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
