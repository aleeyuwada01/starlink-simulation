import type { AirlineConfig } from './types';

export const MAX_AIR_CONFIG: AirlineConfig = {
  id: 'max',
  name: 'Max Air',
  shortName: 'MAX AIR',
  tagline: 'Domestic & International Reach — Conceptual In-Flight Connectivity Showcase',
  wifiSsid: 'MaxAir-Starlink',
  executiveIntro:
    'A conceptual 3D aerospace visualization demonstrating how low-Earth orbit (LEO) Starlink Aviation connectivity can power high-capacity cabin broadband and scalable ancillary revenue across Max Air’s narrowbody and charter operations.',
  deploymentNote:
    'Illustrative narrowbody concept modeled after Max Air visual references. Actual aircraft fitment depends on Starlink Aviation airframe eligibility, Supplemental Type Certificate (STC) status, and NCAA/OEM maintenance approvals.',
  logos: {
    icon: '/assets/aistudio/dvRjdpvf_400x400_c108c4de.jpg',
    wordmark: '/assets/aistudio/FdmIqlh1ozeSJlNC3XsfvlUj9IT1568299612744_200x200_aefdda71.png',
  },
  colors: {
    primary: '#D3141E',
    secondary: '#15181F',
    accent: '#EF233C',
    tailPrimary: '#D3141E',
    tailSecondary: '#15181F',
    bellyColor: '#D3141E',
    cheatlineColor: '#15181F',
    engineColor: '#D3141E',
    cabinSeatColor: '#4A404D',
    cabinCarpetColor: '#252129',
    cabinAccent: '#D3141E',
  },
  aircraft: {
    airframeType: 'narrowbody-underwing',
    conceptModelName: 'Commercial Narrowbody (737-Class Concept)',
    classLabel: 'Commercial Twin-Jet',
    registrationLabel: 'Concept Airframe (Configurable)',
    cabinLayout: '3-3',
    illustrativeSeatCount: 142,
    illustrativeCruiseAltitudeFt: 36000,
    illustrativeCruiseSpeedKts: 465,
    illustrativeRoute: 'Kano (KAN) → Lagos (LOS) · Illustrative Flight Profile',
    engineMount: 'Underwing Twin-Jet',
    tailStyle: 'Conventional Low Tail',
    referenceImages: {
      exterior: '/assets/aistudio/images__36__d3c2d150.jpg',
      cabin: '/assets/aistudio/images__37__e342cf13.jpg',
      detail: '/assets/aistudio/2018-02-26-PHOTO-00004078_ce8ff19f.jpg',
    },
  },
  businessDefaults: {
    fleetAircraftCount: 4,
    maxFleetSlider: 10,
    flightsPerDayPerAircraft: 4,
    operatingDaysPerMonth: 26,
    avgLoadFactorPct: 76,
    wifiTakeRatePct: 16,
    avgPlanPriceNgn: 10000,
    monthlySponsorshipPerAircraftNgn: 2500000,
    charterPremiumMonthlyPerAircraftNgn: 2000000,
    fleetBasisSummary: '4 active Boeing 737s (142 seats · domestic ops) · excludes 3 seasonal B747 Hajj jets',
    illustrativeFlightCode: 'VM 1642',
    shortRouteCode: 'KAN → LOS',
    durationLabel: '1h 35m',
  },
  opportunityPillars: [
    {
      category: 'High-Capacity Monetization',
      title: 'Scale Revenue Across 148-Seat Cabins',
      detail:
        'Generate recurring per-flight ancillary income through tiered ₦10,000–₦25,000 Wi-Fi passes across high-density 3-3 narrowbody routes.',
    },
    {
      category: 'Regional & Charter Reach',
      title: 'Consistent LEO Coverage Over Routes',
      detail:
        'Low-Earth orbit satellite handoffs keep aircraft connected smoothly across domestic corridors and international/Hajj charter operations.',
    },
    {
      category: 'Sponsorship & Bundling',
      title: 'Captive Portal Ads & Fare Upsells',
      detail:
        'Partner with Nigerian banks, telcos, and travel brands on the Wi-Fi welcome screen while bundling connectivity into Flex & Business fares.',
    },
    {
      category: 'Engineering Governance',
      title: 'Certified MRO & STC Pathway',
      detail:
        'All antenna integration, avionics routing, and cabin access point layouts remain subject to formal Starlink, OEM, and NCAA certification.',
    },
  ],
};
