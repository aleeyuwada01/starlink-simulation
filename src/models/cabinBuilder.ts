import * as THREE from 'three';
import { AIRLINES, type AirlineId } from '../config/airlines';
import type { AntennaPlacementMode, PassengerScenarioId } from '../config/simulation/chapters';
import {
  createDeviceScreenTexture,
  createHeadrestTexture,
  createPhasedArrayGridTexture,
  createSeatFabricTexture,
} from './liveryTextures';

export interface CabinRig {
  root: THREE.Group;
  interactiveTargets: THREE.Object3D[];
  update: (
    simTimeSec: number,
    activeScenario: PassengerScenarioId,
    visible: boolean,
    antennaPlacement?: AntennaPlacementMode,
  ) => void;
  dispose: () => void;
}

interface PassengerAnchor {
  scenario: PassengerScenarioId;
  devicePos: THREE.Vector3;
  apPos: THREE.Vector3;
  tetherLine: THREE.Line;
  tetherMat: THREE.LineBasicMaterial;
  highlightRing: THREE.Mesh;
  headGroup: THREE.Group;
  upperBodyGroup: THREE.Group;
  baseHeadRotX: number;
  baseHeadRotY: number;
  baseBodyY: number;
  phase: number;
}

type PassengerArchetype = 'kaftan-kufi' | 'executive-suit' | 'hijab-elegant' | 'modern-casual';

function createCarpetTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 53) % size, (i * 97) % size, 2, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.needsUpdate = true;
  return tex;
}

function createExitSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 128, 48);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(6, 6, 116, 36);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 64, 25);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a natural, photorealistic facial portrait texture mapped to SphereGeometry UVs
 * (centered at u=0.5 so rotating head mesh by +PI/2 aims the face cleanly toward -Z).
 */
function createPassengerFaceTexture(
  skinHex: string,
  shadeHex: string,
  hasBeard: boolean,
  isFemale: boolean,
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base warm skin tone
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle realistic facial volume shading (forehead & cheekbones highlight, temples & jaw shadow)
  const centerWarmth = ctx.createRadialGradient(w * 0.5, h * 0.46, 6, w * 0.5, h * 0.50, 56);
  centerWarmth.addColorStop(0, 'rgba(255, 226, 200, 0.11)');
  centerWarmth.addColorStop(0.65, 'rgba(255, 226, 200, 0.03)');
  centerWarmth.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerWarmth;
  ctx.fillRect(0, 0, w, h);

  // Soft cheek & jaw contouring
  const jawGrad = ctx.createRadialGradient(w * 0.5, h * 0.69, 8, w * 0.5, h * 0.68, 44);
  jawGrad.addColorStop(0, 'rgba(24, 12, 8, 0.24)');
  jawGrad.addColorStop(1, 'rgba(24, 12, 8, 0)');
  ctx.fillStyle = jawGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle under-eye / orbital socket shading for depth
  for (const ex of [w * 0.448, w * 0.552]) {
    const orbit = ctx.createRadialGradient(ex, h * 0.482, 2, ex, h * 0.482, 13);
    orbit.addColorStop(0, 'rgba(28, 14, 10, 0.22)');
    orbit.addColorStop(1, 'rgba(28, 14, 10, 0)');
    ctx.fillStyle = orbit;
    ctx.beginPath();
    ctx.arc(ex, h * 0.482, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft natural hairline shadow along upper scalp (blends cleanly with 3D hair/headwear)
  const hairGrad = ctx.createRadialGradient(w * 0.5, h * 0.22, 12, w * 0.5, h * 0.24, 54);
  hairGrad.addColorStop(0, 'rgba(20, 16, 14, 0.92)');
  hairGrad.addColorStop(0.72, 'rgba(20, 16, 14, 0.72)');
  hairGrad.addColorStop(1, 'rgba(20, 16, 14, 0)');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.23, 54, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Natural softly-feathered eyebrows
  ctx.strokeStyle = 'rgba(22, 15, 12, 0.78)';
  ctx.lineWidth = isFemale ? 1.8 : 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.420, h * 0.448);
  ctx.quadraticCurveTo(w * 0.448, h * 0.435, w * 0.474, h * 0.447);
  ctx.moveTo(w * 0.526, h * 0.447);
  ctx.quadraticCurveTo(w * 0.552, h * 0.435, w * 0.580, h * 0.448);
  ctx.stroke();

  // Natural almond eyes (warm muted sclera, deep brown iris, soft lash line)
  const drawEye = (cx: number, cy: number) => {
    ctx.fillStyle = '#ddd4c8';
    ctx.beginPath();
    ctx.moveTo(cx - 5.2, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 3.3, cx + 5.2, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy + 3.0, cx - 5.2, cy + 0.4);
    ctx.fill();

    ctx.fillStyle = '#241610';
    ctx.beginPath();
    ctx.arc(cx, cy + 0.2, 2.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0d0907';
    ctx.beginPath();
    ctx.arc(cx, cy + 0.2, 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Delicate specular catchlight
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + 0.9, cy - 0.8, 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Natural upper lash line
    ctx.strokeStyle = 'rgba(20, 13, 10, 0.85)';
    ctx.lineWidth = isFemale ? 1.6 : 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - 5.4, cy + 0.4);
    ctx.quadraticCurveTo(cx, cy - 3.5, cx + 5.4, cy + 0.4);
    ctx.stroke();
  };
  drawEye(w * 0.448, h * 0.483);
  drawEye(w * 0.552, h * 0.483);

  // Subtle nose bridge highlight & soft nostril shadow (works with 3D sculpted nose)
  ctx.strokeStyle = 'rgba(255, 232, 210, 0.14)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.488);
  ctx.lineTo(w * 0.5, h * 0.546);
  ctx.stroke();

  ctx.fillStyle = shadeHex;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.ellipse(w * 0.489, h * 0.560, 2.4, 1.3, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.511, h * 0.560, 2.4, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Softly blended groomed beard & mustache for select male travelers
  if (hasBeard && !isFemale) {
    ctx.fillStyle = 'rgba(20, 15, 12, 0.56)';
    ctx.beginPath();
    ctx.moveTo(w * 0.428, h * 0.580);
    ctx.quadraticCurveTo(w * 0.435, h * 0.682, w * 0.5, h * 0.696);
    ctx.quadraticCurveTo(w * 0.565, h * 0.682, w * 0.572, h * 0.580);
    ctx.quadraticCurveTo(w * 0.542, h * 0.642, w * 0.5, h * 0.646);
    ctx.quadraticCurveTo(w * 0.458, h * 0.642, w * 0.428, h * 0.580);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.587, 10.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Realistic calm natural lips (soft tonal contrast, no harsh cartoon smile line)
  ctx.fillStyle = isFemale ? 'rgba(134, 66, 74, 0.78)' : 'rgba(92, 52, 42, 0.70)';
  ctx.beginPath();
  ctx.moveTo(w * 0.474, h * 0.612);
  ctx.quadraticCurveTo(w * 0.5, h * 0.604, w * 0.526, h * 0.612);
  ctx.quadraticCurveTo(w * 0.5, h * 0.628, w * 0.474, h * 0.612);
  ctx.fill();

  ctx.strokeStyle = 'rgba(34, 18, 14, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(w * 0.476, h * 0.612);
  ctx.quadraticCurveTo(w * 0.5, h * 0.615, w * 0.524, h * 0.612);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an embroidered traditional Nigerian Kufi / Fila cap woven pattern texture.
 */
function createKufiPatternTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x + 8, 28);
    ctx.lineTo(x + 16, 14);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x + 8, 54);
    ctx.lineTo(x + 16, 42);
    ctx.stroke();
  }
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, h - 6, w, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function buildCabinRig(airlineId: AirlineId, maxAnisotropy: number): CabinRig {
  const config = AIRLINES[airlineId];
  const isRegional = config.aircraft.cabinLayout === '1-2';

  const root = new THREE.Group();
  root.visible = false;
  const disposables: Array<{ dispose: () => void }> = [];
  const interactiveTargets: THREE.Object3D[] = [];
  const passengers: PassengerAnchor[] = [];

  const headrestTex = createHeadrestTexture(airlineId, maxAnisotropy);
  const seatTex = createSeatFabricTexture(config.colors.cabinSeatColor, isRegional);
  const carpetTex = createCarpetTexture(config.colors.cabinCarpetColor);
  const exitTex = createExitSignTexture();
  const arrayTex = createPhasedArrayGridTexture(maxAnisotropy);

  const screenTextures = {
    browsing: createDeviceScreenTexture('browsing'),
    streaming: createDeviceScreenTexture('streaming'),
    videocall: createDeviceScreenTexture('videocall'),
    productivity: createDeviceScreenTexture('productivity'),
  };

  // Pre-build 6 diverse lifelike facial portrait textures + 3 embroidered Kufi cap textures
  const faceDefs = [
    { skin: '#6b4024', shade: '#462614', beard: true, female: false },
    { skin: '#86502d', shade: '#5c341b', beard: false, female: true },
    { skin: '#54301a', shade: '#361c0d', beard: true, female: false },
    { skin: '#9d663f', shade: '#6f4225', beard: false, female: true },
    { skin: '#744527', shade: '#4c2b17', beard: false, female: false },
    { skin: '#613820', shade: '#3e2212', beard: false, female: true },
  ];
  const faceMats = faceDefs.map((fd) => {
    const tex = createPassengerFaceTexture(fd.skin, fd.shade, fd.beard, fd.female);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.56,
      metalness: 0.02,
    });
    disposables.push(tex, mat);
    return mat;
  });
  const skinMats = faceDefs.map((fd) => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(fd.skin),
      roughness: 0.58,
      metalness: 0.02,
    });
    disposables.push(mat);
    return mat;
  });

  const kufiMats = [
    createKufiPatternTexture('#d6cfc2', '#7c532c'),
    createKufiPatternTexture('#1e293b', '#cbd5e1'),
    createKufiPatternTexture('#7c2d12', '#fde68a'),
  ].map((tex) => {
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.84 });
    disposables.push(tex, mat);
    return mat;
  });

  disposables.push(
    headrestTex,
    seatTex,
    carpetTex,
    exitTex,
    arrayTex,
    screenTextures.browsing,
    screenTextures.streaming,
    screenTextures.videocall,
    screenTextures.productivity,
  );

  const cabinWidth = isRegional ? 2.9 : 4.0;
  const cabinHeight = isRegional ? 2.4 : 2.68;
  const cabinLength = 15.2;

  // Materials calibrated from real Rano Air & Max Air cabins (warm matte aviation ivory)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe7e1d7,
    roughness: 0.66,
    metalness: 0.03,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xeee9e0,
    roughness: 0.58,
    metalness: 0.04,
  });
  const binLatchMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.65,
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: carpetTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const aisleStripMat = new THREE.MeshBasicMaterial({
    color: isRegional ? 0xfde047 : 0x7dd3fc,
  });
  const seatFabricMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: seatTex,
    roughness: isRegional ? 0.44 : 0.86,
    metalness: isRegional ? 0.1 : 0.02,
  });
  const seatShellMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee7,
    roughness: 0.46,
    metalness: 0.12,
  });
  const trayTableMat = new THREE.MeshStandardMaterial({
    color: 0xe6ebf2,
    roughness: 0.42,
    metalness: 0.08,
  });
  const headrestMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: headrestTex,
    roughness: 0.8,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const armrestMat = new THREE.MeshStandardMaterial({
    color: 0x242b38,
    roughness: 0.42,
    metalness: 0.38,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.84,
  });
  const coveLightMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
  });
  const skyWindowMat = new THREE.MeshBasicMaterial({
    color: 0xcbeeff,
  });
  const apBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.38,
    roughness: 0.28,
    metalness: 0.22,
  });
  const deviceChassisMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.85,
  });
  const whiteShirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.72,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: isRegional ? 0x9d174d : 0xb91c1c,
    roughness: 0.48,
  });
  const trouserDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.42,
    metalness: 0.12,
  });
  const headphoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.65,
  });
  const glassesFrameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.25,
    metalness: 0.88,
  });
  const kaftanTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb8a382,
    roughness: 0.68,
    metalness: 0.14,
  });

  disposables.push(
    wallMat,
    ceilingMat,
    binLatchMat,
    carpetMat,
    aisleStripMat,
    seatFabricMat,
    seatShellMat,
    trayTableMat,
    headrestMat,
    armrestMat,
    aluminumMat,
    coveLightMat,
    skyWindowMat,
    apBodyMat,
    deviceChassisMat,
    whiteShirtMat,
    tieMat,
    trouserDarkMat,
    shoeMat,
    headphoneMat,
    glassesFrameMat,
    kaftanTrimMat,
  );

  // 1. Textured Woven Cabin Carpet & Luminous Aisle Guide Strips
  const floorGeo = new THREE.PlaneGeometry(cabinWidth, cabinLength);
  const floor = new THREE.Mesh(floorGeo, carpetMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  disposables.push(floorGeo);

  const aisleHalf = isRegional ? 0.30 : 0.36;
  const stripGeo = new THREE.PlaneGeometry(0.032, cabinLength - 0.8);
  disposables.push(stripGeo);
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(stripGeo, aisleStripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(side * aisleHalf, 0.015, 0);
    root.add(strip);
  }

  // 2. Fully Enclosed 360-Degree Curved Cabin Fuselage Interior Shell
  const shellRadius = cabinWidth * 0.56;
  const shellGeo = new THREE.CylinderGeometry(shellRadius, shellRadius, cabinLength, 40, 1, true);
  shellGeo.rotateX(Math.PI / 2);
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xe8e2d8,
    roughness: 0.64,
    metalness: 0.03,
    side: THREE.BackSide,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.set(0, cabinHeight * 0.46, 0);
  root.add(shell);
  disposables.push(shellGeo, shellMat);

  // Sculpted lower sidewall dado panels + cabin rib trim dividers
  const dadoMat = new THREE.MeshStandardMaterial({
    color: 0xdfe4ec,
    roughness: 0.65,
    metalness: 0.06,
  });
  disposables.push(dadoMat);
  const dadoGeo = new THREE.BoxGeometry(0.14, 0.84, cabinLength);
  disposables.push(dadoGeo);
  for (const side of [-1, 1]) {
    const dado = new THREE.Mesh(dadoGeo, dadoMat);
    dado.position.set(side * (cabinWidth * 0.5), 0.42, 0);
    root.add(dado);
  }

  // Forward & Aft Cabin Bulkheads + Branded Placard + Illuminated EXIT Sign
  const bulkheadGeo = new THREE.CircleGeometry(shellRadius + 0.16, 40);
  const fwdBulkhead = new THREE.Mesh(bulkheadGeo, wallMat);
  fwdBulkhead.position.set(0, cabinHeight * 0.46, -cabinLength / 2);
  root.add(fwdBulkhead);

  const aftBulkhead = new THREE.Mesh(bulkheadGeo, wallMat);
  aftBulkhead.rotation.y = Math.PI;
  aftBulkhead.position.set(0, cabinHeight * 0.46, cabinLength / 2);
  root.add(aftBulkhead);
  disposables.push(bulkheadGeo);

  // Branded airline bulkhead wall stripe + illuminated EXIT sign + galley doorway on both ends
  const bulkheadAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colors.cabinAccent),
    roughness: 0.4,
    metalness: 0.15,
  });
  const galleyDoorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const exitMat = new THREE.MeshBasicMaterial({ map: exitTex });
  const accentBarGeo = new THREE.PlaneGeometry(cabinWidth * 0.72, 0.12);
  const galleyDoorGeo = new THREE.PlaneGeometry(0.74, 1.85);
  const exitSignGeo = new THREE.PlaneGeometry(0.32, 0.11);
  disposables.push(bulkheadAccentMat, galleyDoorMat, exitMat, accentBarGeo, galleyDoorGeo, exitSignGeo);

  for (const endDir of [-1, 1]) {
    const zPos = endDir * (cabinLength / 2 - 0.03);
    const rotY = endDir === 1 ? Math.PI : 0;

    const accentBar = new THREE.Mesh(accentBarGeo, bulkheadAccentMat);
    accentBar.position.set(0, cabinHeight * 0.72, zPos);
    accentBar.rotation.y = rotY;
    root.add(accentBar);

    const galleyDoor = new THREE.Mesh(galleyDoorGeo, galleyDoorMat);
    galleyDoor.position.set(0, 0.94, zPos - endDir * 0.005);
    galleyDoor.rotation.y = rotY;
    root.add(galleyDoor);

    const exitSign = new THREE.Mesh(exitSignGeo, exitMat);
    exitSign.position.set(0, 1.98, zPos + endDir * -0.01);
    exitSign.rotation.y = rotY;
    root.add(exitSign);
  }

  // 3. Sculpted Curved Overhead Luggage Bins with Segmented Doors, Latches & Warm Ceiling Cove Glow
  const binCurveGeo = new THREE.CylinderGeometry(
    0.34,
    0.34,
    cabinLength - 0.5,
    14,
    1,
    false,
    0,
    Math.PI,
  );
  binCurveGeo.rotateX(Math.PI / 2);
  const latchGeo = new THREE.BoxGeometry(0.04, 0.035, 0.14);
  const psuStripGeo = new THREE.BoxGeometry(0.18, 0.025, cabinLength - 0.8);
  const coveGeo = new THREE.BoxGeometry(0.06, 0.032, cabinLength - 0.6);
  disposables.push(binCurveGeo, latchGeo, psuStripGeo, coveGeo);

  for (const side of [-1, 1]) {
    const bin = new THREE.Mesh(binCurveGeo, ceilingMat);
    bin.position.set(side * (cabinWidth * 0.34), cabinHeight - 0.44, 0);
    bin.rotation.z = side * 0.82;
    bin.scale.set(1.15, 0.76, 1);
    root.add(bin);

    const psu = new THREE.Mesh(psuStripGeo, dadoMat);
    psu.position.set(side * (cabinWidth * 0.30), cabinHeight - 0.62, 0);
    root.add(psu);

    const cove = new THREE.Mesh(coveGeo, coveLightMat);
    cove.position.set(side * (cabinWidth * 0.16), cabinHeight - 0.21, 0);
    root.add(cove);

    for (let row = 0; row < 7; row++) {
      const bz = -4.2 + row * 1.42;
      const latch = new THREE.Mesh(latchGeo, binLatchMat);
      latch.position.set(side * (cabinWidth * 0.21), cabinHeight - 0.52, bz);
      root.add(latch);
    }
  }

  // 4. Sculpted Recessed Oval Cabin Windows + Interior Window-Mounted Starlink Panels
  const winBezelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const winBezelGeo = new THREE.CapsuleGeometry(0.145, 0.18, 6, 14);
  const winGlassGeo = new THREE.CapsuleGeometry(0.11, 0.15, 6, 12);
  const ribGeo = new THREE.BoxGeometry(0.04, 1.35, 0.045);
  disposables.push(winBezelMat, winBezelGeo, winGlassGeo, ribGeo);

  for (let row = 0; row < 9; row++) {
    const wz = -5.4 + row * 1.35;
    for (const side of [-1, 1]) {
      const bezel = new THREE.Mesh(winBezelGeo, winBezelMat);
      bezel.position.set(side * (shellRadius - 0.055), 1.18, wz);
      bezel.scale.set(0.35, 1, 1);
      root.add(bezel);

      const glass = new THREE.Mesh(winGlassGeo, skyWindowMat);
      glass.position.set(side * (shellRadius - 0.078), 1.18, wz);
      glass.scale.set(0.22, 1, 1);
      root.add(glass);

      const rib = new THREE.Mesh(ribGeo, dadoMat);
      rib.position.set(side * (shellRadius - 0.04), 1.12, wz + 0.67);
      root.add(rib);
    }
  }

  // Interior Window-Mounted Starlink Panels (Visible when antennaPlacement === 'window-array')
  const interiorWindowStarlinksGroup = new THREE.Group();
  const intStarlinkBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.12,
    clearcoat: 0.85,
  });
  const intStarlinkFaceMat = new THREE.MeshStandardMaterial({
    map: arrayTex,
    roughness: 0.35,
    metalness: 0.55,
  });
  const intStarlinkRimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const intLedMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const intStarlinkBoxGeo = new THREE.BoxGeometry(0.036, 0.28, 0.42);
  const intStarlinkFaceGeo = new THREE.PlaneGeometry(0.36, 0.22);
  const intStarlinkRimGeo = new THREE.BoxGeometry(0.042, 0.295, 0.435);
  const intLedGeo = new THREE.SphereGeometry(0.012, 8, 8);
  disposables.push(
    intStarlinkBodyMat,
    intStarlinkFaceMat,
    intStarlinkRimMat,
    intLedMat,
    intStarlinkBoxGeo,
    intStarlinkFaceGeo,
    intStarlinkRimGeo,
    intLedGeo,
  );

  // Place strictly 2 opposite-facing interior Starlink panels (Port left window & Starboard right window)
  for (const wz of [-0.05]) {
    for (const side of [-1, 1]) {
      const panelGroup = new THREE.Group();
      panelGroup.position.set(side * (shellRadius - 0.115), 1.18, wz);
      panelGroup.rotation.z = side * 0.14;

      const body = new THREE.Mesh(intStarlinkBoxGeo, intStarlinkBodyMat);
      panelGroup.add(body);

      const rim = new THREE.Mesh(intStarlinkRimGeo, intStarlinkRimMat);
      panelGroup.add(rim);

      const face = new THREE.Mesh(intStarlinkFaceGeo, intStarlinkFaceMat);
      face.position.x = -side * 0.022;
      face.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
      panelGroup.add(face);

      const led = new THREE.Mesh(intLedGeo, intLedMat);
      led.position.set(-side * 0.024, -0.10, 0.14);
      panelGroup.add(led);

      interiorWindowStarlinksGroup.add(panelGroup);
    }
  }
  root.add(interiorWindowStarlinksGroup);

  // 5. Sleek Overhead Cabin Wi-Fi Access Points (Forward, Mid, Aft)
  const apPositions = [
    new THREE.Vector3(0, cabinHeight - 0.12, -4.0),
    new THREE.Vector3(0, cabinHeight - 0.12, 0.0),
    new THREE.Vector3(0, cabinHeight - 0.12, 4.0),
  ];
  const apHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  const apHalos: THREE.Mesh[] = [];
  apPositions.forEach((pos) => {
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.05, 24), apBodyMat);
    ap.position.copy(pos);
    root.add(ap);

    const halo = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.30, 28), apHaloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(pos.x, pos.y - 0.04, pos.z);
    root.add(halo);
    apHalos.push(halo);
  });
  disposables.push(apHaloMat);

  // 6. Sculpted Contoured Commercial Airline Seats + Branded Antimacassars + Lifelike Articulated Passengers
  const seatCols = isRegional ? [-0.94, 0.64, 1.18] : [-1.48, -0.98, -0.48, 0.48, 0.98, 1.48];
  const rowCount = 7;

  // Ergonomic seat geometry components
  const cushionGeo = new THREE.BoxGeometry(0.45, 0.11, 0.45);
  const cushionRollGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.45, 12);
  cushionRollGeo.rotateZ(Math.PI / 2);
  const backrestGeo = new THREE.BoxGeometry(0.43, 0.72, 0.09);
  const topBolsterGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.44, 12);
  topBolsterGeo.rotateZ(Math.PI / 2);
  const sideBolsterGeo = new THREE.CapsuleGeometry(0.042, 0.56, 5, 8);
  const rearShellGeo = new THREE.BoxGeometry(0.44, 0.68, 0.032);
  const trayGeo = new THREE.BoxGeometry(0.36, 0.26, 0.02);
  const deployedTrayGeo = new THREE.BoxGeometry(0.38, 0.018, 0.26);
  const latchKnobGeo = new THREE.BoxGeometry(0.06, 0.022, 0.022);
  const headrestFrontGeo = new THREE.PlaneGeometry(0.31, 0.30);
  const headrestTopGeo = new THREE.PlaneGeometry(0.31, 0.11);
  const legGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.42, 8);
  const armGeo = new THREE.BoxGeometry(0.048, 0.055, 0.38);

  // Anatomically proportioned multi-part passenger geometries (shared across seats for high FPS)
  const pelvisGeo = new THREE.BoxGeometry(0.29, 0.11, 0.22);
  const thighGeo = new THREE.CapsuleGeometry(0.068, 0.24, 6, 10);
  thighGeo.rotateX(Math.PI / 2);
  const shinGeo = new THREE.CapsuleGeometry(0.052, 0.30, 6, 10);
  const shoeGeo = new THREE.BoxGeometry(0.085, 0.055, 0.18);
  const torsoGeo = new THREE.CylinderGeometry(0.145, 0.128, 0.40, 14);
  const chestPadGeo = new THREE.CapsuleGeometry(0.125, 0.16, 6, 12);
  const shoulderGeo = new THREE.CapsuleGeometry(0.064, 0.26, 6, 10);
  shoulderGeo.rotateZ(Math.PI / 2);
  const collarGeo = new THREE.CylinderGeometry(0.068, 0.085, 0.06, 12);
  const shirtVGeo = new THREE.PlaneGeometry(0.11, 0.18);
  const tieGeo = new THREE.PlaneGeometry(0.036, 0.19);
  const kaftanPlacketGeo = new THREE.BoxGeometry(0.034, 0.21, 0.012);
  // Unit-height arm capsule scaled accurately between shoulder->elbow->wrist joints
  const armSegmentGeo = new THREE.CylinderGeometry(0.040, 0.036, 1.0, 10);
  const elbowJointGeo = new THREE.SphereGeometry(0.040, 10, 8);
  const handGeo = new THREE.SphereGeometry(0.034, 12, 10);
  const neckGeo = new THREE.CylinderGeometry(0.043, 0.049, 0.095, 12);
  const headGeo = new THREE.SphereGeometry(0.100, 22, 18);
  const noseGeo = new THREE.ConeGeometry(0.014, 0.032, 8);
  const earGeo = new THREE.SphereGeometry(0.020, 8, 8);

  // Diverse realistic hair & cultural headwear geometries
  const hairFadeGeo = new THREE.SphereGeometry(0.104, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
  const hairBunGeo = new THREE.SphereGeometry(0.056, 12, 10);
  const kufiCapGeo = new THREE.CylinderGeometry(0.096, 0.099, 0.074, 22);
  // Open-front hijab hood (tilted backward +X so face is 100% open & naturally framed!)
  const hijabHoodGeo = new THREE.SphereGeometry(0.112, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const hijabNeckWrapGeo = new THREE.CylinderGeometry(0.062, 0.088, 0.095, 16);
  const hijabShawlGeo = new THREE.CylinderGeometry(0.108, 0.205, 0.24, 20, 1, false);
  const glassesRimGeo = new THREE.TorusGeometry(0.0185, 0.0022, 6, 18);
  const glassesBridgeGeo = new THREE.BoxGeometry(0.022, 0.003, 0.003);
  const hpBandGeo = new THREE.TorusGeometry(0.108, 0.010, 8, 22, Math.PI);
  const hpCupGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.024, 14);
  hpCupGeo.rotateZ(Math.PI / 2);

  // Slim metallic passenger devices
  const laptopBaseGeo = new THREE.BoxGeometry(0.28, 0.014, 0.19);
  const laptopLidGeo = new THREE.BoxGeometry(0.28, 0.18, 0.012);
  const laptopDisplayGeo = new THREE.PlaneGeometry(0.255, 0.158);
  const tabletBodyGeo = new THREE.BoxGeometry(0.22, 0.155, 0.012);
  const tabletDisplayGeo = new THREE.PlaneGeometry(0.20, 0.136);
  const phoneBodyGeo = new THREE.BoxGeometry(0.075, 0.135, 0.012);
  const phoneDisplayGeo = new THREE.PlaneGeometry(0.065, 0.12);

  disposables.push(
    cushionGeo,
    cushionRollGeo,
    backrestGeo,
    topBolsterGeo,
    sideBolsterGeo,
    rearShellGeo,
    trayGeo,
    deployedTrayGeo,
    latchKnobGeo,
    headrestFrontGeo,
    headrestTopGeo,
    legGeo,
    armGeo,
    pelvisGeo,
    thighGeo,
    shinGeo,
    shoeGeo,
    torsoGeo,
    chestPadGeo,
    shoulderGeo,
    collarGeo,
    shirtVGeo,
    tieGeo,
    kaftanPlacketGeo,
    armSegmentGeo,
    elbowJointGeo,
    handGeo,
    neckGeo,
    headGeo,
    noseGeo,
    earGeo,
    hairFadeGeo,
    hairBunGeo,
    kufiCapGeo,
    hijabHoodGeo,
    hijabNeckWrapGeo,
    hijabShawlGeo,
    glassesRimGeo,
    glassesBridgeGeo,
    hpBandGeo,
    hpCupGeo,
    laptopBaseGeo,
    laptopLidGeo,
    laptopDisplayGeo,
    tabletBodyGeo,
    tabletDisplayGeo,
    phoneBodyGeo,
    phoneDisplayGeo,
  );

  // Helper to connect shoulder -> elbow -> wrist seamlessly with zero gaps
  const upVec = new THREE.Vector3(0, 1, 0);
  const placeLimbSegment = (
    parent: THREE.Group,
    pA: THREE.Vector3,
    pB: THREE.Vector3,
    mat: THREE.Material,
    radiusFactor = 1.0,
  ) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    if (len < 0.001) return;
    const seg = new THREE.Mesh(armSegmentGeo, mat);
    seg.position.copy(pA).addScaledVector(dir, 0.5);
    seg.scale.set(radiusFactor, len, radiusFactor);
    seg.quaternion.setFromUnitVectors(upVec, dir.normalize());
    parent.add(seg);
  };

  // Curated, natural matte Nigerian domestic & executive traveler wardrobe palettes
  const kaftanPalette = [0x9cb4c9, 0xddd7cc, 0x253850, 0x45505e, 0x827366];
  const blazerPalette = [0x222c3a, 0x1a2332, 0x354050, 0x2a323e];
  const hijabPalette = [0xc29b78, 0x6e2b3e, 0x2b5450, 0x677282, 0x73523e, 0x4b5563];
  const casualPalette = [0x2f5b58, 0x354d6e, 0x5c475e, 0x6e4742, 0x3e4a57];
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181412, roughness: 0.92 });
  disposables.push(hairMat);

  const scenarioSeatMap = new Map<string, { scenario: PassengerScenarioId; device: 'phone' | 'tablet' | 'laptop' }>();
  scenarioSeatMap.set('1-0', { scenario: 'browsing', device: 'phone' });
  scenarioSeatMap.set('2-1', { scenario: 'streaming', device: 'tablet' });
  scenarioSeatMap.set('3-0', { scenario: 'videocall', device: 'laptop' });
  scenarioSeatMap.set('4-2', { scenario: 'productivity', device: 'laptop' });
  scenarioSeatMap.set('2-0', { scenario: 'multi', device: 'laptop' });
  scenarioSeatMap.set('3-1', { scenario: 'multi', device: 'phone' });
  scenarioSeatMap.set('4-0', { scenario: 'multi', device: 'tablet' });

  const archetypes: PassengerArchetype[] = [
    'kaftan-kufi',
    'hijab-elegant',
    'executive-suit',
    'modern-casual',
  ];

  for (let r = 0; r < rowCount; r++) {
    const rz = -4.2 + r * 1.42;
    for (let c = 0; c < seatCols.length; c++) {
      const sx = seatCols[c];
      const seatGroup = new THREE.Group();
      seatGroup.position.set(sx, 0, rz);

      // Sculpted seat cushion + rounded front knee bolster
      const cushion = new THREE.Mesh(cushionGeo, seatFabricMat);
      cushion.position.set(0, 0.44, 0);
      seatGroup.add(cushion);

      const frontRoll = new THREE.Mesh(cushionRollGeo, seatFabricMat);
      frontRoll.position.set(0, 0.44, -0.22);
      seatGroup.add(frontRoll);

      // Contoured backrest sub-assembly
      const backPivot = new THREE.Group();
      backPivot.position.set(0, 0.48, 0.19);
      backPivot.rotation.x = 0.14;

      const backrest = new THREE.Mesh(backrestGeo, seatFabricMat);
      backrest.position.set(0, 0.36, 0);
      backPivot.add(backrest);

      const topBolster = new THREE.Mesh(topBolsterGeo, seatFabricMat);
      topBolster.position.set(0, 0.72, 0);
      backPivot.add(topBolster);

      const bolsterL = new THREE.Mesh(sideBolsterGeo, seatFabricMat);
      bolsterL.position.set(-0.20, 0.38, -0.025);
      const bolsterR = new THREE.Mesh(sideBolsterGeo, seatFabricMat);
      bolsterR.position.set(0.20, 0.38, -0.025);
      backPivot.add(bolsterL, bolsterR);

      const rearShell = new THREE.Mesh(rearShellGeo, seatShellMat);
      rearShell.position.set(0, 0.35, 0.048);
      backPivot.add(rearShell);

      const tray = new THREE.Mesh(trayGeo, trayTableMat);
      tray.position.set(0, 0.25, 0.068);
      backPivot.add(tray);

      const trayLatch = new THREE.Mesh(latchKnobGeo, binLatchMat);
      trayLatch.position.set(0, 0.40, 0.072);
      backPivot.add(trayLatch);

      // Branded airline antimacassar headrest cover (front, top drape, AND rear!)
      const headrestFront = new THREE.Mesh(headrestFrontGeo, headrestMat);
      headrestFront.position.set(0, 0.58, -0.052);
      headrestFront.rotation.y = Math.PI;
      backPivot.add(headrestFront);

      const headrestTop = new THREE.Mesh(headrestTopGeo, headrestMat);
      headrestTop.position.set(0, 0.775, 0.0);
      headrestTop.rotation.x = -Math.PI / 2;
      backPivot.add(headrestTop);

      const headrestBack = new THREE.Mesh(headrestFrontGeo, headrestMat);
      headrestBack.position.set(0, 0.58, 0.074);
      backPivot.add(headrestBack);

      seatGroup.add(backPivot);

      // Brushed aluminum legs & contoured dark armrests
      const legL = new THREE.Mesh(legGeo, aluminumMat);
      legL.position.set(-0.18, 0.21, 0.08);
      const legR = new THREE.Mesh(legGeo, aluminumMat);
      legR.position.set(0.18, 0.21, 0.08);
      const armL = new THREE.Mesh(armGeo, armrestMat);
      armL.position.set(-0.23, 0.62, 0.01);
      const armR = new THREE.Mesh(armGeo, armrestMat);
      armR.position.set(0.23, 0.62, 0.01);
      seatGroup.add(legL, legR, armL, armR);

      // Populate rich cabin density (featured scenarios + natural passengers)
      const mapKey = `${r}-${c % 3}`;
      const featured = scenarioSeatMap.get(mapKey);
      const shouldPopulate = Boolean(featured) || (r + c) % 3 !== 1;

      if (shouldPopulate) {
        const seed = r * 7 + c * 3;
        const archetype = archetypes[seed % archetypes.length];
        const isFemale = archetype === 'hijab-elegant' || (archetype === 'modern-casual' && seed % 2 === 1);
        const faceIndex = isFemale
          ? [1, 3, 5][seed % 3]
          : [0, 2, 4][seed % 3];
        const faceMat = faceMats[faceIndex];
        const skinMat = skinMats[faceIndex];

        const attireColor =
          archetype === 'kaftan-kufi'
            ? kaftanPalette[seed % kaftanPalette.length]
            : archetype === 'executive-suit'
              ? blazerPalette[seed % blazerPalette.length]
              : archetype === 'hijab-elegant'
                ? hijabPalette[seed % hijabPalette.length]
                : casualPalette[seed % casualPalette.length];

        const attireMat = new THREE.MeshStandardMaterial({
          color: attireColor,
          roughness: 0.90,
          metalness: 0.0,
        });
        disposables.push(attireMat);

        const scenarioId: PassengerScenarioId = featured ? featured.scenario : 'multi';
        const deviceKind = featured ? featured.device : c % 3 === 0 ? 'laptop' : c % 3 === 1 ? 'tablet' : 'phone';

        // Lower Body: Hips + Seated Thighs + Lower Legs + Shoes
        const pelvis = new THREE.Mesh(pelvisGeo, archetype === 'kaftan-kufi' || archetype === 'hijab-elegant' ? attireMat : trouserDarkMat);
        pelvis.position.set(0, 0.53, 0.02);
        seatGroup.add(pelvis);

        const legClothMat = archetype === 'kaftan-kufi' || archetype === 'hijab-elegant' ? attireMat : trouserDarkMat;
        for (const side of [-1, 1]) {
          const thigh = new THREE.Mesh(thighGeo, legClothMat);
          thigh.position.set(side * 0.095, 0.54, -0.14);
          seatGroup.add(thigh);

          const shin = new THREE.Mesh(shinGeo, legClothMat);
          shin.position.set(side * 0.095, 0.30, -0.27);
          shin.rotation.x = 0.08;
          seatGroup.add(shin);

          const shoe = new THREE.Mesh(shoeGeo, shoeMat);
          shoe.position.set(side * 0.095, 0.04, -0.31);
          seatGroup.add(shoe);
        }

        // Upper Body Group (supports gentle breathing animation)
        const upperBodyGroup = new THREE.Group();
        const baseBodyY = 0.58;
        upperBodyGroup.position.set(0, baseBodyY, 0.04);

        const torso = new THREE.Mesh(torsoGeo, attireMat);
        torso.position.set(0, 0.19, 0);
        torso.scale.set(isFemale ? 0.94 : 1.06, 1, 0.78);
        upperBodyGroup.add(torso);

        const chest = new THREE.Mesh(chestPadGeo, attireMat);
        chest.position.set(0, 0.21, -0.025);
        chest.scale.set(isFemale ? 0.92 : 1.04, 1, 0.74);
        upperBodyGroup.add(chest);

        const shoulders = new THREE.Mesh(shoulderGeo, attireMat);
        shoulders.position.set(0, 0.355, 0);
        shoulders.scale.set(isFemale ? 0.90 : 1.04, 0.92, 0.88);
        upperBodyGroup.add(shoulders);

        const collar = new THREE.Mesh(collarGeo, archetype === 'executive-suit' ? whiteShirtMat : attireMat);
        collar.position.set(0, 0.395, -0.01);
        upperBodyGroup.add(collar);

        // Archetype-specific tailored front details
        if (archetype === 'executive-suit') {
          const shirtV = new THREE.Mesh(shirtVGeo, whiteShirtMat);
          shirtV.position.set(0, 0.285, -0.118);
          shirtV.rotation.y = Math.PI;
          upperBodyGroup.add(shirtV);

          const tie = new THREE.Mesh(tieGeo, tieMat);
          tie.position.set(0, 0.265, -0.123);
          tie.rotation.y = Math.PI;
          upperBodyGroup.add(tie);
        } else if (archetype === 'kaftan-kufi') {
          const placket = new THREE.Mesh(kaftanPlacketGeo, kaftanTrimMat);
          placket.position.set(0, 0.275, -0.110);
          upperBodyGroup.add(placket);
        }

        // Vector-Connected Articulated Arms (Shoulder -> Elbow -> Wrist -> Sculpted Hand)
        const armOffsetX = isFemale ? 0.160 : 0.178;
        for (const side of [-1, 1]) {
          const shoulderPt = new THREE.Vector3(side * armOffsetX, 0.34, -0.01);
          let elbowPt: THREE.Vector3;
          let wristPt: THREE.Vector3;

          if (deviceKind === 'laptop') {
            elbowPt = new THREE.Vector3(side * (armOffsetX + 0.01), 0.145, -0.09);
            wristPt = new THREE.Vector3(side * 0.085, 0.13, -0.235);
          } else if (deviceKind === 'tablet') {
            elbowPt = new THREE.Vector3(side * (armOffsetX + 0.005), 0.155, -0.11);
            wristPt = new THREE.Vector3(side * 0.115, 0.205, -0.275);
          } else if (side === 1) {
            // Hand holding smartphone cleanly up at comfortable reading height
            elbowPt = new THREE.Vector3(armOffsetX - 0.005, 0.15, -0.11);
            wristPt = new THREE.Vector3(0.068, 0.225, -0.268);
          } else {
            // Other arm relaxed cleanly along the seat armrest
            elbowPt = new THREE.Vector3(-armOffsetX - 0.015, 0.14, -0.06);
            wristPt = new THREE.Vector3(-armOffsetX - 0.015, 0.09, -0.21);
          }

          placeLimbSegment(upperBodyGroup, shoulderPt, elbowPt, attireMat, 1.05);
          const elbowJoint = new THREE.Mesh(elbowJointGeo, attireMat);
          elbowJoint.position.copy(elbowPt);
          upperBodyGroup.add(elbowJoint);

          placeLimbSegment(upperBodyGroup, elbowPt, wristPt, attireMat, 0.88);

          const hand = new THREE.Mesh(handGeo, skinMat);
          hand.position.copy(wristPt);
          hand.scale.set(0.84, 0.62, 1.18);
          upperBodyGroup.add(hand);
        }

        // Sculpted Neck + Lifelike Head Group (with Face Portrait, 3D Nose, Ears, Hair/Headwear)
        const neck = new THREE.Mesh(neckGeo, skinMat);
        neck.position.set(0, 0.44, -0.015);
        upperBodyGroup.add(neck);

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.545, -0.02);
        const baseHeadRotX = deviceKind === 'laptop' ? -0.15 : -0.11;
        const baseHeadRotY = ((seed % 5) - 2) * 0.04;
        headGroup.rotation.set(baseHeadRotX, baseHeadRotY, 0);

        const head = new THREE.Mesh(headGeo, faceMat);
        // Natural anatomical oval cranium proportions; +PI/2 aims u=0.5 face straight toward -Z
        head.scale.set(0.86, 1.08, 0.94);
        head.rotation.y = Math.PI / 2;
        headGroup.add(head);

        // Subtle 3D sculpted nose bridge & tip for realistic facial profile & lighting
        const nose = new THREE.Mesh(noseGeo, skinMat);
        nose.position.set(0, -0.006, -0.095);
        nose.rotation.x = -Math.PI * 0.42;
        nose.scale.set(0.85, 0.85, 0.72);
        headGroup.add(nose);

        // Left & Right Ears (visible unless covered by hijab)
        if (archetype !== 'hijab-elegant') {
          const earL = new THREE.Mesh(earGeo, skinMat);
          earL.position.set(-0.086, -0.005, 0.004);
          earL.scale.set(0.55, 1.12, 0.78);
          const earR = new THREE.Mesh(earGeo, skinMat);
          earR.position.set(0.086, -0.005, 0.004);
          earR.scale.set(0.55, 1.12, 0.78);
          headGroup.add(earL, earR);
        }

        // Authentic Headwear & Hairstyles
        if (archetype === 'kaftan-kufi') {
          const kufi = new THREE.Mesh(kufiCapGeo, kufiMats[seed % kufiMats.length]);
          kufi.scale.set(0.92, 1.0, 0.96);
          kufi.position.set(0, 0.068, 0.006);
          kufi.rotation.x = 0.10;
          headGroup.add(kufi);
        } else if (archetype === 'hijab-elegant') {
          const hijabMat = new THREE.MeshStandardMaterial({
            color: hijabPalette[(seed + 2) % hijabPalette.length],
            roughness: 0.92,
            metalness: 0.0,
          });
          disposables.push(hijabMat);

          // Positive X rotation tilts hood BACKWARD toward +Z so front face is 100% open & cleanly framed
          const hood = new THREE.Mesh(hijabHoodGeo, hijabMat);
          hood.scale.set(0.95, 1.06, 1.02);
          hood.position.set(0, 0.012, 0.022);
          hood.rotation.x = 0.92;
          headGroup.add(hood);

          // Soft neck/under-chin hijab wrap + graceful draped shoulder shawl
          const neckWrap = new THREE.Mesh(hijabNeckWrapGeo, hijabMat);
          neckWrap.position.set(0, 0.435, -0.005);
          upperBodyGroup.add(neckWrap);

          const shawl = new THREE.Mesh(hijabShawlGeo, hijabMat);
          shawl.position.set(0, 0.285, 0.005);
          shawl.scale.set(1.06, 1.0, 0.78);
          upperBodyGroup.add(shawl);
        } else if (isFemale) {
          const hairCap = new THREE.Mesh(hairFadeGeo, hairMat);
          hairCap.scale.set(0.90, 1.08, 0.98);
          hairCap.position.set(0, 0.012, 0.014);
          hairCap.rotation.x = 0.34;
          headGroup.add(hairCap);

          const bun = new THREE.Mesh(hairBunGeo, hairMat);
          bun.position.set(0, 0.055, 0.086);
          headGroup.add(bun);
        } else {
          const fade = new THREE.Mesh(hairFadeGeo, hairMat);
          fade.scale.set(0.89, 1.06, 0.96);
          fade.position.set(0, 0.010, 0.012);
          fade.rotation.x = 0.32;
          headGroup.add(fade);
        }

        // Sleek Modern Metallic Eyeglasses
        if (archetype === 'executive-suit' || (archetype === 'kaftan-kufi' && seed % 2 === 0)) {
          const rimL = new THREE.Mesh(glassesRimGeo, glassesFrameMat);
          rimL.position.set(-0.029, 0.005, -0.093);
          rimL.scale.set(1.12, 0.86, 1);
          const rimR = new THREE.Mesh(glassesRimGeo, glassesFrameMat);
          rimR.position.set(0.029, 0.005, -0.093);
          rimR.scale.set(1.12, 0.86, 1);
          const bridge = new THREE.Mesh(glassesBridgeGeo, glassesFrameMat);
          bridge.position.set(0, 0.007, -0.095);
          headGroup.add(rimL, rimR, bridge);
        }

        // Sleek Wireless Over-Ear Headphones for streaming/video-call travelers
        if ((scenarioId === 'streaming' || scenarioId === 'videocall') && archetype !== 'hijab-elegant') {
          const band = new THREE.Mesh(hpBandGeo, headphoneMat);
          band.position.set(0, 0.016, 0);
          const cupL = new THREE.Mesh(hpCupGeo, headphoneMat);
          cupL.position.set(-0.096, -0.002, 0);
          const cupR = new THREE.Mesh(hpCupGeo, headphoneMat);
          cupR.position.set(0.096, -0.002, 0);
          headGroup.add(band, cupL, cupR);
        }

        upperBodyGroup.add(headGroup);
        seatGroup.add(upperBodyGroup);

        // Passenger Connected Device & Glowing Live App Screen
        const texKey =
          scenarioId === 'streaming'
            ? 'streaming'
            : scenarioId === 'videocall'
              ? 'videocall'
              : scenarioId === 'productivity'
                ? 'productivity'
                : 'browsing';

        const screenAccentHex =
          scenarioId === 'streaming'
            ? 0xf59e0b
            : scenarioId === 'videocall'
              ? 0x34d399
              : scenarioId === 'productivity'
                ? 0x818cf8
                : 0x38bdf8;

        const displayMat = new THREE.MeshBasicMaterial({
          map: screenTextures[texKey],
        });
        disposables.push(displayMat);

        const deviceWorldPos = new THREE.Vector3(sx, 0.78, rz - 0.28);

        if (deviceKind === 'laptop') {
          // Deployed horizontal tray surface supporting laptop cleanly
          const lapTray = new THREE.Mesh(deployedTrayGeo, trayTableMat);
          lapTray.position.set(0, 0.672, -0.25);
          seatGroup.add(lapTray);

          const base = new THREE.Mesh(laptopBaseGeo, deviceChassisMat);
          base.position.set(0, 0.688, -0.24);
          const lid = new THREE.Mesh(laptopLidGeo, deviceChassisMat);
          lid.position.set(0, 0.778, -0.325);
          lid.rotation.x = -0.24;
          const display = new THREE.Mesh(laptopDisplayGeo, displayMat);
          display.position.set(0, 0.778, -0.317);
          display.rotation.x = -0.24;
          display.userData = { interactiveType: 'passenger', scenarioId };
          lid.userData = { interactiveType: 'passenger', scenarioId };
          seatGroup.add(base, lid, display);
          interactiveTargets.push(display, lid);
        } else if (deviceKind === 'tablet') {
          const tab = new THREE.Mesh(tabletBodyGeo, deviceChassisMat);
          tab.position.set(0, 0.79, -0.265);
          tab.rotation.x = -0.36;
          const disp = new THREE.Mesh(tabletDisplayGeo, displayMat);
          disp.position.set(0, 0.793, -0.257);
          disp.rotation.x = -0.36;
          disp.userData = { interactiveType: 'passenger', scenarioId };
          seatGroup.add(tab, disp);
          interactiveTargets.push(disp);
        } else {
          const phone = new THREE.Mesh(phoneBodyGeo, deviceChassisMat);
          phone.position.set(0.055, 0.815, -0.245);
          phone.rotation.x = -0.42;
          const disp = new THREE.Mesh(phoneDisplayGeo, displayMat);
          disp.position.set(0.055, 0.818, -0.237);
          disp.rotation.x = -0.42;
          disp.userData = { interactiveType: 'passenger', scenarioId };
          seatGroup.add(phone, disp);
          interactiveTargets.push(disp);
        }

        // Connect passenger device softly to nearest overhead Wi-Fi Access Point
        let nearestAp = apPositions[1];
        let minDist = Infinity;
        for (const ap of apPositions) {
          const d = ap.distanceTo(deviceWorldPos);
          if (d < minDist) {
            minDist = d;
            nearestAp = ap;
          }
        }

        const tetherMat = new THREE.LineBasicMaterial({
          color: screenAccentHex,
          transparent: true,
          opacity: 0.24,
        });
        const tetherGeo = new THREE.BufferGeometry().setFromPoints([nearestAp, deviceWorldPos]);
        const tetherLine = new THREE.Line(tetherGeo, tetherMat);
        root.add(tetherLine);

        const ringMat = new THREE.MeshBasicMaterial({
          color: screenAccentHex,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        });
        const highlightRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 24), ringMat);
        highlightRing.rotation.x = -Math.PI / 2;
        highlightRing.position.set(sx, 0.72, rz - 0.26);
        highlightRing.visible = false;
        root.add(highlightRing);

        disposables.push(tetherGeo, tetherMat, ringMat);
        passengers.push({
          scenario: scenarioId,
          devicePos: deviceWorldPos,
          apPos: nearestAp,
          tetherLine,
          tetherMat,
          highlightRing,
          headGroup,
          upperBodyGroup,
          baseHeadRotX,
          baseHeadRotY,
          baseBodyY,
          phase: seed * 0.73,
        });
      }

      root.add(seatGroup);
    }
  }

  // Soft Warm Golden Cabin Interior Lighting (rich 3D shading without blowing out ivory panels)
  const cabinLight1 = new THREE.PointLight(0xffebd2, 1.85, 13, 1.4);
  cabinLight1.position.set(0, cabinHeight - 0.30, -3.6);
  const cabinLight2 = new THREE.PointLight(0xffebd2, 1.85, 13, 1.4);
  cabinLight2.position.set(0, cabinHeight - 0.30, 0.2);
  const cabinLight3 = new THREE.PointLight(0xffebd2, 1.75, 13, 1.4);
  cabinLight3.position.set(0, cabinHeight - 0.30, 4.1);
  root.add(cabinLight1, cabinLight2, cabinLight3);

  const update = (
    simTimeSec: number,
    activeScenario: PassengerScenarioId,
    visible: boolean,
    antennaPlacement: AntennaPlacementMode = 'window-array',
  ) => {
    root.visible = visible;
    if (!visible) return;

    interiorWindowStarlinksGroup.visible = antennaPlacement === 'window-array';

    apHalos.forEach((halo, idx) => {
      const wave = (simTimeSec * 0.65 + idx * 0.33) % 1;
      halo.scale.setScalar(0.8 + wave * 1.35);
    });

    passengers.forEach((p, idx) => {
      const isHighlighted = activeScenario === 'multi' || p.scenario === activeScenario;
      p.tetherMat.opacity = isHighlighted ? 0.58 + Math.sin(simTimeSec * 4 + idx) * 0.16 : 0.08;
      p.highlightRing.visible = isHighlighted;
      if (isHighlighted) {
        const s = 1 + Math.sin(simTimeSec * 3.5 + idx) * 0.14;
        p.highlightRing.scale.setScalar(s);
      }

      // Subtle lifelike breathing & attentive head motion
      p.upperBodyGroup.position.y = p.baseBodyY + Math.sin(simTimeSec * 1.7 + p.phase) * 0.0045;
      p.headGroup.rotation.x = p.baseHeadRotX + Math.sin(simTimeSec * 1.1 + p.phase) * 0.032;
      p.headGroup.rotation.y = p.baseHeadRotY + Math.sin(simTimeSec * 0.65 + p.phase * 1.4) * 0.055;
    });
  };

  return {
    root,
    interactiveTargets,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
