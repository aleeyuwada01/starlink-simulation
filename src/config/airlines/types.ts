export type AirlineId = 'rano' | 'max';

export type AircraftAirframeType = 'regional-t-tail' | 'narrowbody-underwing';

export interface AirlineBrandColors {
  primary: string;
  secondary: string;
  accent: string;
  tailPrimary: string;
  tailSecondary: string;
  bellyColor: string;
  cheatlineColor: string;
  engineColor: string;
  cabinSeatColor: string;
  cabinCarpetColor: string;
  cabinAccent: string;
}

export interface AirlineLogos {
  icon: string;
  wordmark: string;
}

export interface AirlineBusinessDefaults {
  fleetAircraftCount: number;
  maxFleetSlider: number;
  flightsPerDayPerAircraft: number;
  operatingDaysPerMonth: number;
  avgLoadFactorPct: number;
  wifiTakeRatePct: number;
  avgPlanPriceNgn: number;
  monthlySponsorshipPerAircraftNgn: number;
  charterPremiumMonthlyPerAircraftNgn: number;
  fleetBasisSummary: string;
  illustrativeFlightCode: string;
  shortRouteCode: string;
  durationLabel: string;
}

export interface AirlineAircraftSpec {
  airframeType: AircraftAirframeType;
  conceptModelName: string;
  classLabel: string;
  registrationLabel: string;
  cabinLayout: '1-2' | '3-3';
  illustrativeSeatCount: number;
  illustrativeCruiseAltitudeFt: number;
  illustrativeCruiseSpeedKts: number;
  illustrativeRoute: string;
  engineMount: 'Rear Fuselage Twin-Jet' | 'Underwing Twin-Jet';
  tailStyle: 'T-Tail Stabilizer' | 'Conventional Low Tail';
  referenceImages: {
    exterior: string;
    cabin: string;
    detail: string;
  };
}

export interface AirlineOpportunityMetric {
  title: string;
  detail: string;
  category: string;
}

export interface AirlineConfig {
  id: AirlineId;
  name: string;
  shortName: string;
  tagline: string;
  wifiSsid: string;
  executiveIntro: string;
  deploymentNote: string;
  logos: AirlineLogos;
  colors: AirlineBrandColors;
  aircraft: AirlineAircraftSpec;
  businessDefaults: AirlineBusinessDefaults;
  opportunityPillars: AirlineOpportunityMetric[];
}
