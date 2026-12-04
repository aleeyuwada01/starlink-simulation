export type CameraPresetId =
  | 'overview'
  | 'exterior'
  | 'top'
  | 'side'
  | 'closeup'
  | 'cabin'
  | 'passenger';

export type AntennaPlacementMode = 'window-array' | 'roof-radome';
export type WindowStationId = 'cabin' | 'pilot' | 'toilet';

export type SimulationMode =
  | 'flight'
  | 'satellite'
  | 'installation'
  | 'network'
  | 'cabin'
  | 'performance'
  | 'opportunity';

export type NetworkConditionId = 'excellent' | 'good' | 'moderate' | 'congested';

export type PassengerScenarioId =
  | 'browsing'
  | 'streaming'
  | 'videocall'
  | 'productivity'
  | 'multi';

export interface PresentationChapter {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  summary: string;
  keyPoints: string[];
  mode: SimulationMode;
  camera: CameraPresetId;
  showSatellites: boolean;
  showBeams: boolean;
  showAntenna: boolean;
  showNetworkXray: boolean;
  showPassengers: boolean;
  explodeRatio: number;
  openWifiDemo: boolean;
}

export interface InstallComponentInfo {
  id: string;
  stepNumber: number;
  name: string;
  role: string;
  howItWorks: string;
  whyImportant: string;
  businessNote: string;
}

export interface NetworkNodeInfo {
  id: 'antenna' | 'gateway' | 'access_points' | 'devices';
  name: string;
  shortLabel: string;
  role: string;
  howItWorks: string;
  whyImportant: string;
}

export interface PassengerScenarioConfig {
  id: PassengerScenarioId;
  code: string;
  label: string;
  seatLabel: string;
  deviceType: 'Smartphone' | 'Tablet' | 'Laptop' | 'Cabin-Wide';
  activityTitle: string;
  description: string;
  illustrativeDemandMbps: number;
  illustrativeLatencyMs: number;
}

export const PRESENTATION_CHAPTERS: PresentationChapter[] = [
  {
    id: 1,
    code: 'Chapter 1',
    title: 'The Vision',
    subtitle: 'High-Speed In-Flight Connectivity Above the Clouds',
    summary:
      'Transforming commercial air travel with low-Earth orbit satellite broadband that feels as responsive at 35,000 feet as high-speed fiber on the ground.',
    keyPoints: [
      'Seamless gate-to-gate connectivity concept tailored for airline executives',
      'Low-profile aerodynamic Starlink aviation antenna mounted cleanly on the upper fuselage',
      'Illustrative visual simulation — all flight and network readings clearly marked as simulated',
    ],
    mode: 'flight',
    camera: 'overview',
    showSatellites: true,
    showBeams: true,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: false,
    explodeRatio: 0,
    openWifiDemo: false,
  },
  {
    id: 2,
    code: 'Chapter 2',
    title: 'Starlink in Space',
    subtitle: 'Dynamic Low-Earth Orbit Satellite Constellation & Handoffs',
    summary:
      'Unlike distant geostationary satellites orbiting 35,786 km away, Starlink satellites orbit in low-Earth orbit (~550 km), dramatically reducing signal travel time and enabling continuous automated handoffs.',
    keyPoints: [
      'Electronically steered phased-array beam locks onto overhead LEO satellites with zero moving parts',
      'Automated make-before-break handoffs seamlessly switch satellites as the aircraft cruises',
      'Simulated telemetry illustrates low latency and consistent high-throughput links',
    ],
    mode: 'satellite',
    camera: 'top',
    showSatellites: true,
    showBeams: true,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: false,
    explodeRatio: 0,
    openWifiDemo: false,
  },
  {
    id: 3,
    code: 'Chapter 3',
    title: 'Aircraft Installation',
    subtitle: 'Conceptual Aviation Antenna & Fuselage Integration',
    summary:
      'An aviation-grade flat phased-array aero terminal sits beneath a sleek aerodynamic radome on the fuselage roof, routing high-speed data to onboard avionics equipment.',
    keyPoints: [
      'Dedicated aviation-certified aero terminal — never a consumer residential dish',
      'Interactive exploded view illustrates conceptual layers from radome to cabin Wi-Fi',
      'Illustrative concept pending OEM, Starlink Aviation, STC, and NCAA engineering approval',
    ],
    mode: 'installation',
    camera: 'closeup',
    showSatellites: true,
    showBeams: true,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: false,
    explodeRatio: 0.82,
    openWifiDemo: false,
  },
  {
    id: 4,
    code: 'Chapter 4',
    title: 'Onboard Network',
    subtitle: 'From Dorsal Antenna to Every Cabin Seat',
    summary:
      'High-speed satellite traffic flows from the exterior aero antenna through the fuselage interface into an onboard network gateway, then distributes evenly across overhead cabin Wi-Fi access points.',
    keyPoints: [
      'Structured 4-stage flow: Aero Antenna → Network Gateway → Cabin Wi-Fi APs → Passenger Devices',
      'Conceptual X-ray view shows internal signal routing without assuming unapproved hardware models',
      'Select any architecture node to inspect its executive role and passenger impact',
    ],
    mode: 'network',
    camera: 'side',
    showSatellites: true,
    showBeams: true,
    showAntenna: true,
    showNetworkXray: true,
    showPassengers: false,
    explodeRatio: 0,
    openWifiDemo: false,
  },
  {
    id: 5,
    code: 'Chapter 5',
    title: 'Passenger Experience',
    subtitle: 'Inside the Connected Aircraft Cabin',
    summary:
      'Step inside the aircraft cabin to see passengers simultaneously browsing on smartphones, streaming HD video on tablets, joining live executive video calls, and working in cloud apps.',
    keyPoints: [
      'Authentic airline cabin seating layout and headrest branding modeled from reference photos',
      'Overhead cabin access points deliver uniform Wi-Fi coverage from front row to aft row',
      'Click any passenger or select scenarios A–E to inspect simulated device activity',
    ],
    mode: 'cabin',
    camera: 'cabin',
    showSatellites: false,
    showBeams: false,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: true,
    explodeRatio: 0,
    openWifiDemo: false,
  },
  {
    id: 6,
    code: 'Chapter 6',
    title: 'Performance Demonstration',
    subtitle: 'Interactive Simulated Passenger Wi-Fi & Speed Test',
    summary:
      'Experience the passenger onboarding flow firsthand: join the onboard network, browse, stream video, test a video conference, and run a configurable simulated speed test under varying cabin loads.',
    keyPoints: [
      'Switch between Excellent, Good, Moderate, and Congested Cabin simulated conditions',
      'Interactive passenger device screen demonstrates browsing, streaming, calling, and downloads',
      'All Mbps and ping figures are clearly labeled as illustrative simulated demonstrations',
    ],
    mode: 'performance',
    camera: 'passenger',
    showSatellites: false,
    showBeams: false,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: true,
    explodeRatio: 0,
    openWifiDemo: true,
  },
  {
    id: 7,
    code: 'Chapter 7',
    title: 'The Opportunity',
    subtitle: 'Strategic Value & Next-Step Readiness',
    summary:
      'In-flight broadband transforms passenger perception, deepens corporate traveler loyalty, and modernizes fleet competitiveness—while following a disciplined regulatory and STC roadmap.',
    keyPoints: [
      'Elevated passenger satisfaction across domestic business and regional routes',
      'Clear separation between conceptual showcase and formal airline engineering specification',
      'Recommended next step: airframe compatibility review with Starlink Aviation & certified MRO',
    ],
    mode: 'opportunity',
    camera: 'overview',
    showSatellites: true,
    showBeams: true,
    showAntenna: true,
    showNetworkXray: false,
    showPassengers: false,
    explodeRatio: 0,
    openWifiDemo: false,
  },
];

export const INSTALLATION_COMPONENTS: InstallComponentInfo[] = [
  {
    id: 'radome',
    stepNumber: 1,
    name: 'Aerodynamic Aero Radome',
    role: 'Protective low-profile exterior fairing mounted on the upper fuselage.',
    howItWorks:
      'Shields the phased-array antenna from 500+ knot airflow, ice, and lightning while remaining RF-transparent so satellite beams pass cleanly.',
    whyImportant:
      'Minimizes aerodynamic drag and fuel burn penalty compared to bulky legacy domed satellite systems.',
    businessNote:
      'Illustrative outer profile; exact dimensions and fairing design are governed by Starlink Aviation STC documentation.',
  },
  {
    id: 'antenna_array',
    stepNumber: 2,
    name: 'Starlink Phased-Array Aero Terminal',
    role: 'Electronically steered flat satellite transceiver.',
    howItWorks:
      'Tracks fast-moving low-Earth orbit satellites electronically in milliseconds with zero mechanical gimbals, enabling smooth handoffs.',
    whyImportant:
      'Delivers high-bandwidth, low-latency connectivity with higher reliability and lower maintenance than motorized dishes.',
    businessNote:
      'Represents a purpose-built aviation terminal—distinct from consumer residential hardware.',
  },
  {
    id: 'cabling_interface',
    stepNumber: 3,
    name: 'Fuselage Adapter & Cabling Interface',
    role: 'Pressurized structural mount and aviation-grade power/data pass-through.',
    howItWorks:
      'Transfers encrypted high-speed Ethernet/fiber traffic and aircraft power safely across the pressurized fuselage skin.',
    whyImportant:
      'Preserves fuselage structural integrity and pressurization safety under strict aviation airworthiness standards.',
    businessNote:
      'Requires OEM/MRO structural engineering, load analysis, and NCAA/FAA/EASA STC certification.',
  },
  {
    id: 'gateway',
    stepNumber: 4,
    name: 'Onboard Network Gateway',
    role: 'Central aircraft connectivity router and bandwidth manager.',
    howItWorks:
      'Manages satellite WAN traffic, runs the airline branded captive portal, enforces security isolation, and balances bandwidth fairly across seats.',
    whyImportant:
      'Ensures aircraft flight avionics stay completely isolated from passenger traffic while keeping cabin Wi-Fi stable.',
    businessNote:
      'Conceptual avionics rack/ceiling placement; exact unit specification pending airline technical design.',
  },
  {
    id: 'wifi_aps',
    stepNumber: 5,
    name: 'Cabin Wi-Fi Access Points',
    role: 'Distributed ceiling wireless transmitters along the passenger cabin.',
    howItWorks:
      'Broadcasts dual-band/high-density Wi-Fi directly into passenger seating zones for low-interference local signal strength.',
    whyImportant:
      'Prevents dead zones and allows dozens of smartphones, tablets, and laptops to stay smoothly connected at once.',
    businessNote:
      'Number and placement of access points scale with airframe length and seat count.',
  },
  {
    id: 'fuselage',
    stepNumber: 6,
    name: 'Aircraft Fuselage & Passenger Cabin',
    role: 'Host airframe and connected passenger environment.',
    howItWorks:
      'Integrates the external dorsal aero terminal seamlessly with internal cabin Wi-Fi distribution to serve every passenger seat.',
    whyImportant:
      'Delivers a modern, home-like digital experience without altering cabin comfort or passenger space.',
    businessNote:
      'Conceptual visualization; airframe compatibility verified per aircraft type and serial number.',
  },
];

export const WINDOW_INSTALLATION_COMPONENTS: InstallComponentInfo[] = [
  {
    id: 'cabin_windows',
    stepNumber: 1,
    name: '2× Opposite Side-Window Starlinks',
    role: 'Two flat phased-array Starlink terminals mounted on Port & Starboard windows facing opposite directions.',
    howItWorks:
      'One Starlink faces Port (-Z) and the second faces Starboard (+Z), both canted gently skyward so at least one terminal always holds a clean LEO satellite lock during turns.',
    whyImportant:
      'Delivers dual-direction sky coverage with only 2 units and zero structural cutouts to the aircraft roof.',
    businessNote:
      'Default proposed layout; use the Window Position selector above to preview the 2 opposite units on Cabin, Pilot, or Toilet windows.',
  },
  {
    id: 'pilot_windows',
    stepNumber: 2,
    name: 'Pilot Window Option (2× Opposite)',
    role: 'Alternate forward placement positioning the 2 opposite-facing Starlinks at left & right flight-deck side windows.',
    howItWorks:
      'Places the Port and Starboard terminals at the cockpit side windows to test forward-hemisphere satellite tracking.',
    whyImportant:
      'Demonstrates flexible non-structural positioning while keeping total hardware count strictly to 2 units.',
    businessNote:
      'Illustrative cockpit side-window placement; final sightline & RF compliance subject to OEM/NCAA clearance.',
  },
  {
    id: 'toilet_windows',
    stepNumber: 3,
    name: 'Toilet Window Option (2× Opposite)',
    role: 'Alternate aft placement positioning the 2 opposite-facing Starlinks at Port & Starboard lavatory windows.',
    howItWorks:
      'Moves the opposite-facing pair to the rear lavatory windows, keeping hardware completely out of passenger seating sightlines.',
    whyImportant:
      'Preserves cabin window views for passengers while still providing opposite-direction sky coverage.',
    businessNote:
      'Illustrative aft-window option; power & Ethernet routing coordinated with certified MRO.',
  },
  {
    id: 'gateway',
    stepNumber: 4,
    name: 'Dual-Link Onboard Gateway',
    role: 'Combines both opposite-facing Starlink links into one seamless cabin Wi-Fi network.',
    howItWorks:
      'Automatically switches or bonds the Port and Starboard Starlink feeds in milliseconds as the aircraft banks, keeping sessions uninterrupted.',
    whyImportant:
      'Turns two opposite-facing window units into a single resilient high-speed broadband connection for the entire cabin.',
    businessNote:
      'Conceptual dual-WAN aviation router isolated from flight-critical aircraft avionics.',
  },
  {
    id: 'wifi_aps',
    stepNumber: 5,
    name: 'Cabin Wi-Fi Access Points',
    role: 'Distributed ceiling wireless transmitters along the passenger cabin.',
    howItWorks:
      'Broadcasts high-density Wi-Fi directly into every passenger row so smartphones, tablets, and laptops stay fast from front to back.',
    whyImportant:
      'Prevents dead zones and balances bandwidth cleanly across dozens of active passenger devices.',
    businessNote:
      'Access point count scales smoothly between Rano Air ERJ-145 and Max Air B737 cabins.',
  },
  {
    id: 'fuselage',
    stepNumber: 6,
    name: 'No-Cutout Airframe Preservation',
    role: 'Preserves the aircraft exterior fuselage crown without roof penetration.',
    howItWorks:
      'Keeps the upper fuselage skin untouched by using 2 opposite-facing window Starlinks instead of cutting into the roof.',
    whyImportant:
      'Drastically lowers installation cost and hangar downtime compared to structural dorsal modifications.',
    businessNote:
      'Toggle between Windows 2× and Roof Top anytime to compare both deployment architectures.',
  },
];

export const NETWORK_NODES: NetworkNodeInfo[] = [
  {
    id: 'antenna',
    name: 'Starlink Aviation Antenna',
    shortLabel: 'Aero Antenna',
    role: 'Maintains continuous bidirectional Ku/Ka-band RF links with overhead LEO Starlink satellites.',
    howItWorks:
      'Electronic beam-steering tracks satellites crossing the horizon and executes seamless make-before-break handoffs while cruising.',
    whyImportant:
      'Serves as the aircraft’s high-capacity external gateway to the global internet from 35,000+ feet.',
  },
  {
    id: 'gateway',
    name: 'Onboard Network Gateway',
    shortLabel: 'Network Gateway',
    role: 'Routes satellite internet into the cabin while maintaining strict separation from flight-critical avionics.',
    howItWorks:
      'Handles captive portal login, QoS prioritization (voice, video, browsing), security firewalling, and link health telemetry.',
    whyImportant:
      'Guarantees smooth fairness across all connected passengers and enables airline-branded welcome portals.',
  },
  {
    id: 'access_points',
    name: 'Cabin Wi-Fi Access Points',
    shortLabel: 'Cabin Wi-Fi APs',
    role: 'Distributes high-speed wireless coverage uniformly throughout forward, mid, and aft cabin zones.',
    howItWorks:
      'Aviation-rated ceiling access points connect via cabin backbone wiring to serve high-density device clusters simultaneously.',
    whyImportant:
      'Eliminates cabin signal drop-offs so window, middle, and aisle passengers receive consistent performance.',
  },
  {
    id: 'devices',
    name: 'Passenger Devices',
    shortLabel: 'Passenger Devices',
    role: 'Smartphones, tablets, and laptops connecting effortlessly to the airline Wi-Fi network.',
    howItWorks:
      'Passengers connect directly to the airline SSID with no special apps required—ready for browsing, HD video, and cloud work.',
    whyImportant:
      'Turns connectivity infrastructure into tangible passenger delight, repeat bookings, and brand prestige.',
  },
];

export const PASSENGER_SCENARIOS: PassengerScenarioConfig[] = [
  {
    id: 'browsing',
    code: 'Scenario A',
    label: 'Browsing',
    seatLabel: 'Seat 2A',
    deviceType: 'Smartphone',
    activityTitle: 'Instant Web, News & Messaging',
    description:
      'Passenger browses financial news, email, and encrypted messaging with near-instant page responsiveness.',
    illustrativeDemandMbps: 8.5,
    illustrativeLatencyMs: 36,
  },
  {
    id: 'streaming',
    code: 'Scenario B',
    label: 'Video Streaming',
    seatLabel: 'Seat 3C',
    deviceType: 'Tablet',
    activityTitle: '1080p / 4K Cloud Video Streaming',
    description:
      'Passenger streams live sports and on-demand video smoothly on a personal tablet without buffering stalls.',
    illustrativeDemandMbps: 24.0,
    illustrativeLatencyMs: 38,
  },
  {
    id: 'videocall',
    code: 'Scenario C',
    label: 'Video Calling',
    seatLabel: 'Seat 4A',
    deviceType: 'Laptop',
    activityTitle: 'Live Executive Video Conference',
    description:
      'Low-Earth orbit latency makes real-time two-way HD video meetings viable while flying at cruise altitude.',
    illustrativeDemandMbps: 14.2,
    illustrativeLatencyMs: 34,
  },
  {
    id: 'productivity',
    code: 'Scenario D',
    label: 'Cloud Productivity',
    seatLabel: 'Seat 5C',
    deviceType: 'Laptop',
    activityTitle: 'Remote Cloud Docs & VPN Workspace',
    description:
      'Corporate passenger edits cloud presentations, synchronizes large attachments, and collaborates in real time.',
    illustrativeDemandMbps: 18.6,
    illustrativeLatencyMs: 35,
  },
  {
    id: 'multi',
    code: 'Scenario E',
    label: 'Multi-Passenger Cabin',
    seatLabel: 'All Cabin Zones',
    deviceType: 'Cabin-Wide',
    activityTitle: 'Simultaneous Cabin-Wide Broadband',
    description:
      'Multiple passengers across forward, mid, and aft rows stream, browse, and work concurrently via balanced cabin Wi-Fi APs.',
    illustrativeDemandMbps: 164.0,
    illustrativeLatencyMs: 41,
  },
];
