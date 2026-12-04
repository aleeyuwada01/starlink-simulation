# PROJECT_MEMORY.md
## Starlink Aviation Connectivity Simulator — Rano Air & Max Air

### 1. Architecture Overview
- **Framework**: React 19 + TypeScript + Vite + Tailwind CSS v4.
- **3D Engine**: Imperative Three.js (`THREE.WebGLRenderer`) mounted once inside `src/scenes/SimulationCanvas.tsx` with `OrbitControls`, `RoomEnvironment` PMREM studio reflections, software-WebGL detection (`isSoftwareGl` + `afterDraw` pacing), damped camera transitions (`THREE.MathUtils.damp`), and interactive raycasting.
- **State Management**: Zustand store (`src/stores/useSimulationStore.ts`) synced to the 3D loop via direct `.getState()` reads (zero 60Hz React re-renders; live telemetry pushed at ~1.5Hz).
- **Pure Simulation Logic**: `src/utils/simulationLogic.ts` (unit tested in `src/utils/simulationLogic.test.ts` via `node:test`).

### 2. Airline Configuration & Visual Reference Fidelity
- **Rano Air (`src/config/airlines/ranoAir.ts`)**:
  - Regional twin-jet concept (`regional-t-tail`, Embraer ERJ-145 proportions): white fuselage, bold italic crimson-magenta `Rano Air` forward title, thin crimson cheatline, rear fuselage-mounted twin engines, solid magenta-crimson T-tail with white circular Rano Air bird emblem.
  - Authentic 1-2 cabin interior: deep navy leather seating, white branded Rano Air headrest covers, navy carpet with dual gold aisle strips.
  - Reference assets mapped from `/assets/aistudio/R4air_cbea12cb.jpg`, `images__35__a84a1593.jpg`, `Rano-Air-_43d2b52d.jpg`.
- **Max Air (`src/config/airlines/maxAir.ts`)**:
  - Commercial narrowbody twin-jet concept (`narrowbody-underwing`, Boeing 737-300 proportions): white upper fuselage, obsidian black mid cheatline, vivid crimson lower belly, serif `MaxAir` title with red 5-point star above the 'i', underwing crimson turbofans with chrome intake lips, crimson/black tail fin with white circular Max Air swirl-and-star emblem.
  - Authentic 3-3 cabin interior: charcoal-plum fabric seating, white branded Max Air headrest covers, warm lighting.
  - Reference assets mapped from `/assets/aistudio/images__36__d3c2d150.jpg`, `images__37__e342cf13.jpg`, `2018-02-26-PHOTO-00004078_ce8ff19f.jpg`.

### 3. Implemented Phases & Features
- **Phase 1**: Core app, airline switcher (`RANO AIR` / `MAX AIR`), executive dark navy UI, zero-backdrop-filter HUD surfaces, inline SVG brand emblems.
- **Phase 2**: Composite multi-part 3D aircraft models with procedural `CanvasTexture` liveries, atmospheric sky dome shader, curved Earth horizon, scrolling instanced cumulus cloud deck, 7 cinematic camera presets (`Overview`, `Exterior`, `Top`, `Side`, `Antenna`, `Cabin`, `Passenger`).
- **Phase 3**: 24-satellite Starlink LEO orbital constellation with inclined orbital paths, animated laser-style connectivity beam + streaming data packets, automated highest-elevation selection & manual handoff trigger.
- **Phase 4**: Dorsal Starlink aviation aero radome & phased-array installation mode with 0–100% exploded separation slider, antenna visibility toggle, fuselage roof highlight ring, and clickable 3D component cards.
- **Phase 5**: Onboard X-Ray fuselage cutaway revealing `Aero Antenna → Network Gateway → Cabin Wi-Fi Access Points → Passenger Devices` with streaming packets + full-scale 3D passenger cabin with Scenarios A–E.
- **Phase 6**: Floating interactive Passenger Wi-Fi Portal (`RanoAir-Starlink-Demo` / `MaxAir-Starlink-Demo`) with animated Speed Test across 4 configurable conditions (`Excellent`, `Good`, `Moderate`, `Congested`), Web Browser, HD Video Stream, Executive Video Call, and File Download.
- **Phase 7**: 7-Chapter Executive Guided Presentation (`The Vision` through `The Opportunity`) with keyboard (`ArrowLeft`/`ArrowRight`, `Space`, `H`) and presenter controls + fullscreen support.
- **Phase 8**: Unit tests, build & lint validation, and headless browser visual verification.

### 4. Accuracy & Governance Decisions
- Every flight metric, satellite slant range, latency reading, speed test result, and equipment layout is explicitly labeled as **SIMULATED / ILLUSTRATIVE CONCEPT**.
- No unverified claims of STC approval, NCAA certification, or confirmed deployment specifications are made for either airline.

## Turn 2 — Photorealism Upgrade
- **Livery & Surface Textures (`src/models/liveryTextures.ts`)**: Upgraded fuselage lacquer albedo, panel seams, recessed tinted passenger windows, doors, wing surface composite/leading-edge/stencil textures, stitched leather & woven tweed seat fabrics, linen antimacassar drapes, and 4 procedural passenger device UI screen textures.
- **Airframe Geometry (`src/models/aircraftBuilder.ts`)**: Upgraded both Rano Air (ERJ-145) and Max Air (737-300) airframes with true lofted NACA cambered airfoil wings, native dual-side normals, underwing flap track fairings, swept blended winglets, mathematically conformal 6-pane cockpit windshields flush to the nose curvature, dorsal tail fin fillets, 16-blade turbofans with chrome lips, and feathered GLSL jet contrails.
- **Atmosphere & Starlink Beam (`src/models/environmentAtmosphere.ts`, `src/models/satelliteConstellation.ts`)**: Replaced polyhedron clouds with a golden-hour stratosphere sky shader, scrolling 3-octave GLSL FBM volumetric cumulus cloud sea, and 68 multi-puff parallax cumulus cloud sprites. Upgraded satellites with gridded solar arrays & gold MLI cores, Gaussian-falloff GLSL volumetric laser beam, flare beacons, and sweeping horizon relay arcs.
- **Cabin Interior & Lighting (`src/models/cabinBuilder.ts`, `src/scenes/SimulationCanvas.tsx`)**: Upgraded to contoured bolstered seats, rear tray tables with latches, prominent front/top/rear branded antimacassars, curved overhead luggage bins with latches, recessed oval windows, warm golden ceiling cove lighting, and layered passengers using UI-mapped devices. Balanced golden-hour directional sun + cloud-albedo hemisphere bounce lighting.
