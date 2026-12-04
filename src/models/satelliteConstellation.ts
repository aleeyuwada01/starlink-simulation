import * as THREE from 'three';
import {
  computeOrbitalTrackPoints,
  computeSatellitePositions,
  createConstellationSeeds,
  type SatelliteOrbitSeed,
  type SatellitePoint3D,
} from '../utils/simulationLogic';

export interface SatelliteConstellationRig {
  root: THREE.Group;
  beamGroup: THREE.Group;
  seeds: SatelliteOrbitSeed[];
  update: (
    simTimeSec: number,
    dtSec: number,
    aircraftAntennaWorldPos: THREE.Vector3,
    activeSatId: string,
    nextSatId: string,
    showSatellites: boolean,
    showBeams: boolean,
    auxiliaryAnchorPositions?: THREE.Vector3[],
    handoffOriginWorldPos?: THREE.Vector3,
  ) => SatellitePoint3D[];
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _satVec = new THREE.Vector3();
const _nextSatVec = new THREE.Vector3();
const _midVec = new THREE.Vector3();
const _dirVec = new THREE.Vector3();
const _velVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _packetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

function createSolarArrayTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0B1F4A');
  grad.addColorStop(0.5, '#1A438A');
  grad.addColorStop(1, '#0C2454');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRadialFlareTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0.5, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.18, 'rgba(186, 230, 253, 0.72)');
  g.addColorStop(0.45, 'rgba(56, 189, 248, 0.22)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSatelliteConstellation(): SatelliteConstellationRig {
  const root = new THREE.Group();
  const beamGroup = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const seeds = createConstellationSeeds();
  const count = seeds.length;

  // 1. Realistic Horizon-to-Horizon Curved LEO Orbital Tracks (Soft Horizon-Fade Shader)
  const orbitTrackMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#7dd3fc') },
    },
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor, vAlpha * 0.22);
      }
    `,
  });
  disposables.push(orbitTrackMat);

  for (let p = 0; p < 4; p++) {
    const trackPts = computeOrbitalTrackPoints(p, 72);
    const positions = new Float32Array(trackPts.length * 3);
    const alphas = new Float32Array(trackPts.length);
    trackPts.forEach((pt, idx) => {
      positions[idx * 3] = pt.x;
      positions[idx * 3 + 1] = pt.y;
      positions[idx * 3 + 2] = pt.z;
      alphas[idx] = Math.pow(pt.visibility, 1.4);
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    lineGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    const orbitLine = new THREE.Line(lineGeo, orbitTrackMat);
    root.add(orbitLine);
    disposables.push(lineGeo);
  }

  // 2. Sleek Realistic Starlink Flat-Pack Satellites (Bus + Gold MLI Shield + High-Aspect Solar Wing)
  const solarTex = createSolarArrayTexture();
  const flareTex = createRadialFlareTexture();
  disposables.push(solarTex, flareTex);

  const chassisGeo = new THREE.BoxGeometry(0.95, 0.12, 0.65);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.86,
  });
  const chassisMesh = new THREE.InstancedMesh(chassisGeo, chassisMat, count);
  chassisMesh.frustumCulled = false;

  const goldCoreGeo = new THREE.BoxGeometry(0.42, 0.145, 0.42);
  const goldCoreMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.26,
    metalness: 0.94,
  });
  const goldCoreMesh = new THREE.InstancedMesh(goldCoreGeo, goldCoreMat, count);
  goldCoreMesh.frustumCulled = false;

  // Authentic single-wing / twin-wing Starlink v2 solar sail array
  const solarGeo = new THREE.BoxGeometry(3.2, 0.028, 0.82);
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: solarTex,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.84,
  });
  const solarMesh = new THREE.InstancedMesh(solarGeo, solarMat, count);
  solarMesh.frustumCulled = false;

  root.add(chassisMesh, goldCoreMesh, solarMesh);
  disposables.push(chassisGeo, chassisMat, goldCoreGeo, goldCoreMat, solarGeo, solarMat);

  // 3. Subtle Active Satellite Optical Lock Reticle & Aperture Flare
  const activeRingGeo = new THREE.RingGeometry(0.92, 1.02, 40);
  const activeRingMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const activeRing = new THREE.Mesh(activeRingGeo, activeRingMat);
  activeRing.rotation.x = Math.PI / 2;
  root.add(activeRing);

  const satFlareMat = new THREE.SpriteMaterial({
    map: flareTex,
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const satFlare = new THREE.Sprite(satFlareMat);
  satFlare.scale.set(1.9, 1.9, 1);
  root.add(satFlare);

  const radomeFlareMat = new THREE.SpriteMaterial({
    map: flareTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const radomeFlare = new THREE.Sprite(radomeFlareMat);
  radomeFlare.scale.set(1.35, 1.35, 1);
  beamGroup.add(radomeFlare);

  // Subtle concentric RF wavefront ring radiating softly on the dorsal radome surface
  const rfWaveMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rfWaveRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 36), rfWaveMat);
  rfWaveRing.rotation.x = -Math.PI / 2;
  beamGroup.add(rfWaveRing);

  const nextRingMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const nextRing = new THREE.Mesh(activeRingGeo, nextRingMat);
  nextRing.rotation.x = Math.PI / 2;
  root.add(nextRing);
  disposables.push(activeRingGeo, activeRingMat, satFlareMat, radomeFlareMat, rfWaveMat, nextRingMat);

  // 4. Physically Tapered Phased-Array Ku/Ka-Band Satellite Ray (Silky Volumetric Optical/RF Shader)
  // Top radius (at satellite) is pinpoint-narrow; bottom radius softly meets dorsal phased-array footprint
  const beamGeo = new THREE.CylinderGeometry(0.032, 0.165, 1, 24, 1, true);
  const beamShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        // Razor-sleek optical center + soft airy cyan scatter halo (never looks like a solid plastic rod)
        float innerCore = pow(ndotv, 6.0);
        float outerAura = pow(ndotv, 2.3);

        // Subtle high-frequency modulated RF carrier wavefronts streaming smoothly down & up
        float carrierDown = 0.5 + 0.5 * sin(vUv.y * 44.0 + uTime * 11.0);
        float carrierUp = 0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 7.5);
        float envelope = 0.72 + 0.28 * (carrierDown * 0.7 + carrierUp * 0.3);

        // Atmospheric scattering slightly stronger near lower stratosphere & antenna aperture
        float altitudeGrad = mix(1.0, 0.78, vUv.y);
        float endFade = smoothstep(0.0, 0.035, vUv.y) * smoothstep(1.0, 0.95, vUv.y);

        vec3 col =
          vec3(0.22, 0.74, 0.98) * outerAura * 0.58 +
          vec3(0.90, 0.97, 1.0) * innerCore * 0.92;
        float alpha = clamp((outerAura * 0.28 + innerCore * 0.68) * envelope * altitudeGrad * endFade, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const volumetricBeam = new THREE.Mesh(beamGeo, beamShaderMat);

  // Ultra-fine razor optical filament center (hairline crispness matching SpaceX mission graphics)
  const filamentGeo = new THREE.CylinderGeometry(0.008, 0.014, 1, 8, 1, true);
  const filamentMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const filamentBeam = new THREE.Mesh(filamentGeo, filamentMat);

  // Whisper-delicate standby handoff preview ray to next approaching LEO satellite
  const handoffBeamGeo = new THREE.CylinderGeometry(0.01, 0.032, 1, 10, 1, true);
  const handoffBeamMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const handoffBeam = new THREE.Mesh(handoffBeamGeo, handoffBeamMat);

  // Delicate bidirectional optical photon pulses traveling along the active RF ray
  const pulseGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulseCount = 12;
  const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseCount);
  pulseInstanced.frustumCulled = false;

  // 5. Delicate Distant Ground-Gateway Horizon Relay Arcs
  const relayArcMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const relayCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-56, -12.0, -40),
      new THREE.Vector3(-14, -4.8, -56),
      new THREE.Vector3(38, -6.5, -48),
      new THREE.Vector3(68, -12.0, -22),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(26, -12.0, 38),
      new THREE.Vector3(42, -6.2, 14),
      new THREE.Vector3(52, -7.2, -16),
    ]),
  ];
  relayCurves.forEach((curve) => {
    const arcGeo = new THREE.TubeGeometry(curve, 44, 0.048, 6, false);
    const arcMesh = new THREE.Mesh(arcGeo, relayArcMat);
    beamGroup.add(arcMesh);
    disposables.push(arcGeo);

    const startPt = curve.getPoint(0);
    const beacon = new THREE.Sprite(radomeFlareMat);
    beacon.position.copy(startPt);
    beacon.scale.set(2.6, 2.6, 1);
    beamGroup.add(beacon);
  });

  // Synchronized diversity RF beams for Pilot & Toilet window-mounted Starlink terminals
  const auxBeamGeo = new THREE.CylinderGeometry(0.014, 0.068, 1, 14, 1, true);
  const auxBeamMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auxBeams: THREE.Mesh[] = [
    new THREE.Mesh(auxBeamGeo, auxBeamMat),
    new THREE.Mesh(auxBeamGeo, auxBeamMat),
  ];
  const auxFlares: THREE.Sprite[] = [
    new THREE.Sprite(radomeFlareMat),
    new THREE.Sprite(radomeFlareMat),
  ];
  auxFlares.forEach((f) => {
    f.scale.set(0.85, 0.85, 1);
    f.visible = false;
    beamGroup.add(f);
  });
  auxBeams.forEach((b) => {
    b.visible = false;
    beamGroup.add(b);
  });

  beamGroup.add(volumetricBeam, filamentBeam, handoffBeam, pulseInstanced);
  root.add(beamGroup);
  disposables.push(
    beamGeo,
    beamShaderMat,
    filamentGeo,
    filamentMat,
    handoffBeamGeo,
    handoffBeamMat,
    auxBeamGeo,
    auxBeamMat,
    pulseGeo,
    pulseMat,
    relayArcMat,
  );

  const smoothActiveSatVec = new THREE.Vector3();
  const smoothNextSatVec = new THREE.Vector3();
  let beamInitialized = false;

  const update = (
    simTimeSec: number,
    dtSec: number,
    aircraftAntennaWorldPos: THREE.Vector3,
    activeSatId: string,
    nextSatId: string,
    showSatellites: boolean,
    showBeams: boolean,
    auxiliaryAnchorPositions?: THREE.Vector3[],
    handoffOriginWorldPos?: THREE.Vector3,
  ): SatellitePoint3D[] => {
    const dt = Math.max(0.001, Math.min(0.08, dtSec));

    const satPoints = computeSatellitePositions(seeds, simTimeSec);
    root.visible = showSatellites;
    beamGroup.visible = showSatellites && showBeams;
    beamShaderMat.uniforms.uTime.value = simTimeSec;

    let activeFound = false;
    let nextFound = false;

    for (let i = 0; i < count; i++) {
      const p = satPoints[i];
      const isActive = p.id === activeSatId;
      const isNext = p.id === nextSatId;
      // Scale fades smoothly near the horizon so satellites emerge organically from orbital distance
      const horizonScale = Math.max(0.001, Math.min(1, p.horizonVisibility * 1.45));
      const scale = (isActive ? 1.32 : 0.96) * horizonScale;

      _dummy.position.set(p.x, p.y, p.z);
      _velVec.set(p.vx, p.vy, p.vz).normalize();
      _lookTarget.set(p.x + _velVec.x, p.y + _velVec.y, p.z + _velVec.z);
      _dummy.lookAt(_lookTarget);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      chassisMesh.setMatrixAt(i, _dummy.matrix);
      goldCoreMesh.setMatrixAt(i, _dummy.matrix);

      // Offset photovoltaic solar sail cleanly above bus
      _dummy.position.set(p.x, p.y + 0.14 * scale, p.z);
      _dummy.rotateX(0.24);
      _dummy.updateMatrix();
      solarMesh.setMatrixAt(i, _dummy.matrix);

      if (isActive) {
        _satVec.set(p.x, p.y, p.z);
        activeFound = true;
      }
      if (isNext) {
        _nextSatVec.set(p.x, p.y, p.z);
        nextFound = true;
      }
    }

    chassisMesh.instanceMatrix.needsUpdate = true;
    goldCoreMesh.instanceMatrix.needsUpdate = true;
    solarMesh.instanceMatrix.needsUpdate = true;

    const slewAlpha = 1 - Math.exp(-9.5 * dt);

    if (activeFound) {
      if (!beamInitialized || smoothActiveSatVec.distanceTo(_satVec) > 42) {
        smoothActiveSatVec.copy(_satVec);
      } else {
        smoothActiveSatVec.lerp(_satVec, slewAlpha);
      }

      activeRing.position.copy(smoothActiveSatVec);
      activeRing.position.y -= 0.18;
      const pulseScale = 1 + Math.sin(simTimeSec * 4.2) * 0.09;
      activeRing.scale.setScalar(pulseScale);
      satFlare.position.copy(smoothActiveSatVec);
      radomeFlare.position.copy(aircraftAntennaWorldPos);

      // Gentle RF acquisition ring expanding over primary active aperture
      const wavePhase = (simTimeSec * 0.9) % 1;
      rfWaveRing.position.set(
        aircraftAntennaWorldPos.x,
        aircraftAntennaWorldPos.y + 0.02,
        aircraftAntennaWorldPos.z,
      );
      rfWaveRing.scale.setScalar(0.6 + wavePhase * 2.2);
      rfWaveMat.opacity = (1 - wavePhase) * 0.48;

      _midVec.addVectors(aircraftAntennaWorldPos, smoothActiveSatVec).multiplyScalar(0.5);
      _dirVec.subVectors(smoothActiveSatVec, aircraftAntennaWorldPos);
      const len = Math.max(0.1, _dirVec.length());
      _dirVec.normalize();
      _quat.setFromUnitVectors(_upVec, _dirVec);

      volumetricBeam.position.copy(_midVec);
      volumetricBeam.quaternion.copy(_quat);
      volumetricBeam.scale.set(1, len, 1);

      filamentBeam.position.copy(_midVec);
      filamentBeam.quaternion.copy(_quat);
      filamentBeam.scale.set(1, len, 1);

      // Synchronized Pilot & Toilet Window Diversity Beams when in Window Array mode
      for (let aIdx = 0; aIdx < auxBeams.length; aIdx++) {
        const auxPos = auxiliaryAnchorPositions && auxiliaryAnchorPositions[aIdx];
        if (auxPos) {
          auxBeams[aIdx].visible = true;
          auxFlares[aIdx].visible = true;
          auxFlares[aIdx].position.copy(auxPos);

          _midVec.addVectors(auxPos, smoothActiveSatVec).multiplyScalar(0.5);
          _dirVec.subVectors(smoothActiveSatVec, auxPos);
          const auxLen = Math.max(0.1, _dirVec.length());
          _dirVec.normalize();
          _quat.setFromUnitVectors(_upVec, _dirVec);

          auxBeams[aIdx].position.copy(_midVec);
          auxBeams[aIdx].quaternion.copy(_quat);
          auxBeams[aIdx].scale.set(1, auxLen, 1);
        } else {
          auxBeams[aIdx].visible = false;
          auxFlares[aIdx].visible = false;
        }
      }

      for (let k = 0; k < pulseCount; k++) {
        const dir = k % 3 === 0 ? -1 : 1; // Majority downlink, subtle uplink return pulses
        const rawT = (simTimeSec * 0.62 + k / pulseCount) % 1;
        const t = dir === 1 ? 1 - rawT : rawT;
        _packetPos.lerpVectors(aircraftAntennaWorldPos, smoothActiveSatVec, t);
        _dummy.position.copy(_packetPos);
        _dummy.rotation.set(0, 0, 0);
        const s = (0.55 + Math.sin(t * Math.PI) * 0.65) * (dir === 1 ? 1.0 : 0.72);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        pulseInstanced.setMatrixAt(k, _dummy.matrix);
      }
      pulseInstanced.instanceMatrix.needsUpdate = true;
    }

    if (nextFound) {
      if (!beamInitialized || smoothNextSatVec.distanceTo(_nextSatVec) > 42) {
        smoothNextSatVec.copy(_nextSatVec);
      } else {
        smoothNextSatVec.lerp(_nextSatVec, slewAlpha);
      }
      nextRing.position.copy(smoothNextSatVec);
      nextRing.position.y -= 0.18;

      const handoffOrigin = handoffOriginWorldPos || aircraftAntennaWorldPos;
      _midVec.addVectors(handoffOrigin, smoothNextSatVec).multiplyScalar(0.5);
      _dirVec.subVectors(smoothNextSatVec, handoffOrigin);
      const nextLen = Math.max(0.1, _dirVec.length());
      _dirVec.normalize();
      _quat.setFromUnitVectors(_upVec, _dirVec);

      handoffBeam.position.copy(_midVec);
      handoffBeam.quaternion.copy(_quat);
      handoffBeam.scale.set(1, nextLen, 1);
    }

    if (activeFound && nextFound) {
      beamInitialized = true;
    }

    return satPoints;
  };

  return {
    root,
    beamGroup,
    seeds,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
