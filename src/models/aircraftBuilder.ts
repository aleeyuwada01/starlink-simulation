import * as THREE from 'three';
import { AIRLINES, type AirlineId } from '../config/airlines';
import {
  createAeroPanelBumpTexture,
  createFuselageLiveryTexture,
  createPhasedArrayGridTexture,
  createTailFinTexture,
  createWingSurfaceTexture,
} from './liveryTextures';

export interface WindowStarlinkUnit {
  station: 'pilot' | 'cabin' | 'toilet';
  side: 1 | -1; // +1 Starboard (+Z), -1 Port (-Z)
  group: THREE.Group;
  bracketMesh: THREE.Object3D;
  panelMesh: THREE.Object3D;
  shroudMesh: THREE.Object3D;
  highlightRing: THREE.Mesh;
  anchor: THREE.Object3D;
}

export interface AircraftRig {
  root: THREE.Group;
  fuselageMaterials: THREE.MeshPhysicalMaterial[];
  engineFans: THREE.Object3D[];
  strobeMaterials: THREE.MeshBasicMaterial[];
  contrailMaterials: THREE.ShaderMaterial[];
  antennaGroup: THREE.Group;
  radomeMesh: THREE.Object3D;
  arrayMesh: THREE.Object3D;
  cablingMesh: THREE.Object3D;
  roofHighlightRing: THREE.Mesh;
  antennaWorldAnchor: THREE.Object3D;
  windowAntennaGroup: THREE.Group;
  windowStarlinkUnits: WindowStarlinkUnit[];
  networkGroup: THREE.Group;
  roofBackboneGroup: THREE.Group;
  windowBackboneGroup: THREE.Group;
  packetMesh: THREE.InstancedMesh;
  packetPaths: THREE.CatmullRomCurve3[];
  wifiRings: THREE.Mesh[];
  interactiveTargets: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Generates a true sculpted, cambered NACA-style lofted airfoil wing BufferGeometry
 * with native right-handed outward normals for either starboard (+1) or port (-1) side.
 */
function createAirfoilWingGeometry(
  span: number,
  rootChord: number,
  tipChord: number,
  sweepBack: number,
  dihedralAngle: number,
  rootThicknessRatio: number,
  tipThicknessRatio: number,
  side: 1 | -1,
): THREE.BufferGeometry {
  const spanSegs = 12;
  const profileSegs = 24; // Closed loop around airfoil: TE -> upper -> LE -> lower -> TE

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Precompute normalized NACA 2412-inspired airfoil section points (x in [0,1] from LE to TE)
  const sectionX: number[] = [];
  const sectionY: number[] = [];
  for (let p = 0; p <= profileSegs; p++) {
    const theta = (p / profileSegs) * Math.PI * 2; // 0 = TE, PI = LE, 2PI = TE
    const xc = 0.5 * (1 + Math.cos(theta)); // 1 at TE -> 0 at LE -> 1 at TE
    // Thickness distribution
    const yt =
      5 *
      (0.2969 * Math.sqrt(Math.max(0.00001, xc)) -
        0.126 * xc -
        0.3516 * xc * xc +
        0.2843 * xc * xc * xc -
        0.1015 * xc * xc * xc * xc);
    // Subtle positive camber for realistic commercial wing lift contour
    const yc = xc < 0.4 ? 0.024 * (2 * 0.4 * xc - xc * xc) / (0.4 * 0.4) : 0.024 * ((1 - 2 * 0.4) + 2 * 0.4 * xc - xc * xc) / (0.6 * 0.6);
    const isUpper = theta <= Math.PI;
    const yNorm = isUpper ? yc + yt : yc - yt * 0.85;
    sectionX.push(xc);
    sectionY.push(yNorm);
  }

  for (let s = 0; s <= spanSegs; s++) {
    const t = s / spanSegs; // 0 at root, 1 at tip
    // Slight wing-root crank (Yehudi fillet) on inner 32% of span for authentic airliner silhouette
    const rootCrank = t < 0.32 ? (1 - t / 0.32) * 0.14 * rootChord : 0;
    const chord = THREE.MathUtils.lerp(rootChord, tipChord, t) + rootCrank;
    const thicknessRatio = THREE.MathUtils.lerp(rootThicknessRatio, tipThicknessRatio, t);
    const zPos = side * t * span;
    const yOffset = Math.tan(dihedralAngle) * (t * span);
    const leX = rootChord * 0.48 - t * sweepBack;
    // Slight washout twist toward wingtip
    const twist = -t * 0.035;
    const cosTw = Math.cos(twist);
    const sinTw = Math.sin(twist);

    for (let p = 0; p <= profileSegs; p++) {
      const xc = sectionX[p];
      const localX = -xc * chord; // LE at 0, TE at -chord
      const localY = sectionY[p] * chord * thicknessRatio;

      const rx = localX * cosTw - localY * sinTw;
      const ry = localX * sinTw + localY * cosTw;

      positions.push(leX + rx, yOffset + ry, zPos);
      // U maps chord (0=LE, 1=TE) so wing leading edge metal strip aligns cleanly
      uvs.push(xc, t);
    }
  }

  const ringVerts = profileSegs + 1;
  for (let s = 0; s < spanSegs; s++) {
    for (let p = 0; p < profileSegs; p++) {
      const a = s * ringVerts + p;
      const b = (s + 1) * ringVerts + p;
      const c = (s + 1) * ringVerts + (p + 1);
      const d = s * ringVerts + (p + 1);
      if (side === 1) {
        indices.push(a, d, b, b, d, c);
      } else {
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  // Cap the wingtip cleanly
  const tipCenterIdx = positions.length / 3;
  const tipLeX = rootChord * 0.48 - sweepBack;
  const tipY = Math.tan(dihedralAngle) * span;
  const tipZ = side * span;
  positions.push(tipLeX - tipChord * 0.45, tipY, tipZ);
  uvs.push(0.5, 1);
  const tipStart = spanSegs * ringVerts;
  for (let p = 0; p < profileSegs; p++) {
    const v1 = tipStart + p;
    const v2 = tipStart + p + 1;
    if (side === 1) {
      indices.push(tipCenterIdx, v1, v2);
    } else {
      indices.push(tipCenterIdx, v2, v1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a swept blended winglet with smooth aerodynamic profile.
 */
function createBlendedWingletGeometry(
  height: number,
  rootChord: number,
  tipChord: number,
  sweep: number,
  cantOut: number,
  side: 1 | -1,
): THREE.BufferGeometry {
  const segs = 10;
  const prof = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    const chord = THREE.MathUtils.lerp(rootChord, tipChord, t);
    const thick = chord * THREE.MathUtils.lerp(0.11, 0.06, t);
    // Smooth blended elbow transition at base
    const curve = Math.pow(t, 0.85);
    const yPos = curve * height;
    const zPos = side * (Math.pow(t, 1.35) * cantOut);
    const leX = -t * sweep;

    for (let p = 0; p <= prof; p++) {
      const ang = (p / prof) * Math.PI * 2;
      const xc = 0.5 * (1 + Math.cos(ang));
      const zt = Math.sin(ang) * 0.5 * thick * (1 - xc * 0.35);
      positions.push(leX - xc * chord, yPos, zPos + zt);
      uvs.push(xc, t);
    }
  }

  const ring = prof + 1;
  for (let s = 0; s < segs; s++) {
    for (let p = 0; p < prof; p++) {
      const a = s * ring + p;
      const b = (s + 1) * ring + p;
      const c = (s + 1) * ring + (p + 1);
      const d = s * ring + (p + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an airfoil-section vertical stabilizer tail fin with normalized planar UVs
 * so the airline tail livery & emblem map crisply across both sides.
 */
function createTailFinGeometry(
  height: number,
  rootChord: number,
  tipChord: number,
  sweep: number,
): THREE.BufferGeometry {
  const segsY = 10;
  const prof = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let minX = Infinity;
  let maxX = -Infinity;

  for (let s = 0; s <= segsY; s++) {
    const t = s / segsY;
    const chord = THREE.MathUtils.lerp(rootChord, tipChord, t);
    const thick = chord * THREE.MathUtils.lerp(0.11, 0.065, t);
    const y = t * height;
    const leX = rootChord * 0.42 - t * sweep;

    for (let p = 0; p <= prof; p++) {
      const ang = (p / prof) * Math.PI * 2;
      const xc = 0.5 * (1 + Math.cos(ang));
      const px = leX - xc * chord;
      // Symmetric NACA 0010-like airfoil thickness
      const halfT =
        thick *
        Math.sin(ang) *
        (0.55 * Math.sqrt(Math.max(0.0001, xc)) * (1 - xc * 0.55) + 0.14);
      positions.push(px, y, halfT);
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      uvs.push(px, t);
    }
  }

  // Normalize planar UVs to [0, 1]
  const rangeX = Math.max(0.001, maxX - minX);
  for (let i = 0; i < uvs.length; i += 2) {
    uvs[i] = (uvs[i] - minX) / rangeX;
  }

  const ring = prof + 1;
  for (let s = 0; s < segsY; s++) {
    for (let p = 0; p < prof; p++) {
      const a = s * ring + p;
      const b = (s + 1) * ring + p;
      const c = (s + 1) * ring + (p + 1);
      const d = s * ring + (p + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // Cap top tip
  const topStart = segsY * ring;
  const tipCenterIdx = positions.length / 3;
  const topLe = rootChord * 0.42 - sweep;
  positions.push(topLe - tipChord * 0.5, height, 0);
  uvs.push(0.5, 1);
  for (let p = 0; p < prof; p++) {
    indices.push(tipCenterIdx, topStart + p + 1, topStart + p);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lightweight feathered jet contrail plume using a soft GLSL noise fade.
 */
function createContrailPlume(length: number, radius: number): {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  geometry: THREE.PlaneGeometry;
} {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(length, radius * 2.4, 1, 1);
  geometry.translate(-length * 0.5, 0, 0);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        // vUv.x = 1.0 at engine exhaust, 0.0 far aft
        float distFromEng = 1.0 - vUv.x;
        // Expand width smoothly as plume diffuses aft
        float spread = mix(0.14, 0.48, pow(distFromEng, 0.7));
        float radial = abs(vUv.y - 0.5) / spread;
        float core = exp(-radial * radial * 2.6);
        // Subtle turbulence ripple
        float wave = 0.85 + 0.15 * sin(distFromEng * 18.0 - uTime * 9.0 + vUv.y * 6.0);
        // Soft start right behind nozzle & graceful fade aft
        float longitudinal = smoothstep(0.0, 0.07, distFromEng) * smoothstep(1.0, 0.12, distFromEng);
        float alpha = core * longitudinal * wave * 0.24;
        vec3 col = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.98, 0.94), 0.35);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const planeH = new THREE.Mesh(geometry, material);
  const planeV = new THREE.Mesh(geometry, material);
  planeV.rotation.x = Math.PI / 2;
  group.add(planeH, planeV);

  return { group, material, geometry };
}

function buildTurbofanEngine(
  nacelleMat: THREE.Material,
  chromeMat: THREE.Material,
  darkMetalMat: THREE.Material,
  titaniumMat: THREE.Material,
  scale: number,
  isRegional: boolean,
): {
  group: THREE.Group;
  fan: THREE.Object3D;
  contrailMat: THREE.ShaderMaterial;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const localDisposables: Array<{ dispose: () => void }> = [];

  // Sculpted outer cowling with realistic aerodynamic taper
  const cowlPoints = [
    new THREE.Vector2(0.39 * scale, -1.24 * scale),
    new THREE.Vector2(0.55 * scale, -0.78 * scale),
    new THREE.Vector2(0.63 * scale, -0.1 * scale),
    new THREE.Vector2(0.61 * scale, 0.62 * scale),
    new THREE.Vector2(0.54 * scale, 0.96 * scale),
    new THREE.Vector2(0.47 * scale, 1.08 * scale),
  ];
  const cowlGeo = new THREE.LatheGeometry(cowlPoints, 32);
  cowlGeo.rotateZ(-Math.PI / 2);
  const cowl = new THREE.Mesh(cowlGeo, nacelleMat);
  cowl.castShadow = true;
  cowl.receiveShadow = true;
  group.add(cowl);
  localDisposables.push(cowlGeo);

  // Polished metallic chrome intake lip ring
  const lipGeo = new THREE.TorusGeometry(0.515 * scale, 0.062 * scale, 14, 32);
  lipGeo.rotateY(Math.PI / 2);
  const lip = new THREE.Mesh(lipGeo, chromeMat);
  lip.position.x = 1.03 * scale;
  group.add(lip);
  localDisposables.push(lipGeo);

  // Deep acoustic dark intake barrel
  const innerGeo = new THREE.CylinderGeometry(0.475 * scale, 0.44 * scale, 0.88 * scale, 28, 1, true);
  innerGeo.rotateZ(-Math.PI / 2);
  const innerMat = (darkMetalMat as THREE.MeshStandardMaterial).clone();
  innerMat.side = THREE.DoubleSide;
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.position.x = 0.56 * scale;
  group.add(inner);
  localDisposables.push(innerGeo, innerMat);

  // Dark backplate behind fan blades so light never leaks through
  const backDiskGeo = new THREE.CircleGeometry(0.45 * scale, 24);
  backDiskGeo.rotateY(Math.PI / 2);
  const backDisk = new THREE.Mesh(backDiskGeo, darkMetalMat);
  backDisk.position.x = 0.34 * scale;
  group.add(backDisk);
  localDisposables.push(backDiskGeo);

  // Spinning high-bypass turbofan hub + 16 twisted titanium fan blades + white spinner spiral ring
  const fan = new THREE.Group();
  fan.position.x = 0.72 * scale;
  const spinnerGeo = new THREE.ConeGeometry(0.145 * scale, 0.36 * scale, 20);
  const spinner = new THREE.Mesh(spinnerGeo, darkMetalMat);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.x = 0.14 * scale;
  fan.add(spinner);

  const spiralRingGeo = new THREE.TorusGeometry(0.075 * scale, 0.012 * scale, 8, 18);
  spiralRingGeo.rotateY(Math.PI / 2);
  const spiralMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const spiralRing = new THREE.Mesh(spiralRingGeo, spiralMat);
  spiralRing.position.x = 0.16 * scale;
  fan.add(spiralRing);

  const bladeGeo = new THREE.BoxGeometry(0.04 * scale, 0.42 * scale, 0.105 * scale);
  for (let i = 0; i < 16; i++) {
    const blade = new THREE.Mesh(bladeGeo, titaniumMat);
    const angle = (i / 16) * Math.PI * 2;
    blade.position.y = Math.cos(angle) * 0.23 * scale;
    blade.position.z = Math.sin(angle) * 0.23 * scale;
    blade.rotation.x = angle;
    blade.rotation.y = 0.42;
    fan.add(blade);
  }
  group.add(fan);
  localDisposables.push(spinnerGeo, spiralRingGeo, spiralMat, bladeGeo);

  // Titanium hot-section exhaust nozzle & sculpted exhaust cone plug
  const exhaustGeo = new THREE.CylinderGeometry(0.27 * scale, 0.4 * scale, 0.72 * scale, 26);
  exhaustGeo.rotateZ(-Math.PI / 2);
  const exhaust = new THREE.Mesh(exhaustGeo, titaniumMat);
  exhaust.position.x = -1.32 * scale;
  group.add(exhaust);

  const plugGeo = new THREE.ConeGeometry(0.17 * scale, 0.52 * scale, 18);
  plugGeo.rotateZ(Math.PI / 2);
  const plug = new THREE.Mesh(plugGeo, darkMetalMat);
  plug.position.x = -1.72 * scale;
  group.add(plug);
  localDisposables.push(exhaustGeo, plugGeo);

  // High-altitude jet condensation contrail plume streaming aft
  const contrail = createContrailPlume(isRegional ? 18 : 22, isRegional ? 0.55 : 0.72);
  contrail.group.position.set(-1.95 * scale, 0, 0);
  group.add(contrail.group);
  localDisposables.push(contrail.geometry, contrail.material);

  return { group, fan, contrailMat: contrail.material, disposables: localDisposables };
}

export function buildAircraftRig(airlineId: AirlineId, maxAnisotropy: number): AircraftRig {
  const config = AIRLINES[airlineId];
  const isRegional = config.aircraft.airframeType === 'regional-t-tail';

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const fuselageMaterials: THREE.MeshPhysicalMaterial[] = [];
  const engineFans: THREE.Object3D[] = [];
  const strobeMaterials: THREE.MeshBasicMaterial[] = [];
  const contrailMaterials: THREE.ShaderMaterial[] = [];
  const interactiveTargets: THREE.Object3D[] = [];

  const fuselageTex = createFuselageLiveryTexture(airlineId, maxAnisotropy);
  const wingTex = createWingSurfaceTexture(maxAnisotropy);
  const tailTex = createTailFinTexture(airlineId, maxAnisotropy);
  const bumpTex = createAeroPanelBumpTexture();
  const arrayTex = createPhasedArrayGridTexture(maxAnisotropy);
  disposables.push(fuselageTex, wingTex, tailTex, bumpTex, arrayTex);

  // Calibrated aerospace PBR materials (balanced albedo & envMapIntensity for crisp 3D cylindrical form)
  const fuselageMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: fuselageTex,
    bumpMap: bumpTex,
    bumpScale: 0.008,
    roughness: 0.25,
    metalness: 0.16,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.72,
    transparent: false,
    opacity: 1,
  });
  const noseTailMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ecf4,
    bumpMap: bumpTex,
    bumpScale: 0.0045,
    roughness: 0.25,
    metalness: 0.16,
    clearcoat: 0.80,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.72,
    transparent: false,
    opacity: 1,
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(config.colors.bellyColor),
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.6,
    clearcoatRoughness: 0.18,
  });
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: wingTex,
    bumpMap: bumpTex,
    bumpScale: 0.005,
    roughness: 0.32,
    metalness: 0.28,
    clearcoat: 0.35,
    clearcoatRoughness: 0.24,
  });
  const wingletMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(config.colors.tailPrimary),
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const tailMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tailTex,
    bumpMap: bumpTex,
    bumpScale: 0.004,
    roughness: 0.26,
    metalness: 0.14,
    clearcoat: 0.62,
    clearcoatRoughness: 0.16,
  });
  const engineNacelleMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(config.colors.engineColor),
    roughness: 0.24,
    metalness: 0.2,
    clearcoat: 0.68,
    clearcoatRoughness: 0.14,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xecf2f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    metalness: 0.88,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.42,
    metalness: 0.82,
  });
  const cockpitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x060e1c,
    roughness: 0.05,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
  });
  const radomeSeamMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.5,
    metalness: 0.35,
  });

  fuselageMaterials.push(fuselageMat, noseTailMat);
  disposables.push(
    fuselageMat,
    noseTailMat,
    bellyMat,
    wingMat,
    wingletMat,
    tailMat,
    engineNacelleMat,
    chromeMat,
    titaniumMat,
    darkMetalMat,
    cockpitGlassMat,
    radomeSeamMat,
  );

  // Dimensions tuned accurately for ERJ-145 Regional vs Boeing 737-300 Narrowbody
  const fuselageRadius = isRegional ? 0.92 : 1.32;
  const cabinLength = isRegional ? 11.4 : 12.6;
  const noseLength = isRegional ? 3.35 : 3.15;
  const tailConeLength = isRegional ? 3.9 : 4.2;

  // 1. Primary Cabin Fuselage Cylinder (48 radial segments for mirror-smooth specular reflections)
  const cylGeo = new THREE.CylinderGeometry(fuselageRadius, fuselageRadius, cabinLength, 48, 1, true);
  cylGeo.rotateZ(-Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cylGeo, fuselageMat);
  cabinMesh.castShadow = true;
  cabinMesh.receiveShadow = true;
  cabinMesh.userData = { interactiveType: 'install', componentId: 'fuselage' };
  root.add(cabinMesh);
  disposables.push(cylGeo);

  // 2. Sculpted Aerodynamic Commercial Nose Cone (LatheGeometry with realistic nose radome profile)
  const nosePts: THREE.Vector2[] = [];
  const noseSteps = 22;
  for (let i = 0; i <= noseSteps; i++) {
    const t = i / noseSteps; // 0 at cabin join, 1 at tip
    const r = fuselageRadius * Math.pow(1 - Math.pow(t, isRegional ? 1.85 : 2.05), isRegional ? 0.60 : 0.52);
    const y = t * noseLength;
    nosePts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const noseGeo = new THREE.LatheGeometry(nosePts, 42);
  noseGeo.rotateZ(-Math.PI / 2);
  const noseMesh = new THREE.Mesh(noseGeo, noseTailMat);
  noseMesh.position.x = cabinLength / 2;
  noseMesh.castShadow = true;
  noseMesh.receiveShadow = true;
  root.add(noseMesh);
  disposables.push(noseGeo);

  // Weather-radar nose radome hinge seam ring
  const radomeT = 0.72;
  const radomeRingR = fuselageRadius * Math.pow(1 - Math.pow(radomeT, isRegional ? 1.85 : 2.05), isRegional ? 0.60 : 0.52);
  const noseSeamGeo = new THREE.TorusGeometry(radomeRingR + 0.004, 0.009, 8, 36);
  noseSeamGeo.rotateY(Math.PI / 2);
  const noseSeam = new THREE.Mesh(noseSeamGeo, radomeSeamMat);
  noseSeam.position.set(cabinLength / 2 + noseLength * radomeT, 0, 0);
  root.add(noseSeam);
  disposables.push(noseSeamGeo);

  // 3. Tapered Aft Tail Cone + Metallic APU Exhaust Sleeve
  const tailPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    // Slight realistic upward sweep feel via tapered profile
    const r = fuselageRadius * Math.pow(1 - t * 0.86, 0.92);
    tailPts.push(new THREE.Vector2(Math.max(0.11, r), t * tailConeLength));
  }
  const tailConeGeo = new THREE.LatheGeometry(tailPts, 42);
  tailConeGeo.rotateZ(Math.PI / 2);
  const tailConeMesh = new THREE.Mesh(tailConeGeo, noseTailMat);
  tailConeMesh.position.x = -cabinLength / 2;
  tailConeMesh.castShadow = true;
  tailConeMesh.receiveShadow = true;
  root.add(tailConeMesh);

  const apuGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.34, 20);
  apuGeo.rotateZ(Math.PI / 2);
  const apuMesh = new THREE.Mesh(apuGeo, titaniumMat);
  apuMesh.position.set(-cabinLength / 2 - tailConeLength - 0.1, 0.02, 0);
  root.add(apuMesh);
  disposables.push(tailConeGeo, apuGeo);

  // 4. Mathematically Conformal 6-Pane Commercial Flight-Deck Cockpit Windshield (Flush to Exact Nose Surface)
  const cockpitGroup = new THREE.Group();
  const noseExp = isRegional ? 1.85 : 2.05;
  const nosePow = isRegional ? 0.60 : 0.52;
  const noseRadiusAt = (t: number) => fuselageRadius * Math.pow(Math.max(0.0001, 1 - Math.pow(t, noseExp)), nosePow);

  // Build 6 distinct wrap-around glass panes mapped precisely onto the nose lathe coordinates
  const paneAngles: Array<[number, number, number, number]> = [
    // [phiStart, phiEnd, tFront, tBack] where phi=0 is top crown (+Y), positive is starboard (+Z), negative is port (-Z)
    // Note: cockpit windows sit around azimuth +-0.03 to +-0.98 rad from upper centerline (lower down on sides)
    [0.035, 0.34, 0.37, 0.17],   // Starboard main windshield
    [-0.34, -0.035, 0.37, 0.17], // Port main windshield
    [0.39, 0.68, 0.33, 0.14],    // Starboard quarter pane
    [-0.68, -0.39, 0.33, 0.14],  // Port quarter pane
    [0.73, 1.02, 0.29, 0.12],    // Starboard side flight-deck window
    [-1.02, -0.73, 0.29, 0.12],  // Port side flight-deck window
  ];

  const makeConformalPane = (a0: number, a1: number, tFront: number, tBack: number, lift: number) => {
    const segU = 6;
    const segV = 4;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let iv = 0; iv <= segV; iv++) {
      const vt = iv / segV;
      const t = THREE.MathUtils.lerp(tBack, tFront, vt);
      const r = noseRadiusAt(t) + lift;
      const x = cabinLength / 2 + t * noseLength;
      // Subtle aerodynamic taper along front edge of cockpit windows
      const edgeTaper = 1 - vt * 0.04;
      for (let iu = 0; iu <= segU; iu++) {
        const ut = iu / segU;
        const ang = THREE.MathUtils.lerp(a0, a1, ut) * edgeTaper;
        // Shift slightly below pure crown so windows sit realistically at eye level on upper nose
        const y = Math.cos(ang) * r * 0.92 + fuselageRadius * 0.04;
        const z = Math.sin(ang) * r;
        pos.push(x, y, z);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = (iv + 1) * stride + iu;
        const c = (iv + 1) * stride + iu + 1;
        const d = iv * stride + iu + 1;
        idx.push(a, b, d, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const cockpitGlassDouble = cockpitGlassMat.clone();
  cockpitGlassDouble.side = THREE.DoubleSide;
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  disposables.push(cockpitGlassDouble, darkFrameMat);

  for (const [a0, a1, tf, tb] of paneAngles) {
    // Subtle dark rubber gasket surround slightly wider than glass
    const padA = 0.016;
    const padT = 0.012;
    const gasketGeo = makeConformalPane(
      a0 > 0 ? a0 - padA : a0 - padA,
      a1 > 0 ? a1 + padA : a1 + padA,
      tf + padT,
      tb - padT,
      0.011,
    );
    const gasketMesh = new THREE.Mesh(gasketGeo, darkFrameMat);
    cockpitGroup.add(gasketMesh);
    disposables.push(gasketGeo);

    const glassGeo = makeConformalPane(a0, a1, tf, tb, 0.018);
    const glassMesh = new THREE.Mesh(glassGeo, cockpitGlassDouble);
    cockpitGroup.add(glassMesh);
    disposables.push(glassGeo);
  }
  root.add(cockpitGroup);

  // 5. Sculpted Wing-Body Belly Fairing + Belly VHF Blade Antenna
  const fairingGeo = new THREE.CapsuleGeometry(fuselageRadius * 0.74, isRegional ? 3.5 : 4.5, 10, 20);
  fairingGeo.rotateZ(Math.PI / 2);
  const fairing = new THREE.Mesh(fairingGeo, isRegional ? wingMat : bellyMat);
  fairing.position.set(isRegional ? -0.35 : 0.25, -fuselageRadius * 0.48, 0);
  fairing.scale.set(1, 0.56, 1.06);
  fairing.receiveShadow = true;
  root.add(fairing);

  const bladeAntGeo = new THREE.BoxGeometry(0.32, 0.26, 0.028);
  const vhfBelly = new THREE.Mesh(bladeAntGeo, noseTailMat);
  vhfBelly.position.set(2.4, -fuselageRadius - 0.1, 0);
  vhfBelly.rotation.z = 0.28;
  root.add(vhfBelly);

  const vhfDorsal = new THREE.Mesh(bladeAntGeo, noseTailMat);
  vhfDorsal.position.set(-2.6, fuselageRadius + 0.1, 0);
  vhfDorsal.rotation.z = -0.28;
  root.add(vhfDorsal);
  disposables.push(fairingGeo, bladeAntGeo);

  // 6. Sculpted Cambered Airfoil Main Wings, Underwing Flap Track Fairings & Blended Winglets
  const wingSpan = isRegional ? 6.9 : 9.6;
  const wingRootChord = isRegional ? 2.65 : 3.7;
  const wingTipChord = isRegional ? 0.88 : 1.12;
  const wingSweep = isRegional ? 2.45 : 3.65;
  const dihedral = 0.062;
  const wingY = -fuselageRadius * 0.34;
  const wingX = isRegional ? -0.35 : 0.35;

  const canoeGeo = new THREE.CapsuleGeometry(0.085, 0.72, 6, 10);
  canoeGeo.rotateZ(Math.PI / 2);
  disposables.push(canoeGeo);

  for (const side of [1, -1] as const) {
    const wingGeo = createAirfoilWingGeometry(
      wingSpan,
      wingRootChord,
      wingTipChord,
      wingSweep,
      dihedral,
      0.135,
      0.082,
      side,
    );
    disposables.push(wingGeo);

    const wingMesh = new THREE.Mesh(wingGeo, wingMat);
    wingMesh.position.set(wingX, wingY, side * (fuselageRadius * 0.66));
    wingMesh.castShadow = true;
    wingMesh.receiveShadow = true;
    root.add(wingMesh);

    // Underwing Flap Track Fairings (aerodynamic canoes beneath trailing edge)
    const canoeCount = isRegional ? 3 : 4;
    for (let k = 0; k < canoeCount; k++) {
      const fT = 0.22 + (k / (canoeCount - 1)) * 0.56;
      const chordAt = THREE.MathUtils.lerp(wingRootChord, wingTipChord, fT);
      const leAt = wingX + wingRootChord * 0.48 - fT * wingSweep;
      const cz = side * (fuselageRadius * 0.66 + fT * wingSpan);
      const cy = wingY + Math.tan(dihedral) * (fT * wingSpan) - 0.11;
      const canoe = new THREE.Mesh(canoeGeo, wingMat);
      canoe.position.set(leAt - chordAt * 0.78, cy, cz);
      canoe.scale.set(isRegional ? 0.82 : 1.05, 0.72, 0.72);
      root.add(canoe);
    }

    // Swept Blended Winglet seamlessly mounted on the wingtip
    const wingletH = isRegional ? 0.85 : 1.45;
    const wingletGeo = createBlendedWingletGeometry(
      wingletH,
      wingTipChord * 0.94,
      wingTipChord * 0.42,
      isRegional ? 0.48 : 0.72,
      isRegional ? 0.22 : 0.36,
      side,
    );
    disposables.push(wingletGeo);

    const tipZ = side * (wingSpan + fuselageRadius * 0.66);
    const tipY = wingY + Math.tan(dihedral) * wingSpan;
    const tipLeX = wingX + wingRootChord * 0.48 - wingSweep;

    const winglet = new THREE.Mesh(wingletGeo, wingletMat);
    winglet.position.set(tipLeX, tipY - 0.02, tipZ);
    winglet.castShadow = true;
    root.add(winglet);

    // Wingtip Navigation Light (Green starboard +Z, Red port -Z) + Strobe
    const navMat = new THREE.MeshBasicMaterial({
      color: side === 1 ? 0x22c55e : 0xef4444,
    });
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), navMat);
    navBulb.position.set(tipLeX - 0.06, tipY + 0.02, tipZ + side * 0.04);
    root.add(navBulb);
    disposables.push(navMat);

    const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), strobeMat);
    strobeBulb.position.set(tipLeX - wingTipChord * 0.72, tipY + 0.03, tipZ + side * 0.05);
    root.add(strobeBulb);
    strobeMaterials.push(strobeMat);
    disposables.push(strobeMat);
  }

  // 7. Engines (Rear Fuselage Mounted for Rano ERJ-145, Underwing Mounted for Max Air 737)
  if (isRegional) {
    for (const side of [1, -1]) {
      const { group: eng, fan, contrailMat, disposables: eDisp } = buildTurbofanEngine(
        engineNacelleMat,
        chromeMat,
        darkMetalMat,
        titaniumMat,
        0.78,
        true,
      );
      eng.position.set(-cabinLength / 2 - 0.75, fuselageRadius * 0.36, side * (fuselageRadius + 0.58));
      root.add(eng);
      engineFans.push(fan);
      contrailMaterials.push(contrailMat);
      disposables.push(...eDisp);

      // Aerodynamic rear horizontal engine pylon strut
      const strutGeo = new THREE.BoxGeometry(1.22, 0.16, 0.78);
      const strut = new THREE.Mesh(strutGeo, wingMat);
      strut.position.set(-cabinLength / 2 - 0.78, fuselageRadius * 0.32, side * (fuselageRadius + 0.22));
      root.add(strut);
      disposables.push(strutGeo);
    }
  } else {
    for (const side of [1, -1]) {
      const { group: eng, fan, contrailMat, disposables: eDisp } = buildTurbofanEngine(
        engineNacelleMat,
        chromeMat,
        darkMetalMat,
        titaniumMat,
        1.14,
        false,
      );
      eng.position.set(0.68, -fuselageRadius * 0.75, side * 3.35);
      root.add(eng);
      engineFans.push(fan);
      contrailMaterials.push(contrailMat);
      disposables.push(...eDisp);

      // Sculpted underwing engine pylon fairing connecting nacelle to wing leading edge
      const pylonGeo = new THREE.BoxGeometry(2.15, 0.68, 0.22);
      const pylon = new THREE.Mesh(pylonGeo, wingMat);
      pylon.position.set(0.05, -fuselageRadius * 0.40, side * 3.35);
      root.add(pylon);
      disposables.push(pylonGeo);
    }
  }

  // 8. Airfoil Vertical Stabilizer (Tail Fin), Dorsal Fin Fillet & Airfoil Horizontal Tailplanes
  const finHeight = isRegional ? 3.35 : 4.25;
  const finRootChord = isRegional ? 2.9 : 3.6;
  const finTipChord = isRegional ? 1.25 : 1.15;
  const finSweep = isRegional ? 1.9 : 2.3;
  const finGeo = createTailFinGeometry(finHeight, finRootChord, finTipChord, finSweep);
  const finMesh = new THREE.Mesh(finGeo, tailMat);
  finMesh.position.set(-cabinLength / 2 - 1.55, fuselageRadius * 0.45, 0);
  finMesh.castShadow = true;
  finMesh.receiveShadow = true;
  root.add(finMesh);
  disposables.push(finGeo);

  // Smooth dorsal fin fillet fairing blending vertical fin forward into fuselage spine
  const filletShape = new THREE.Shape();
  filletShape.moveTo(0, 0);
  filletShape.lineTo(1.65, 0);
  filletShape.quadraticCurveTo(0.45, 0.12, 0, 0.85);
  filletShape.closePath();
  const filletGeo = new THREE.ExtrudeGeometry(filletShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  filletGeo.translate(0, 0, -0.07);
  const filletMesh = new THREE.Mesh(filletGeo, noseTailMat);
  filletMesh.position.set(-cabinLength / 2 - 0.52, fuselageRadius * 0.72, 0);
  root.add(filletMesh);
  disposables.push(filletGeo);

  // Airfoil Horizontal Stabilizers (High T-Tail for Rano ERJ-145, Low Tail for Max 737)
  const hStabSpan = isRegional ? 2.75 : 3.55;
  const hStabY = isRegional ? fuselageRadius * 0.45 + finHeight - 0.14 : fuselageRadius * 0.22;
  const hStabX = isRegional ? -cabinLength / 2 - 3.32 : -cabinLength / 2 - 2.48;
  for (const side of [1, -1] as const) {
    const hStabGeo = createAirfoilWingGeometry(
      hStabSpan,
      1.48,
      0.56,
      1.08,
      isRegional ? -0.03 : 0.08,
      0.11,
      0.07,
      side,
    );
    disposables.push(hStabGeo);
    const stab = new THREE.Mesh(hStabGeo, wingMat);
    stab.position.set(hStabX, hStabY, 0);
    stab.castShadow = true;
    stab.receiveShadow = true;
    root.add(stab);
  }

  // 9. STARLINK AVIATION AERO ANTENNA ASSEMBLY (Dorsal Roof Installation — Supports Exploded View)
  const antennaGroup = new THREE.Group();
  const roofY = fuselageRadius;
  antennaGroup.position.set(0.65, roofY, 0);

  // Highlight locator ring on fuselage crown (visible in Installation Mode)
  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const roofHighlightRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.14, 48), highlightMat);
  roofHighlightRing.rotation.x = -Math.PI / 2;
  roofHighlightRing.position.set(0, 0.04, 0);
  roofHighlightRing.visible = false;
  antennaGroup.add(roofHighlightRing);
  disposables.push(highlightMat);

  // Layer 3 (Bottom): Pressurized Adapter Plate & Aviation Cabling Pass-Through
  const cablingMesh = new THREE.Group();
  const adapterPlateMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.3,
    metalness: 0.86,
  });
  const adapterPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.74, 0.08, 36), adapterPlateMat);
  adapterPlate.scale.set(1.58, 1, 0.92);
  adapterPlate.position.y = 0.03;
  adapterPlate.userData = { interactiveType: 'install', componentId: 'cabling_interface' };
  cablingMesh.add(adapterPlate);

  const conduitMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.5,
  });
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 16), conduitMat);
  conduit.position.y = -0.32;
  conduit.userData = { interactiveType: 'install', componentId: 'cabling_interface' };
  cablingMesh.add(conduit);
  antennaGroup.add(cablingMesh);
  interactiveTargets.push(adapterPlate, conduit);
  disposables.push(adapterPlateMat, conduitMat);

  // Layer 2 (Middle): Flat Electronically Steered Phased-Array Aero Terminal
  const arrayMesh = new THREE.Group();
  const arrayMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: arrayTex,
    roughness: 0.32,
    metalness: 0.62,
  });
  const arrayPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.085, 0.94), arrayMat);
  arrayPlate.position.y = 0.11;
  arrayPlate.userData = { interactiveType: 'install', componentId: 'antenna_array' };
  arrayMesh.add(arrayPlate);

  const arrayRimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const arrayRim = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.022, 0.99), arrayRimMat);
  arrayRim.position.y = 0.11;
  arrayMesh.add(arrayRim);
  antennaGroup.add(arrayMesh);
  interactiveTargets.push(arrayPlate);
  disposables.push(arrayMat, arrayRimMat);

  // Layer 1 (Top): Low-Profile Aerodynamic Starlink Aero Radome Fairing
  const radomeMesh = new THREE.Group();
  const radomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.09,
  });
  const radomeShellGeo = new THREE.SphereGeometry(0.95, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const radomeShell = new THREE.Mesh(radomeShellGeo, radomeMat);
  radomeShell.scale.set(1.26, 0.26, 0.72);
  radomeShell.position.y = 0.07;
  radomeShell.castShadow = true;
  radomeShell.userData = { interactiveType: 'install', componentId: 'radome' };
  radomeMesh.add(radomeShell);

  // Subtle dorsal RF status trim line & titanium base flange on radome
  const radomeFlangeGeo = new THREE.TorusGeometry(0.93, 0.022, 8, 44);
  const radomeFlange = new THREE.Mesh(radomeFlangeGeo, titaniumMat);
  radomeFlange.rotation.x = Math.PI / 2;
  radomeFlange.scale.set(1.24, 0.71, 1);
  radomeFlange.position.y = 0.075;
  radomeMesh.add(radomeFlange);

  const radomeEdge = new THREE.Mesh(
    new THREE.TorusGeometry(0.89, 0.012, 8, 42),
    arrayRimMat,
  );
  radomeEdge.rotation.x = Math.PI / 2;
  radomeEdge.scale.set(1.2, 0.68, 1);
  radomeEdge.position.y = 0.095;
  radomeMesh.add(radomeEdge);

  antennaGroup.add(radomeMesh);
  interactiveTargets.push(radomeShell);
  disposables.push(radomeMat, radomeShellGeo, radomeFlangeGeo);

  // Anchor point for dorsal roof satellite connectivity beam lock
  const antennaWorldAnchor = new THREE.Object3D();
  antennaWorldAnchor.position.set(0, 0.31, 0);
  antennaGroup.add(antennaWorldAnchor);
  root.add(antennaGroup);

  // 9B. DUAL-SIDE WINDOW-MOUNTED STARLINK ARRAY (DEFAULT: 6 Opposite-Facing Units — Pilot, Cabin Side & Toilet Windows)
  const windowAntennaGroup = new THREE.Group();
  const windowStarlinkUnits: WindowStarlinkUnit[] = [];

  const winHousingMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.20,
    metalness: 0.12,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
  });
  const winBracketMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.84,
  });
  const winShroudMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const winLedMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const winRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  disposables.push(winHousingMat, winBracketMat, winShroudMat, winLedMat, winRingMat);

  // Exact fuselage surface coordinates for the 3 opposite-facing pairs:
  // 1) Pilot Side Windows (2x opposite), 2) Mid-Cabin Side Windows (2x opposite), 3) Aft Toilet Windows (2x opposite)
  const pilotT = 0.205;
  const pilotR = noseRadiusAt(pilotT);
  const pilotAng = 0.875;
  const pilotX = cabinLength / 2 + pilotT * noseLength;
  const pilotY = Math.cos(pilotAng) * pilotR * 0.92 + fuselageRadius * 0.04;
  const pilotZ = Math.sin(pilotAng) * pilotR + 0.032;

  const cabinWinSin = 0.24;
  const cabinWinCos = Math.sqrt(1 - cabinWinSin * cabinWinSin);
  const sideWinY = fuselageRadius * cabinWinSin;
  const sideWinZ = fuselageRadius * cabinWinCos + 0.028;

  const windowStationDefs: Array<{
    station: 'pilot' | 'cabin' | 'toilet';
    componentId: string;
    x: number;
    y: number;
    zAbs: number;
    w: number;
    h: number;
    yawOffset: number;
  }> = [
    {
      station: 'pilot',
      componentId: 'pilot_windows',
      x: pilotX,
      y: pilotY,
      zAbs: pilotZ,
      w: isRegional ? 0.56 : 0.66,
      h: isRegional ? 0.34 : 0.40,
      yawOffset: 0.24, // Follows tapered flight-deck nose contour
    },
    {
      station: 'cabin',
      componentId: 'cabin_windows',
      x: 0.65,
      y: sideWinY,
      zAbs: sideWinZ,
      w: isRegional ? 0.74 : 0.88,
      h: isRegional ? 0.42 : 0.50,
      yawOffset: 0,
    },
    {
      station: 'toilet',
      componentId: 'toilet_windows',
      x: -cabinLength * 0.415,
      y: sideWinY,
      zAbs: sideWinZ,
      w: isRegional ? 0.68 : 0.80,
      h: isRegional ? 0.40 : 0.46,
      yawOffset: 0,
    },
  ];

  const winRingGeo = new THREE.RingGeometry(0.46, 0.55, 36);
  const winLedGeo = new THREE.SphereGeometry(0.022, 8, 8);
  disposables.push(winRingGeo, winLedGeo);

  for (const def of windowStationDefs) {
    const bracketGeo = new THREE.BoxGeometry(def.w * 1.08, def.h * 1.12, 0.036);
    const housingGeo = new THREE.BoxGeometry(def.w, def.h, 0.052);
    const faceGeo = new THREE.PlaneGeometry(def.w * 0.88, def.h * 0.82);
    const rimGeo = new THREE.BoxGeometry(def.w * 1.03, def.h * 1.04, 0.018);
    const shroudGeo = new THREE.BoxGeometry(def.w * 1.04, def.h * 1.06, 0.022);
    disposables.push(bracketGeo, housingGeo, faceGeo, rimGeo, shroudGeo);

    for (const side of [1, -1] as const) {
      const unitGroup = new THREE.Group();
      unitGroup.position.set(def.x, def.y, side * def.zAbs);
      // Point local +Z outward in opposite directions (+Z on starboard, -Z on port) & tilted gently skyward
      unitGroup.rotation.order = 'YXZ';
      unitGroup.rotation.y = (side === 1 ? 0 : Math.PI) + side * def.yawOffset;
      unitGroup.rotation.x = -0.26; // Upward sky cant for clean LEO satellite elevation

      // Highlight locator ring around window mount
      const hRing = new THREE.Mesh(winRingGeo, winRingMat);
      hRing.position.set(0, 0, 0.01);
      hRing.scale.set(def.w * 1.18, def.h * 1.55, 1);
      hRing.visible = false;
      unitGroup.add(hRing);

      // Layer 1 (Inner): Window Frame Clamp / Suction Bracket
      const bracketMesh = new THREE.Group();
      const bracketPlate = new THREE.Mesh(bracketGeo, winBracketMat);
      bracketPlate.position.z = 0.016;
      bracketPlate.userData = { interactiveType: 'install', componentId: def.componentId };
      bracketMesh.add(bracketPlate);
      unitGroup.add(bracketMesh);

      // Layer 2 (Middle): Sleek Flat Starlink Phased-Array Terminal (white aerospace shell + grid face + cyan RF edge)
      const panelMesh = new THREE.Group();
      const housing = new THREE.Mesh(housingGeo, winHousingMat);
      housing.position.z = 0.052;
      housing.castShadow = true;
      housing.userData = { interactiveType: 'install', componentId: def.componentId };
      panelMesh.add(housing);

      const face = new THREE.Mesh(faceGeo, arrayMat);
      face.position.z = 0.081;
      face.userData = { interactiveType: 'install', componentId: def.componentId };
      panelMesh.add(face);

      const rim = new THREE.Mesh(rimGeo, arrayRimMat);
      rim.position.z = 0.056;
      panelMesh.add(rim);

      const led = new THREE.Mesh(winLedGeo, winLedMat);
      led.position.set(def.w * 0.38, -def.h * 0.34, 0.082);
      panelMesh.add(led);
      unitGroup.add(panelMesh);

      // Layer 3 (Outer): Translucent RF-Transparent Protective Window Shroud
      const shroudMesh = new THREE.Group();
      const shroud = new THREE.Mesh(shroudGeo, winShroudMat);
      shroud.position.z = 0.098;
      shroud.userData = { interactiveType: 'install', componentId: def.componentId };
      shroudMesh.add(shroud);
      unitGroup.add(shroudMesh);

      // Exact world anchor on the phased-array face for satellite beam origin
      const anchor = new THREE.Object3D();
      anchor.position.set(0, 0, 0.11);
      panelMesh.add(anchor);

      interactiveTargets.push(bracketPlate, housing, face, shroud);
      windowAntennaGroup.add(unitGroup);
      windowStarlinkUnits.push({
        station: def.station,
        side,
        group: unitGroup,
        bracketMesh,
        panelMesh,
        shroudMesh,
        highlightRing: hRing,
        anchor,
      });
    }
  }
  root.add(windowAntennaGroup);

  // 10. ONBOARD NETWORK ARCHITECTURE VISUALIZATION (X-Ray Internal Cutaway Group)
  const networkGroup = new THREE.Group();
  networkGroup.visible = false;

  const gatewayMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.65,
  });
  const apMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.5,
  });
  const cableGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
  });
  const wifiRingMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  disposables.push(gatewayMat, apMat, cableGlowMat, wifiRingMat);

  // Onboard Network Gateway Unit (forward avionics/ceiling crown bay)
  const gatewayPos = new THREE.Vector3(1.4, fuselageRadius * 0.25, 0);
  const gatewayBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.36, 0.62), gatewayMat);
  gatewayBox.position.copy(gatewayPos);
  gatewayBox.userData = { interactiveType: 'network', componentId: 'gateway' };
  networkGroup.add(gatewayBox);
  interactiveTargets.push(gatewayBox);

  // 3 Distributed Cabin Wi-Fi Access Points (Forward, Mid, Aft)
  const apPositions = [
    new THREE.Vector3(3.6, fuselageRadius * 0.52, 0),
    new THREE.Vector3(0.0, fuselageRadius * 0.52, 0),
    new THREE.Vector3(-3.6, fuselageRadius * 0.52, 0),
  ];
  const wifiRings: THREE.Mesh[] = [];
  apPositions.forEach((pos) => {
    const apNode = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 20), apMat);
    apNode.position.copy(pos);
    apNode.userData = { interactiveType: 'network', componentId: 'access_points' };
    networkGroup.add(apNode);
    interactiveTargets.push(apNode);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 28), wifiRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pos.x, pos.y - 0.22, pos.z);
    networkGroup.add(ring);
    wifiRings.push(ring);
  });

  // Representative Passenger Device Nodes along cabin floor
  const deviceMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.4,
  });
  disposables.push(deviceMat);
  const devicePositions: THREE.Vector3[] = [
    new THREE.Vector3(3.4, -fuselageRadius * 0.15, 0.42),
    new THREE.Vector3(1.6, -fuselageRadius * 0.15, -0.45),
    new THREE.Vector3(-0.3, -fuselageRadius * 0.15, 0.44),
    new THREE.Vector3(-2.1, -fuselageRadius * 0.15, -0.42),
    new THREE.Vector3(-3.8, -fuselageRadius * 0.15, 0.42),
  ];
  devicePositions.forEach((dpos) => {
    const dev = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.24), deviceMat);
    dev.position.copy(dpos);
    dev.userData = { interactiveType: 'network', componentId: 'devices' };
    networkGroup.add(dev);
    interactiveTargets.push(dev);
  });

  // Glowing Network Backbone Curves & Data Packet Paths
  const roofBackboneGroup = new THREE.Group();
  const antennaTop = new THREE.Vector3(0.65, roofY + 0.08, 0);
  const roofFeedCurve = new THREE.CatmullRomCurve3([
    antennaTop,
    new THREE.Vector3(0.85, roofY * 0.65, 0),
    gatewayPos,
  ]);
  const roofFeedGeo = new THREE.TubeGeometry(roofFeedCurve, 20, 0.032, 8, false);
  roofBackboneGroup.add(new THREE.Mesh(roofFeedGeo, cableGlowMat));
  disposables.push(roofFeedGeo);
  networkGroup.add(roofBackboneGroup);

  // Dedicated Dual-Link Window Harness routing the active 2 opposite-facing window Starlinks to the Gateway
  const windowBackboneGroup = new THREE.Group();
  for (const unit of windowStarlinkUnits) {
    const startPt = unit.group.position.clone();
    const midPt = new THREE.Vector3(
      THREE.MathUtils.lerp(startPt.x, gatewayPos.x, 0.45),
      fuselageRadius * 0.42,
      startPt.z * 0.45,
    );
    const wCurve = new THREE.CatmullRomCurve3([startPt, midPt, gatewayPos]);
    const wTubeGeo = new THREE.TubeGeometry(wCurve, 20, 0.028, 6, false);
    const wTubeMesh = new THREE.Mesh(wTubeGeo, cableGlowMat);
    wTubeMesh.userData = { station: unit.station };
    windowBackboneGroup.add(wTubeMesh);
    disposables.push(wTubeGeo);
  }
  networkGroup.add(windowBackboneGroup);

  const packetPaths: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.65, sideWinY, sideWinZ * 0.9),
      new THREE.Vector3(1.0, fuselageRadius * 0.36, sideWinZ * 0.45),
      gatewayPos,
    ]),
    new THREE.CatmullRomCurve3([gatewayPos, apPositions[0], devicePositions[0]]),
    new THREE.CatmullRomCurve3([gatewayPos, apPositions[1], devicePositions[2]]),
    new THREE.CatmullRomCurve3([gatewayPos, apPositions[2], devicePositions[4]]),
  ];

  packetPaths.slice(1).forEach((curve) => {
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.032, 8, false);
    const tube = new THREE.Mesh(tubeGeo, cableGlowMat);
    networkGroup.add(tube);
    disposables.push(tubeGeo);
  });

  // Instanced Animated Data Packets streaming along onboard paths
  const packetGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const packetMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, 24);
  packetMesh.frustumCulled = false;
  networkGroup.add(packetMesh);
  disposables.push(packetGeo, packetMat);

  root.add(networkGroup);

  return {
    root,
    fuselageMaterials,
    engineFans,
    strobeMaterials,
    contrailMaterials,
    antennaGroup,
    radomeMesh,
    arrayMesh,
    cablingMesh,
    roofHighlightRing,
    antennaWorldAnchor,
    windowAntennaGroup,
    windowStarlinkUnits,
    networkGroup,
    roofBackboneGroup,
    windowBackboneGroup,
    packetMesh,
    packetPaths,
    wifiRings,
    interactiveTargets,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
