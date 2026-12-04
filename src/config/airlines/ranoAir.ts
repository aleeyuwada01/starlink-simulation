import type { AirlineConfig } from './types';

export const RANO_AIR_CONFIG: AirlineConfig = {
  id: 'rano',
  name: 'Rano Air',
  shortName: 'RANO AIR',
  tagline: 'Lifting You to Arrive Safely — Conceptual In-Flight Connectivity Showcase',
  wifiSsid: 'RanoAir-Starlink',
  executiveIntro:
    'A conceptual 3D aerospace visualization exploring how low-Earth orbit (LEO) Starlink Aviation connectivity can elevate Rano Air’s regional jet passenger experience and unlock high-margin ancillary revenue across Nigerian domestic routes.',
  deploymentNote:
    'Illustrative regional jet concept modeled after Rano Air visual references. Actual installation requires Starlink Aviation hardware compatibility verification, Supplemental Type Certificate (STC) approval, and NCAA/OEM engineering authorization.',
  logos: {
    icon: '/assets/aistudio/images__40__99e12d97.jpg',
    wordmark: '/assets/aistudio/images__39__806b61c3.jpg',
  },
  colors: {
    primary: '#A60E49',
    secondary: '#7B0936',
    accent: '#E11D6C',
    tailPrimary: '#A60E49',
    tailSecondary: '#FFFFFF',
    bellyColor: '#F3F5F8',
    cheatlineColor: '#A60E49',
    engineColor: '#F5F7FA',
    cabinSeatColor: '#193561',
    cabinCarpetColor: '#142442',
    cabinAccent: '#A60E49',
  },
  aircraft: {
    airframeType: 'regional-t-tail',
    conceptModelName: 'Regional Twin-Jet (ERJ-145 Class Concept)',
    classLabel: 'Regional Commercial Jet',
    registrationLabel: 'Concept Airframe (Configurable)',
    cabinLayout: '1-2',
    illustrativeSeatCount: 50,
    illustrativeCruiseAltitudeFt: 33000,
    illustrativeCruiseSpeedKts: 445,
    illustrativeRoute: 'Abuja (ABV) → Lagos (LOS) · Illustrative Flight Profile',
    engineMount: 'Rear Fuselage Twin-Jet',
    tailStyle: 'T-Tail Stabilizer',
    referenceImages: {
      exterior: '/assets/aistudio/R4air_cbea12cb.jpg',
      cabin: '/assets/aistudio/images__35__a84a1593.jpg',
      detail: '/assets/aistudio/Rano-Air-_43d2b52d.jpg',
    },
  },
  businessDefaults: {
    fleetAircraftCount: 5,
    maxFleetSlider: 8,
    flightsPerDayPerAircraft: 4,
    operatingDaysPerMonth: 26,
    avgLoadFactorPct: 78,
    wifiTakeRatePct: 18,
    avgPlanPriceNgn: 10000,
    monthlySponsorshipPerAircraftNgn: 1500000,
    charterPremiumMonthlyPerAircraftNgn: 1000000,
    fleetBasisSummary: '5× Embraer ERJ-145 fleet (50 seats each · Abuja / Kano / Lagos regional schedule)',
    illustrativeFlightCode: 'R4 204',
    shortRouteCode: 'ABV → LOS',
    durationLabel: '1h 15m',
  },
  opportunityPillars: [
    {
      category: 'Business Travel Edge',
      title: 'Uninterrupted Executive Productivity',
      detail:
        'Enable corporate travelers flying between Abuja, Kano, and Lagos to join video calls, send cloud files, and stay reachable from gate to gate.',
    },
    {
      category: 'Ancillary Monetization',
      title: 'High-Margin Paid Wi-Fi Passes',
      detail:
        'Monetize short-haul business routes with instant ₦10,000–₦25,000 in-flight passes, corporate fare bundles, and Nigerian fintech/bank portal sponsorships.',
    },
    {
      category: 'Passenger Loyalty',
      title: 'Seamless Streaming & Messaging',
      detail:
        'Support simultaneous streaming, browsing, and messaging across the 1-2 regional cabin with simplified one-tap Naira checkout.',
    },
    {
      category: 'Phased Evaluation',
      title: 'STC & Regulatory Readiness Path',
      detail:
        'Structured engineering assessment with Starlink Aviation and certified MRO partners prior to any physical airframe modification.',
    },
  ],
};
