import { create } from 'zustand';
import type { AirlineId } from '../config/airlines';
import {
  PRESENTATION_CHAPTERS,
  type AntennaPlacementMode,
  type CameraPresetId,
  type NetworkConditionId,
  type PassengerScenarioId,
  type SimulationMode,
  type WindowStationId,
} from '../config/simulation/chapters';
import {
  DEFAULT_ANTENNA_PLACEMENT,
  DEFAULT_WINDOW_STATION,
  resolveAirlineFromLocation,
  type FlightTelemetrySnapshot,
  type HandoffSelectionResult,
  type WifiPlanOption,
} from '../utils/simulationLogic';

export interface PurchasedWifiSession {
  airlineId: AirlineId;
  planId: WifiPlanOption['id'];
  planName: string;
  priceNgn: number;
  paymentMethod: string;
  seatNumber: string;
  referenceCode: string;
  purchasedAtLabel: string;
}

export interface SimulationState {
  airlineId: AirlineId;
  mode: SimulationMode;
  cameraPreset: CameraPresetId;
  cameraTransitionNonce: number;

  isPlaying: boolean;
  simResetNonce: number;

  // Visibility layers & Antenna Mount Configuration
  antennaPlacement: AntennaPlacementMode;
  windowStation: WindowStationId;
  showSatellites: boolean;
  showBeams: boolean;
  showAntenna: boolean;
  showNetworkXray: boolean;
  showPassengers: boolean;
  highlightAntennaRoof: boolean;

  // Installation exploded view
  explodeRatio: number;
  selectedInstallComponentId: string;

  // Network architecture
  selectedNetworkNodeId: 'antenna' | 'gateway' | 'access_points' | 'devices';

  // Cabin, Passenger Wi-Fi Purchase App & Business Model
  selectedPassengerScenario: PassengerScenarioId;
  wifiDemoOpen: boolean;
  businessModelOpen: boolean;
  networkCondition: NetworkConditionId;
  purchasedSessions: Record<AirlineId, PurchasedWifiSession | null>;

  // Presentation mode
  guidedMode: boolean;
  currentChapterIndex: number;

  // UI chrome
  controlsCollapsed: boolean;
  inspectorOpen: boolean;
  handoffOffset: number;

  // Live simulated telemetry synced at <= 2Hz from 3D engine
  telemetry: FlightTelemetrySnapshot;
  handoffInfo: HandoffSelectionResult;

  // Actions
  setAirline: (id: AirlineId) => void;
  setAntennaPlacement: (placement: AntennaPlacementMode) => void;
  setWindowStation: (station: WindowStationId) => void;
  toggleAntennaPlacement: () => void;
  setMode: (mode: SimulationMode) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  togglePlay: () => void;
  restartSimulation: () => void;

  toggleSatellites: () => void;
  toggleBeams: () => void;
  toggleAntenna: () => void;
  toggleNetworkXray: () => void;
  togglePassengers: () => void;
  toggleHighlightAntennaRoof: () => void;

  setExplodeRatio: (ratio: number) => void;
  setSelectedInstallComponent: (id: string) => void;
  setSelectedNetworkNode: (id: 'antenna' | 'gateway' | 'access_points' | 'devices') => void;
  setPassengerScenario: (scenario: PassengerScenarioId) => void;
  setWifiDemoOpen: (open: boolean) => void;
  setBusinessModelOpen: (open: boolean) => void;
  setNetworkCondition: (condition: NetworkConditionId) => void;
  recordWifiPurchase: (session: PurchasedWifiSession) => void;
  clearWifiPurchase: (airlineId: AirlineId) => void;

  setGuidedMode: (enabled: boolean) => void;
  goToChapter: (index: number) => void;
  nextChapter: () => void;
  prevChapter: () => void;

  toggleControlsCollapsed: () => void;
  setInspectorOpen: (open: boolean) => void;
  triggerManualHandoff: () => void;
  updateLiveTelemetry: (telemetry: FlightTelemetrySnapshot, handoff: HandoffSelectionResult) => void;
}

const initialChapter = PRESENTATION_CHAPTERS[0];
const initialAirlineId: AirlineId =
  typeof window !== 'undefined'
    ? resolveAirlineFromLocation(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      )
    : 'max';

export const useSimulationStore = create<SimulationState>((set, get) => ({
  airlineId: initialAirlineId,
  mode: initialChapter.mode,
  cameraPreset: initialChapter.camera,
  cameraTransitionNonce: 1,

  isPlaying: true,
  simResetNonce: 0,

  antennaPlacement: DEFAULT_ANTENNA_PLACEMENT,
  windowStation: DEFAULT_WINDOW_STATION,
  showSatellites: initialChapter.showSatellites,
  showBeams: initialChapter.showBeams,
  showAntenna: initialChapter.showAntenna,
  showNetworkXray: initialChapter.showNetworkXray,
  showPassengers: initialChapter.showPassengers,
  highlightAntennaRoof: false,

  explodeRatio: 0,
  selectedInstallComponentId: 'cabin_windows',
  selectedNetworkNodeId: 'antenna',

  selectedPassengerScenario: 'streaming',
  wifiDemoOpen: false,
  businessModelOpen: false,
  networkCondition: 'excellent',
  purchasedSessions: {
    rano: null,
    max: null,
  },

  guidedMode: true,
  currentChapterIndex: 0,

  controlsCollapsed: false,
  inspectorOpen: false, // Start clean & uncluttered so the 3D aircraft hero shines immediately
  handoffOffset: 0,

  telemetry: {
    altitudeFt: initialAirlineId === 'max' ? 36000 : 33000,
    groundSpeedKts: initialAirlineId === 'max' ? 465 : 445,
    headingDeg: 224,
    progressPct: 38.4,
    connectedDevices: initialAirlineId === 'max' ? 42 : 19,
    activeSatelliteId: 'STARLINK-3108',
    signalQualityPct: 97,
    simulatedLatencyMs: 32,
    simulatedThroughputMbps: 228,
    connectionStatus: 'CONNECTED',
    isSimulated: true,
  },
  handoffInfo: {
    activeSatelliteId: 'STARLINK-3108',
    nextSatelliteId: 'STARLINK-3114',
    elevationDeg: 74,
    slantRangeKm: 572,
    signalQualityPct: 97,
    simulatedLatencyMs: 32,
    simulatedThroughputMbps: 228,
    isHandingOff: false,
  },

  setAirline: (airlineId) => set({ airlineId }),

  setAntennaPlacement: (antennaPlacement) =>
    set((s) => ({
      antennaPlacement,
      selectedInstallComponentId:
        antennaPlacement === 'window-array' ? `${s.windowStation}_windows` : 'antenna_array',
      cameraTransitionNonce: s.mode === 'installation' ? s.cameraTransitionNonce + 1 : s.cameraTransitionNonce,
    })),

  setWindowStation: (windowStation) =>
    set((s) => ({
      windowStation,
      antennaPlacement: 'window-array',
      selectedInstallComponentId: `${windowStation}_windows`,
      cameraTransitionNonce: s.mode === 'installation' ? s.cameraTransitionNonce + 1 : s.cameraTransitionNonce,
    })),

  toggleAntennaPlacement: () => {
    const next: AntennaPlacementMode =
      get().antennaPlacement === 'window-array' ? 'roof-radome' : 'window-array';
    get().setAntennaPlacement(next);
  },

  setMode: (mode) => {
    const modeChapterIdx = PRESENTATION_CHAPTERS.findIndex((c) => c.mode === mode);
    const patch: Partial<SimulationState> = {
      mode,
      businessModelOpen: false,
      cameraTransitionNonce: get().cameraTransitionNonce + 1,
      ...(modeChapterIdx >= 0 ? { currentChapterIndex: modeChapterIdx } : {}),
    };
    if (mode === 'flight') {
      patch.cameraPreset = 'overview';
      patch.showSatellites = true;
      patch.showBeams = true;
      patch.showAntenna = true;
      patch.showNetworkXray = false;
      patch.showPassengers = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = false;
    } else if (mode === 'satellite') {
      patch.cameraPreset = 'top';
      patch.showSatellites = true;
      patch.showBeams = true;
      patch.showAntenna = true;
      patch.showNetworkXray = false;
      patch.showPassengers = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = false;
    } else if (mode === 'installation') {
      patch.cameraPreset = 'closeup';
      patch.showSatellites = true;
      patch.showBeams = true;
      patch.showAntenna = true;
      patch.showNetworkXray = false;
      patch.showPassengers = false;
      patch.explodeRatio = 0.78;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = true;
      patch.inspectorOpen = true;
    } else if (mode === 'network') {
      patch.cameraPreset = 'side';
      patch.showSatellites = true;
      patch.showBeams = true;
      patch.showAntenna = true;
      patch.showNetworkXray = true;
      patch.showPassengers = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = false;
      patch.inspectorOpen = true;
    } else if (mode === 'cabin') {
      patch.cameraPreset = 'cabin';
      patch.showSatellites = false;
      patch.showBeams = false;
      patch.showPassengers = true;
      patch.showNetworkXray = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = false;
    } else if (mode === 'performance') {
      patch.cameraPreset = 'passenger';
      patch.showSatellites = false;
      patch.showBeams = false;
      patch.showPassengers = true;
      patch.showNetworkXray = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = true;
      patch.highlightAntennaRoof = false;
    } else if (mode === 'opportunity') {
      patch.cameraPreset = 'overview';
      patch.showSatellites = true;
      patch.showBeams = true;
      patch.showAntenna = true;
      patch.showNetworkXray = false;
      patch.showPassengers = false;
      patch.explodeRatio = 0;
      patch.wifiDemoOpen = false;
      patch.highlightAntennaRoof = false;
      patch.inspectorOpen = true;
    }
    set(patch);
  },

  setCameraPreset: (cameraPreset) =>
    set((state) => {
      const enteringCabin = cameraPreset === 'cabin' || cameraPreset === 'passenger';
      return {
        cameraPreset,
        cameraTransitionNonce: state.cameraTransitionNonce + 1,
        showPassengers: enteringCabin ? true : state.showPassengers,
        mode: enteringCabin
          ? state.mode === 'performance'
            ? 'performance'
            : 'cabin'
          : state.mode === 'cabin' || state.mode === 'performance'
            ? 'flight'
            : state.mode,
      };
    }),

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),

  restartSimulation: () =>
    set((s) => ({
      isPlaying: true,
      simResetNonce: s.simResetNonce + 1,
      handoffOffset: 0,
      currentChapterIndex: 0,
      mode: 'flight',
      cameraPreset: 'overview',
      cameraTransitionNonce: s.cameraTransitionNonce + 1,
      showSatellites: true,
      showBeams: true,
      showAntenna: true,
      showNetworkXray: false,
      showPassengers: false,
      highlightAntennaRoof: false,
      explodeRatio: 0,
      wifiDemoOpen: false,
      businessModelOpen: false,
    })),

  toggleSatellites: () => set((s) => ({ showSatellites: !s.showSatellites })),
  toggleBeams: () => set((s) => ({ showBeams: !s.showBeams })),
  toggleAntenna: () => set((s) => ({ showAntenna: !s.showAntenna })),
  toggleNetworkXray: () =>
    set((s) => ({
      showNetworkXray: !s.showNetworkXray,
      mode: !s.showNetworkXray ? 'network' : 'flight',
      cameraPreset: !s.showNetworkXray ? 'side' : 'overview',
      cameraTransitionNonce: s.cameraTransitionNonce + 1,
      inspectorOpen: !s.showNetworkXray,
      businessModelOpen: false,
    })),
  togglePassengers: () =>
    set((s) => ({
      showPassengers: !s.showPassengers,
      cameraPreset: !s.showPassengers ? 'cabin' : 'overview',
      mode: !s.showPassengers ? 'cabin' : 'flight',
      cameraTransitionNonce: s.cameraTransitionNonce + 1,
      businessModelOpen: false,
    })),
  toggleHighlightAntennaRoof: () => set((s) => ({ highlightAntennaRoof: !s.highlightAntennaRoof })),

  setExplodeRatio: (explodeRatio) => set({ explodeRatio: Math.min(1, Math.max(0, explodeRatio)) }),
  setSelectedInstallComponent: (selectedInstallComponentId) =>
    set({ selectedInstallComponentId, inspectorOpen: true }),
  setSelectedNetworkNode: (selectedNetworkNodeId) =>
    set({ selectedNetworkNodeId, inspectorOpen: true }),
  setPassengerScenario: (selectedPassengerScenario) => set({ selectedPassengerScenario }),
  setWifiDemoOpen: (wifiDemoOpen) =>
    set((s) => ({
      wifiDemoOpen,
      businessModelOpen: wifiDemoOpen ? false : s.businessModelOpen,
    })),
  setBusinessModelOpen: (businessModelOpen) =>
    set((s) => ({
      businessModelOpen,
      wifiDemoOpen: businessModelOpen ? false : s.wifiDemoOpen,
    })),
  setNetworkCondition: (networkCondition) => set({ networkCondition }),

  recordWifiPurchase: (session) =>
    set((s) => ({
      purchasedSessions: {
        ...s.purchasedSessions,
        [session.airlineId]: session,
      },
    })),

  clearWifiPurchase: (airlineId) =>
    set((s) => ({
      purchasedSessions: {
        ...s.purchasedSessions,
        [airlineId]: null,
      },
    })),

  setGuidedMode: (guidedMode) => set({ guidedMode, inspectorOpen: true }),

  goToChapter: (index) => {
    const clamped = Math.max(0, Math.min(PRESENTATION_CHAPTERS.length - 1, index));
    const chapter = PRESENTATION_CHAPTERS[clamped];
    set((s) => ({
      currentChapterIndex: clamped,
      guidedMode: true,
      inspectorOpen: true,
      businessModelOpen: false,
      mode: chapter.mode,
      cameraPreset: chapter.camera,
      cameraTransitionNonce: s.cameraTransitionNonce + 1,
      showSatellites: chapter.showSatellites,
      showBeams: chapter.showBeams,
      showAntenna: chapter.showAntenna,
      showNetworkXray: chapter.showNetworkXray,
      showPassengers: chapter.showPassengers,
      highlightAntennaRoof: chapter.mode === 'installation',
      explodeRatio: chapter.explodeRatio,
      wifiDemoOpen: chapter.openWifiDemo,
    }));
  },

  nextChapter: () => {
    const current = get().currentChapterIndex;
    get().goToChapter((current + 1) % PRESENTATION_CHAPTERS.length);
  },

  prevChapter: () => {
    const current = get().currentChapterIndex;
    get().goToChapter((current - 1 + PRESENTATION_CHAPTERS.length) % PRESENTATION_CHAPTERS.length);
  },

  toggleControlsCollapsed: () => set((s) => ({ controlsCollapsed: !s.controlsCollapsed })),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  triggerManualHandoff: () => set((s) => ({ handoffOffset: s.handoffOffset + 1 })),
  updateLiveTelemetry: (telemetry, handoffInfo) => set({ telemetry, handoffInfo }),
}));
