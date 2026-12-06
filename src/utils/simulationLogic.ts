import type { CameraPresetId, NetworkConditionId } from '../config/simulation/chapters';

export interface SatelliteOrbitSeed {
  id: string;
  planeIndex: number;
  phaseOffset: number;
  inclinationRad: number;
  orbitRadius: number;
  angularSpeed: number;
  zOffset: number;
  azimuthRad: number;
}

export interface SatellitePoint3D {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  elevationDeg: number;
  slantRangeKm: number;
  horizonVisibility: number; // 0 near horizon, 1 overhead
}

export interface HandoffSelectionResult {
  activeSatelliteId: string;
  nextSatelliteId: string;
  elevationDeg: number;
  slantRangeKm: number;
  signalQualityPct: number;
  simulatedLatencyMs: number;
  simulatedThroughputMbps: number;
  isHandingOff: boolean;
}

export interface SpeedTestProfile {
  id: NetworkConditionId;
  label: string;
  description: string;
  downloadRangeMbps: [number, number];
  uploadRangeMbps: [number, number];
  pingRangeMs: [number, number];
  qualityLabel: string;
  connectedDevicesEstimate: number;
}

export interface SimulatedSpeedResult {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  qualityLabel: string;
  isSimulated: true;
}

export interface FlightTelemetrySnapshot {
  altitudeFt: number;
  groundSpeedKts: number;
  headingDeg: number;
  progressPct: number;
  connectedDevices: number;
  activeSatelliteId: string;
  signalQualityPct: number;
  simulatedLatencyMs: number;
  simulatedThroughputMbps: number;
  connectionStatus: 'CONNECTED' | 'HANDOFF';
  isSimulated: true;
}

export interface CameraTargetSpec {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

export interface WifiPlanOption {
  id: 'full_flight' | 'priority' | 'executive';
  name: string;
  subtitle: string;
  priceNgn: number;
  speedLabel: string;
  devicesLabel: string;
  badge?: string;
  features: string[];
}

export interface BusinessModelInputs {
  seatCount: number;
  fleetAircraftCount: number;
  flightsPerDayPerAircraft: number;
  operatingDaysPerMonth?: number;
  avgLoadFactorPct: number;
  wifiTakeRatePct: number;
  avgPlanPriceNgn: number;
  monthlySponsorshipPerAircraftNgn: number;
  charterPremiumMonthlyPerAircraftNgn: number;
}

export interface BusinessModelProjection {
  passengersPerFlight: number;
  paidUsersPerFlight: number;
  operatingDaysPerMonth: number;
  dailyFleetFlights: number;
  monthlyFlightsPerAircraft: number;
  monthlyFleetFlights: number;
  revenuePerFlightNgn: number;
  monthlyPassengerWifiPerAircraftNgn: number;
  monthlySponsorshipPerAircraftNgn: number;
  monthlyCharterBundlePerAircraftNgn: number;
  monthlyTotalPerAircraftNgn: number;
  monthlyFleetTotalNgn: number;
  annualFleetTotalNgn: number;
  annualFleetUsdApprox: number;
  isIllustrative: true;
}

const RANO_ROUTE_TOKENS = new Set(['rano-air', 'rano', 'aa-rano', 'aa-rano-air', 'aarano']);

/**
 * Resolves the active airline from the URL pathname so each carrier can be
 * presented privately via its dedicated endpoint (/max-air or /rano-air).
 * Defaults to Max Air ('max') on root '/'.
 */
export function resolveAirlineFromPathname(pathname: string): 'rano' | 'max' {
  const normalized = pathname.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!normalized) return 'max';
  const firstSegment = normalized.split('/')[0];
  if (RANO_ROUTE_TOKENS.has(firstSegment)) {
    return 'rano';
  }
  return 'max';
}

/**
 * Resolves the active airline from pathname, query string (?airline=rano-air),
 * or hash route (#/rano-air) so deep links work across every hosting setup.
 */
export function resolveAirlineFromLocation(
  pathname: string,
  search = '',
  hash = '',
): 'rano' | 'max' {
  if (resolveAirlineFromPathname(pathname) === 'rano') {
    return 'rano';
  }
  if (search) {
    const params = new URLSearchParams(search);
    const paramVal = (params.get('airline') || params.get('carrier') || '').trim().toLowerCase();
    if (RANO_ROUTE_TOKENS.has(paramVal)) {
      return 'rano';
    }
    if (params.has('rano') || params.has('rano-air')) {
      return 'rano';
    }
  }
  if (hash) {
    const cleanHash = hash.replace(/^#/, '');
    if (resolveAirlineFromPathname(cleanHash) === 'rano') {
      return 'rano';
    }
  }
  return 'max';
}

export const INFLIGHT_WIFI_PLANS: WifiPlanOption[] = [
  {
    id: 'full_flight',
    name: 'Standard Pass',
    subtitle: 'Browsing, WhatsApp & HD streaming',
    priceNgn: 10000,
    speedLabel: 'Up to 180 Mbps (Sim)',
    devicesLabel: '1 Device · Full Flight',
    badge: 'Popular',
    features: ['Unlimited in-flight browsing & social', 'Smooth 1080p streaming & WhatsApp', 'Instant activation at your seat'],
  },
  {
    id: 'priority',
    name: 'Priority Stream',
    subtitle: 'Zoom, Teams & 4K video · 2 devices',
    priceNgn: 18000,
    speedLabel: 'Up to 240 Mbps (Sim)',
    devicesLabel: '2 Devices · Full Flight',
    features: ['Phone + Laptop connected together', 'HD video calls & cloud work VPN', 'Priority cabin QoS lane'],
  },
  {
    id: 'executive',
    name: 'Executive VIP',
    subtitle: 'Fastest priority lane · up to 3 devices',
    priceNgn: 25000,
    speedLabel: 'Up to 280 Mbps (Sim)',
    devicesLabel: '3 Devices · Full Flight',
    badge: 'VIP',
    features: ['Laptop + Phone + Tablet simultaneously', 'Top-priority Starlink cabin bandwidth', 'Expense-ready digital receipt'],
  },
];

export const NETWORK_CONDITION_PROFILES: Record<NetworkConditionId, SpeedTestProfile> = {
  excellent: {
    id: 'excellent',
    label: 'Excellent Connectivity',
    description: 'Clear overhead LEO satellite lock with light cabin load',
    downloadRangeMbps: [185, 255],
    uploadRangeMbps: [28, 42],
    pingRangeMs: [28, 38],
    qualityLabel: 'Excellent (Simulated)',
    connectedDevicesEstimate: 18,
  },
  good: {
    id: 'good',
    label: 'Good Connectivity',
    description: 'Normal commercial cruise with active streaming & browsing',
    downloadRangeMbps: [120, 175],
    uploadRangeMbps: [18, 30],
    pingRangeMs: [35, 48],
    qualityLabel: 'Good (Simulated)',
    connectedDevicesEstimate: 42,
  },
  moderate: {
    id: 'moderate',
    label: 'Moderate Connectivity',
    description: 'Lower-elevation satellite pass or active orbital handoff',
    downloadRangeMbps: [65, 110],
    uploadRangeMbps: [11, 20],
    pingRangeMs: [48, 66],
    qualityLabel: 'Moderate (Simulated)',
    connectedDevicesEstimate: 68,
  },
  congested: {
    id: 'congested',
    label: 'Congested Cabin',
    description: 'Peak simultaneous cabin usage with heavy video traffic',
    downloadRangeMbps: [32, 62],
    uploadRangeMbps: [6, 13],
    pingRangeMs: [62, 88],
    qualityLabel: 'High Cabin Load (Simulated)',
    connectedDevicesEstimate: 112,
  },
};

export const DEFAULT_ANTENNA_PLACEMENT = 'window-array' as const;
export const DEFAULT_WINDOW_STATION = 'cabin' as const;

export const ANTENNA_PLACEMENT_SPECS = {
  'window-array': {
    id: 'window-array' as const,
    shortLabel: 'Windows 2×',
    title: '2× Opposite Side-Window Starlinks (Default)',
    summary:
      'Two opposite-facing flat Starlink phased-array terminals mounted on Port & Starboard windows (selectable between Cabin Side, Pilot, or Aft Toilet windows)—requiring zero roof cutouts.',
    stationCount: 2,
    stations: ['Port Side Window (-Z)', 'Starboard Side Window (+Z)'],
  },
  'roof-radome': {
    id: 'roof-radome' as const,
    shortLabel: 'Roof Top',
    title: 'Dorsal Roof Aero Radome (Alternate)',
    summary:
      'Single aviation-grade flat phased-array aero terminal mounted beneath a sleek aerodynamic radome on the upper fuselage crown.',
    stationCount: 1,
    stations: ['Upper Fuselage Crown'],
  },
};

export const CAMERA_PRESETS: Record<CameraPresetId, CameraTargetSpec> = {
  overview: {
    position: [16.5, 5.8, 19.5],
    lookAt: [-2.0, 1.5, 0],
    fov: 42,
  },
  exterior: {
    position: [-14.5, 3.8, 14.5],
    lookAt: [-1.0, 0.8, 0],
    fov: 42,
  },
  top: {
    position: [12.0, 12.5, 36.5],
    lookAt: [-1.0, 10.5, -2.0],
    fov: 50,
  },
  side: {
    position: [-1.5, 2.2, 18.2],
    lookAt: [-1.5, 0.8, 0],
    fov: 38,
  },
  closeup: {
    position: [5.4, 3.5, 11.4],
    lookAt: [-0.8, 0.65, 0],
    fov: 38,
  },
  cabin: {
    position: [0.0, 1.46, -3.88],
    lookAt: [0.0, 0.98, 2.8],
    fov: 54,
  },
  passenger: {
    position: [0.22, 1.32, -2.45],
    lookAt: [-0.88, 0.94, 0.4],
    fov: 48,
  },
};

// Curved LEO Orbital Shell Parameters (Earth-centric great-circle arcs overhead)
const LEO_EARTH_CENTER_Y = -56;
const LEO_PLANE_CONFIGS = [
  { orbitRadius: 78, azimuthRad: -0.22, zOffset: -10, angularSpeed: 0.042 },
  { orbitRadius: 80, azimuthRad: 0.16, zOffset: -2, angularSpeed: 0.038 },
  { orbitRadius: 82, azimuthRad: -0.45, zOffset: 8, angularSpeed: 0.045 },
  { orbitRadius: 79, azimuthRad: 0.42, zOffset: -16, angularSpeed: 0.040 },
];

function evalOrbitalArcPoint(
  planeIndex: number,
  uNorm: number, // [0, 1) along visible horizon-to-horizon orbital sweep
): { x: number; y: number; z: number; visibility: number } {
  const cfg = LEO_PLANE_CONFIGS[planeIndex % LEO_PLANE_CONFIGS.length];
  // Sweep smoothly from -56 deg to +56 deg across the overhead stratosphere sky dome
  const halfArc = 0.98; // ~56 degrees each side of zenith
  const theta = (uNorm * 2 - 1) * halfArc;

  const localX = Math.sin(theta) * cfg.orbitRadius;
  const y = LEO_EARTH_CENTER_Y + Math.cos(theta) * cfg.orbitRadius;
  const cosAz = Math.cos(cfg.azimuthRad);
  const sinAz = Math.sin(cfg.azimuthRad);

  const x = localX * cosAz;
  const z = cfg.zOffset + localX * sinAz;
  // Fade near horizon endpoints so satellites emerge and disappear realistically
  const visibility = Math.sin(Math.min(1, Math.max(0, uNorm)) * Math.PI);

  return { x, y, z, visibility };
}

export function computeOrbitalTrackPoints(
  planeIndex: number,
  segments = 64,
): Array<{ x: number; y: number; z: number; visibility: number }> {
  const pts: Array<{ x: number; y: number; z: number; visibility: number }> = [];
  for (let i = 0; i <= segments; i++) {
    pts.push(evalOrbitalArcPoint(planeIndex, i / segments));
  }
  return pts;
}

export function createConstellationSeeds(): SatelliteOrbitSeed[] {
  const seeds: SatelliteOrbitSeed[] = [];
  const planes = LEO_PLANE_CONFIGS.length;
  const satsPerPlane = 6;
  let counter = 3101;
  for (let p = 0; p < planes; p++) {
    const cfg = LEO_PLANE_CONFIGS[p];
    for (let s = 0; s < satsPerPlane; s++) {
      seeds.push({
        id: `STARLINK-${counter++}`,
        planeIndex: p,
        phaseOffset: (s / satsPerPlane + p * 0.13) % 1,
        inclinationRad: cfg.azimuthRad,
        orbitRadius: cfg.orbitRadius,
        angularSpeed: cfg.angularSpeed,
        zOffset: cfg.zOffset,
        azimuthRad: cfg.azimuthRad,
      });
    }
  }
  return seeds;
}

export function computeSatellitePositions(
  seeds: SatelliteOrbitSeed[],
  simTimeSec: number,
): SatellitePoint3D[] {
  return seeds.map((seed) => {
    const u = ((seed.phaseOffset + simTimeSec * seed.angularSpeed * 0.36) % 1 + 1) % 1;
    const pNow = evalOrbitalArcPoint(seed.planeIndex, u);
    const pNext = evalOrbitalArcPoint(seed.planeIndex, Math.min(0.999, u + 0.008));

    const vx = pNext.x - pNow.x;
    const vy = pNext.y - pNow.y;
    const vz = pNext.z - pNow.z;

    const horizDist = Math.hypot(pNow.x, pNow.z);
    const dy = Math.max(0.5, pNow.y - 1.5);
    const elevationDeg = Math.round((Math.atan2(dy, Math.max(0.001, horizDist)) * 180) / Math.PI);
    const sinEl = Math.max(0.32, Math.sin((elevationDeg * Math.PI) / 180));
    const slantRangeKm = Math.round(550 / sinEl);

    return {
      id: seed.id,
      x: pNow.x,
      y: pNow.y,
      z: pNow.z,
      vx,
      vy,
      vz,
      elevationDeg,
      slantRangeKm,
      horizonVisibility: pNow.visibility,
    };
  });
}

export function selectOptimalSatellite(
  satellites: SatellitePoint3D[],
  condition: NetworkConditionId,
  previousSatId: string | null,
  manualHandoffOffset = 0,
): HandoffSelectionResult {
  if (satellites.length === 0) {
    return {
      activeSatelliteId: 'STARLINK-3101',
      nextSatelliteId: 'STARLINK-3102',
      elevationDeg: 72,
      slantRangeKm: 580,
      signalQualityPct: 96,
      simulatedLatencyMs: 34,
      simulatedThroughputMbps: 210,
      isHandingOff: false,
    };
  }

  // Prefer satellites well above the horizon with highest elevation
  const ranked = [...satellites]
    .filter((s) => s.horizonVisibility > 0.25)
    .sort((a, b) => b.elevationDeg - a.elevationDeg);
  const pool = ranked.length > 0 ? ranked : [...satellites].sort((a, b) => b.elevationDeg - a.elevationDeg);
  const idx = Math.abs(manualHandoffOffset) % Math.min(4, pool.length);
  const best = pool[idx];
  const next = pool[(idx + 1) % pool.length];

  const profile = NETWORK_CONDITION_PROFILES[condition];
  const elFactor = Math.min(1, Math.max(0, (best.elevationDeg - 25) / 60));

  const [dlMin, dlMax] = profile.downloadRangeMbps;
  const [pingMin, pingMax] = profile.pingRangeMs;

  const simulatedThroughputMbps = Math.round(dlMin + (dlMax - dlMin) * (0.35 + elFactor * 0.65));
  const simulatedLatencyMs = Math.round(pingMax - (pingMax - pingMin) * elFactor);
  const signalQualityPct = Math.min(99, Math.max(68, Math.round(74 + elFactor * 25)));
  const isHandingOff = previousSatId !== null && previousSatId !== best.id;

  return {
    activeSatelliteId: best.id,
    nextSatelliteId: next.id,
    elevationDeg: best.elevationDeg,
    slantRangeKm: best.slantRangeKm,
    signalQualityPct,
    simulatedLatencyMs,
    simulatedThroughputMbps,
    isHandingOff,
  };
}

export function computeSimulatedSpeedTest(
  condition: NetworkConditionId,
  seedUnit = 0.5,
): SimulatedSpeedResult {
  const clamped = Math.min(1, Math.max(0, seedUnit));
  const profile = NETWORK_CONDITION_PROFILES[condition];
  const [dlMin, dlMax] = profile.downloadRangeMbps;
  const [ulMin, ulMax] = profile.uploadRangeMbps;
  const [pingMin, pingMax] = profile.pingRangeMs;

  const downloadMbps = Number((dlMin + (dlMax - dlMin) * clamped).toFixed(1));
  const uploadMbps = Number((ulMin + (ulMax - ulMin) * (0.2 + clamped * 0.8)).toFixed(1));
  const pingMs = Math.round(pingMax - (pingMax - pingMin) * clamped);
  const jitterMs = Math.max(2, Math.round(pingMs * 0.14));

  return {
    downloadMbps,
    uploadMbps,
    pingMs,
    jitterMs,
    qualityLabel: profile.qualityLabel,
    isSimulated: true,
  };
}

export function computeFlightTelemetry(
  baseAltitudeFt: number,
  baseSpeedKts: number,
  seatCount: number,
  simTimeSec: number,
  handoff: HandoffSelectionResult,
  condition: NetworkConditionId,
): FlightTelemetrySnapshot {
  const altitudeOsc = Math.round(Math.sin(simTimeSec * 0.18) * 120);
  const speedOsc = Math.round(Math.cos(simTimeSec * 0.14) * 4);
  const headingDeg = (224 + Math.round(Math.sin(simTimeSec * 0.09) * 3) + 360) % 360;
  const progressPct = Number(((simTimeSec * 1.15) % 100).toFixed(1));
  const conditionLoadRatio: Record<NetworkConditionId, number> = {
    excellent: 0.34,
    good: 0.56,
    moderate: 0.72,
    congested: 0.88,
  };
  const connectedDevices = Math.max(
    6,
    Math.round(seatCount * conditionLoadRatio[condition] + Math.sin(simTimeSec * 0.25) * 2),
  );

  return {
    altitudeFt: baseAltitudeFt + altitudeOsc,
    groundSpeedKts: baseSpeedKts + speedOsc,
    headingDeg,
    progressPct,
    connectedDevices,
    activeSatelliteId: handoff.activeSatelliteId,
    signalQualityPct: handoff.signalQualityPct,
    simulatedLatencyMs: handoff.simulatedLatencyMs,
    simulatedThroughputMbps: handoff.simulatedThroughputMbps,
    connectionStatus: handoff.isHandingOff ? 'HANDOFF' : 'CONNECTED',
    isSimulated: true,
  };
}

export function computeBusinessModelProjection(
  inputs: BusinessModelInputs,
): BusinessModelProjection {
  const seats = Math.max(1, inputs.seatCount);
  const fleet = Math.max(1, Math.round(inputs.fleetAircraftCount));
  const flightsPerDay = Math.max(1, inputs.flightsPerDayPerAircraft);
  const operatingDaysPerMonth = Math.min(30, Math.max(15, Math.round(inputs.operatingDaysPerMonth ?? 26)));
  const loadRatio = Math.min(1, Math.max(0.1, inputs.avgLoadFactorPct / 100));
  const takeRatio = Math.min(1, Math.max(0.02, inputs.wifiTakeRatePct / 100));
  const planPrice = Math.max(10000, inputs.avgPlanPriceNgn);

  const passengersPerFlight = Math.round(seats * loadRatio);
  const paidUsersPerFlight = Math.max(1, Math.round(passengersPerFlight * takeRatio));
  const dailyFleetFlights = fleet * flightsPerDay;
  const monthlyFlightsPerAircraft = flightsPerDay * operatingDaysPerMonth;
  const monthlyFleetFlights = dailyFleetFlights * operatingDaysPerMonth;

  const revenuePerFlightNgn = paidUsersPerFlight * planPrice;
  const monthlyPassengerWifiPerAircraftNgn = revenuePerFlightNgn * monthlyFlightsPerAircraft;
  const monthlySponsorshipPerAircraftNgn = Math.max(0, inputs.monthlySponsorshipPerAircraftNgn);
  const monthlyCharterBundlePerAircraftNgn = Math.max(0, inputs.charterPremiumMonthlyPerAircraftNgn);

  const monthlyTotalPerAircraftNgn =
    monthlyPassengerWifiPerAircraftNgn +
    monthlySponsorshipPerAircraftNgn +
    monthlyCharterBundlePerAircraftNgn;

  const monthlyFleetTotalNgn = monthlyTotalPerAircraftNgn * fleet;
  const annualFleetTotalNgn = monthlyFleetTotalNgn * 12;
  const annualFleetUsdApprox = Math.round(annualFleetTotalNgn / 1550);

  return {
    passengersPerFlight,
    paidUsersPerFlight,
    operatingDaysPerMonth,
    dailyFleetFlights,
    monthlyFlightsPerAircraft,
    monthlyFleetFlights,
    revenuePerFlightNgn,
    monthlyPassengerWifiPerAircraftNgn,
    monthlySponsorshipPerAircraftNgn,
    monthlyCharterBundlePerAircraftNgn,
    monthlyTotalPerAircraftNgn,
    monthlyFleetTotalNgn,
    annualFleetTotalNgn,
    annualFleetUsdApprox,
    isIllustrative: true,
  };
}

export function formatNgnCompact(amountNgn: number): string {
  if (amountNgn >= 1_000_000_000) {
    return `₦${(amountNgn / 1_000_000_000).toFixed(2)}B`;
  }
  if (amountNgn >= 1_000_000) {
    return `₦${(amountNgn / 1_000_000).toFixed(1)}M`;
  }
  return `₦${Math.round(amountNgn).toLocaleString('en-NG')}`;
}
