import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AIRLINES, type AirlineId } from '../config/airlines';
import { buildAircraftRig, type AircraftRig } from '../models/aircraftBuilder';
import { buildCabinRig, type CabinRig } from '../models/cabinBuilder';
import { buildAtmosphereEnvironment } from '../models/environmentAtmosphere';
import { buildSatelliteConstellation } from '../models/satelliteConstellation';
import { useSimulationStore } from '../stores/useSimulationStore';
import {
  CAMERA_PRESETS,
  computeFlightTelemetry,
  selectOptimalSatellite,
} from '../utils/simulationLogic';

const _startPos = new THREE.Vector3();
const _startLook = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _antennaWorldPos = new THREE.Vector3();
const _handoffAnchorOpp = new THREE.Vector3();
const _packetPos = new THREE.Vector3();
const _packetDummy = new THREE.Object3D();
const _pointerNdc = new THREE.Vector2();

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function SimulationCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this device. Showing conceptual executive fallback view.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was interrupted. Please reload or switch to a hardware-accelerated browser.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071326');
    const exteriorFog = new THREE.FogExp2('#4b7fb3', 0.0026);
    scene.fog = exteriorFog;

    // Studio & aerospace environment reflection map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.12, 420);
    const initialPreset = CAMERA_PRESETS[useSimulationStore.getState().cameraPreset];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.lookAt);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.6;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.update();

    // Golden-Hour Stratosphere 3-Point Lighting Rig (Warm Sun Key + Cloud-Albedo Bounce + Crisp Rim)
    const sunKey = new THREE.DirectionalLight(0xffe9c8, 2.18);
    sunKey.position.set(32, 22, 16);
    if (!isSoftwareGl) {
      sunKey.castShadow = true;
      sunKey.shadow.mapSize.set(1024, 1024);
      sunKey.shadow.camera.near = 5;
      sunKey.shadow.camera.far = 90;
      const d = 16;
      sunKey.shadow.camera.left = -d;
      sunKey.shadow.camera.right = d;
      sunKey.shadow.camera.top = d;
      sunKey.shadow.camera.bottom = -d;
      sunKey.shadow.bias = -0.0005;
      sunKey.shadow.normalBias = 0.02;
    }
    scene.add(sunKey);

    const hemiLight = new THREE.HemisphereLight(0x7cc4ff, 0x4b74a3, 0.88);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.78);
    rimLight.position.set(-24, 16, -22);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Build Atmospheric Environment & Starlink Satellite Constellation
    const atmosphere = buildAtmosphereEnvironment();
    scene.add(atmosphere.root);

    const constellation = buildSatelliteConstellation();
    scene.add(constellation.root);

    // Build initial Airline Aircraft & Cabin Rigs (swapped seamlessly when airline changes)
    let activeAirline: AirlineId = useSimulationStore.getState().airlineId;
    let aircraftRig: AircraftRig = buildAircraftRig(activeAirline, maxAniso);
    let cabinRig: CabinRig = buildCabinRig(activeAirline, maxAniso);
    scene.add(aircraftRig.root);
    scene.add(cabinRig.root);

    const rebuildAirlineAssets = (nextAirline: AirlineId) => {
      const prevY = aircraftRig.root.position.y;
      const prevRx = aircraftRig.root.rotation.x;
      const prevRz = aircraftRig.root.rotation.z;
      const prevVisible = aircraftRig.root.visible;

      scene.remove(aircraftRig.root);
      scene.remove(cabinRig.root);
      aircraftRig.dispose();
      cabinRig.dispose();

      activeAirline = nextAirline;
      aircraftRig = buildAircraftRig(nextAirline, maxAniso);
      cabinRig = buildCabinRig(nextAirline, maxAniso);

      aircraftRig.root.position.y = prevY;
      aircraftRig.root.rotation.x = prevRx;
      aircraftRig.root.rotation.z = prevRz;
      aircraftRig.root.visible = prevVisible;

      scene.add(aircraftRig.root);
      scene.add(cabinRig.root);
    };

    // Camera transition state (smooth cubic ease-in-out; cancelled immediately when user orbits/zooms manually)
    let isCameraTransitioning = false;
    let camTransitionElapsed = 0;
    const camTransitionDuration = isSoftwareGl ? 0.36 : 0.85;
    let camStartFov = camera.fov;
    let lastTransitionNonce = useSimulationStore.getState().cameraTransitionNonce;
    let lastResetNonce = useSimulationStore.getState().simResetNonce;
    let lastInCabin = false;
    let smoothExplode = useSimulationStore.getState().explodeRatio;
    let smoothXray = useSimulationStore.getState().showNetworkXray ? 1 : 0;
    let veilTimer: number | null = null;

    const triggerCinemaVeil = () => {
      const veil = veilRef.current;
      if (!veil) return;
      if (veilTimer !== null) window.clearTimeout(veilTimer);
      veil.style.transition = 'opacity 90ms ease-out';
      veil.style.opacity = '0.52';
      veilTimer = window.setTimeout(() => {
        veil.style.transition = 'opacity 260ms ease-out';
        veil.style.opacity = '0';
        veilTimer = null;
      }, 95);
    };

    const unsubscribeStore = useSimulationStore.subscribe((nextState, prevState) => {
      const nextInCabin = nextState.cameraPreset === 'cabin' || nextState.cameraPreset === 'passenger';
      const prevInCabin = prevState.cameraPreset === 'cabin' || prevState.cameraPreset === 'passenger';
      if (nextInCabin !== prevInCabin) {
        triggerCinemaVeil();
      }
    });

    controls.addEventListener('start', () => {
      if (isCameraTransitioning) {
        isCameraTransitioning = false;
        controls.enableDamping = !isSoftwareGl;
      }
    });

    // Raycaster for interactive 3D clicking on installation layers, network nodes, and cabin devices
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return; // Ignore orbit drags

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);

      const st = useSimulationStore.getState();
      const inCabin = st.cameraPreset === 'cabin' || st.cameraPreset === 'passenger';
      const targets = inCabin ? cabinRig.interactiveTargets : aircraftRig.interactiveTargets;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData?.interactiveType === 'install' && hitData.componentId) {
          st.setSelectedInstallComponent(hitData.componentId);
        } else if (hitData?.interactiveType === 'network' && hitData.componentId) {
          st.setSelectedNetworkNode(hitData.componentId);
        } else if (hitData?.interactiveType === 'passenger' && hitData.scenarioId) {
          st.setPassengerScenario(hitData.scenarioId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize listener
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Simulation clock and throttled telemetry sync
    let simTimeSec = 14.0;
    let lastWallMs = performance.now();
    let lastTelemetryPushMs = 0;
    let previousSatId: string | null = null;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const delayMs = isCameraTransitioning ? 24 : 70;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, delayMs);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, delayMs);
      }
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const rawDt = Math.max(0.001, (nowMs - lastWallMs) / 1000);
      const dt = Math.min(0.08, rawDt);
      lastWallMs = nowMs;

      const state = useSimulationStore.getState();

      // Seamless airline asset swap if user switched Rano Air <-> Max Air
      if (state.airlineId !== activeAirline) {
        rebuildAirlineAssets(state.airlineId);
      }

      if (state.simResetNonce !== lastResetNonce) {
        lastResetNonce = state.simResetNonce;
        simTimeSec = 14.0;
      }

      if (state.isPlaying) {
        simTimeSec += dt;
      }

      // Trigger smooth cubic ease-in-out camera glide on preset/chapter change
      if (state.cameraTransitionNonce !== lastTransitionNonce) {
        lastTransitionNonce = state.cameraTransitionNonce;
        _startPos.copy(camera.position);
        _startLook.copy(controls.target);
        camStartFov = camera.fov;
        camTransitionElapsed = 0;
        isCameraTransitioning = true;
        controls.enableDamping = false;
      }

      const inCabinView = state.cameraPreset === 'cabin' || state.cameraPreset === 'passenger';
      const isWindowArray = state.antennaPlacement === 'window-array';

      // When crossing between exterior flight world and enclosed cabin interior, crossfade cleanly
      if (inCabinView !== lastInCabin) {
        lastInCabin = inCabinView;
        const preset = CAMERA_PRESETS[state.cameraPreset];
        camera.position.set(...preset.position);
        controls.target.set(...preset.lookAt);
        camera.fov = preset.fov;
        camera.updateProjectionMatrix();
        isCameraTransitioning = false;
        controls.enableDamping = !isSoftwareGl;
      } else if (isCameraTransitioning) {
        const basePreset = CAMERA_PRESETS[state.cameraPreset];
        let targetPosArr: [number, number, number] = basePreset.position;
        let targetLookArr: [number, number, number] = basePreset.lookAt;
        let targetFov = basePreset.fov;

        if (state.cameraPreset === 'closeup') {
          if (!isWindowArray) {
            targetPosArr = [3.8, 4.7, 6.8];
            targetLookArr = [-0.6, 2.0, 0];
            targetFov = 36;
          } else if (state.windowStation === 'pilot') {
            targetPosArr = [11.2, 2.8, 9.6];
            targetLookArr = [5.2, 0.5, 0];
            targetFov = 36;
          } else if (state.windowStation === 'toilet') {
            targetPosArr = [-1.4, 3.0, 11.2];
            targetLookArr = [-6.8, 0.5, 0];
            targetFov = 36;
          }
        }

        _targetPos.set(...targetPosArr);
        _targetLook.set(...targetLookArr);

        camTransitionElapsed += Math.min(0.25, rawDt);
        const rawT = Math.min(1, camTransitionElapsed / camTransitionDuration);
        const eased = easeInOutCubic(rawT);

        camera.position.lerpVectors(_startPos, _targetPos, eased);
        controls.target.lerpVectors(_startLook, _targetLook, eased);
        camera.fov = THREE.MathUtils.lerp(camStartFov, targetFov, eased);
        camera.updateProjectionMatrix();

        if (rawT >= 1) {
          isCameraTransitioning = false;
          controls.enableDamping = !isSoftwareGl;
        }
      }

      // Update exterior vs cabin visibility & fog cleanly
      scene.fog = inCabinView ? null : exteriorFog;
      aircraftRig.root.visible = !inCabinView;
      atmosphere.update(simTimeSec, state.isPlaying, !inCabinView);
      cabinRig.update(simTimeSec, state.selectedPassengerScenario, inCabinView, state.antennaPlacement);

      if (!inCabinView) {
        // Subtle aerodynamic flight motion (banking, pitch, gentle altitude float)
        const freezeAttitude = state.mode === 'installation' || state.mode === 'network';
        const targetRoll = freezeAttitude ? 0 : Math.sin(simTimeSec * 0.42) * 0.065;
        const targetPitch = freezeAttitude ? 0 : Math.sin(simTimeSec * 0.58) * 0.025;
        const targetFloatY = freezeAttitude ? 0 : Math.sin(simTimeSec * 0.75) * 0.22;

        aircraftRig.root.rotation.x = THREE.MathUtils.damp(aircraftRig.root.rotation.x, targetRoll, 3.5, dt);
        aircraftRig.root.rotation.z = THREE.MathUtils.damp(aircraftRig.root.rotation.z, targetPitch, 3.5, dt);
        aircraftRig.root.position.y = THREE.MathUtils.damp(aircraftRig.root.position.y, targetFloatY, 3.5, dt);

        // Spin turbofan engine blades & animate feathered jet contrails
        if (state.isPlaying) {
          for (const fan of aircraftRig.engineFans) {
            fan.rotation.x += dt * 18.0;
          }
        }
        for (const cMat of aircraftRig.contrailMaterials) {
          cMat.uniforms.uTime.value = simTimeSec;
        }

        // Anti-collision wingtip strobe flash
        const strobeOn = Math.sin(simTimeSec * 5.2) > 0.86;
        for (const sMat of aircraftRig.strobeMaterials) {
          sMat.color.setHex(strobeOn ? 0xffffff : 0x334155);
        }

        // Smooth exploded separation shared across Window Array (default) and Top Roof Radome
        smoothExplode = THREE.MathUtils.damp(smoothExplode, state.explodeRatio, 6.0, dt);

        // 1) Top Dorsal Roof Radome visibility & vertical exploded view
        aircraftRig.antennaGroup.visible = state.showAntenna && !isWindowArray;
        aircraftRig.roofHighlightRing.visible =
          state.showAntenna && !isWindowArray && state.highlightAntennaRoof;
        if (aircraftRig.roofHighlightRing.visible) {
          const rs = 1 + Math.sin(simTimeSec * 3.5) * 0.08;
          aircraftRig.roofHighlightRing.scale.setScalar(rs);
        }
        aircraftRig.radomeMesh.position.y = smoothExplode * 1.48;
        aircraftRig.arrayMesh.position.y = smoothExplode * 0.82;
        aircraftRig.cablingMesh.position.y = smoothExplode * 0.28;

        // 2) Dual Opposite-Facing Window Starlinks (Strictly 2 units: Port -Z & Starboard +Z)
        aircraftRig.windowAntennaGroup.visible = state.showAntenna && isWindowArray;
        if (isWindowArray) {
          const pulseScale = 1 + Math.sin(simTimeSec * 3.5) * 0.08;
          for (const unit of aircraftRig.windowStarlinkUnits) {
            const isSelectedPair = unit.station === state.windowStation;
            unit.group.visible = isSelectedPair;
            if (!isSelectedPair) continue;

            unit.shroudMesh.position.z = smoothExplode * 0.44;
            unit.panelMesh.position.z = smoothExplode * 0.22;
            unit.bracketMesh.position.z = smoothExplode * 0.05;
            unit.highlightRing.visible = state.showAntenna && state.highlightAntennaRoof;
            if (unit.highlightRing.visible) {
              unit.highlightRing.scale.set(
                (unit.station === 'pilot' ? 0.78 : 1.02) * pulseScale,
                (unit.station === 'pilot' ? 0.62 : 0.78) * pulseScale,
                1,
              );
            }
          }
        }

        // Smooth X-Ray Cutaway fuselage opacity for Onboard Network Architecture mode
        const targetXray = state.showNetworkXray ? 1 : 0;
        smoothXray = THREE.MathUtils.damp(smoothXray, targetXray, 5.5, dt);
        const xrayActive = smoothXray > 0.04;
        aircraftRig.networkGroup.visible = xrayActive;
        aircraftRig.roofBackboneGroup.visible = !isWindowArray;
        aircraftRig.windowBackboneGroup.visible = isWindowArray;
        if (isWindowArray) {
          for (const child of aircraftRig.windowBackboneGroup.children) {
            child.visible = child.userData?.station === state.windowStation;
          }
        }

        for (const fMat of aircraftRig.fuselageMaterials) {
          const desiredOpacity = 1 - smoothXray * 0.74;
          const needsTrans = desiredOpacity < 0.99;
          if (fMat.transparent !== needsTrans) {
            fMat.transparent = needsTrans;
            fMat.depthWrite = !needsTrans;
            fMat.needsUpdate = true;
          }
          fMat.opacity = desiredOpacity;
        }

        // Animate onboard network data packets & Wi-Fi AP rings when X-Ray mode is active
        if (xrayActive) {
          const paths = aircraftRig.packetPaths;
          let idx = 0;
          for (let p = 0; p < paths.length; p++) {
            const curve = paths[p];
            for (let k = 0; k < 6; k++) {
              const t = (simTimeSec * 0.45 + k / 6 + p * 0.17) % 1;
              curve.getPointAt(t, _packetPos);
              _packetDummy.position.copy(_packetPos);
              _packetDummy.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.5);
              _packetDummy.updateMatrix();
              aircraftRig.packetMesh.setMatrixAt(idx++, _packetDummy.matrix);
            }
          }
          aircraftRig.packetMesh.instanceMatrix.needsUpdate = true;

          aircraftRig.wifiRings.forEach((ring, rIdx) => {
            const pulse = (simTimeSec * 0.85 + rIdx * 0.33) % 1;
            ring.scale.setScalar(0.75 + pulse * 1.5);
          });
        }

        // Update Satellite Constellation & Dynamic Multi-Aperture Beam Anchors
        aircraftRig.root.updateMatrixWorld(true);

        let satPositions;
        if (isWindowArray) {
          const primarySide: 1 | -1 = camera.position.z < -1.0 ? -1 : 1;
          const oppositeSide: 1 | -1 = primarySide === 1 ? -1 : 1;

          const activePrimary = aircraftRig.windowStarlinkUnits.find(
            (u) => u.station === state.windowStation && u.side === primarySide,
          );
          const activeOpposite = aircraftRig.windowStarlinkUnits.find(
            (u) => u.station === state.windowStation && u.side === oppositeSide,
          );

          (activePrimary ? activePrimary.anchor : aircraftRig.antennaWorldAnchor).getWorldPosition(_antennaWorldPos);
          (activeOpposite ? activeOpposite.anchor : aircraftRig.antennaWorldAnchor).getWorldPosition(_handoffAnchorOpp);

          satPositions = constellation.update(
            simTimeSec,
            dt,
            _antennaWorldPos,
            state.handoffInfo.activeSatelliteId,
            state.handoffInfo.nextSatelliteId,
            state.showSatellites,
            state.showBeams && state.showAntenna,
            undefined,
            _handoffAnchorOpp,
          );
        } else {
          aircraftRig.antennaWorldAnchor.getWorldPosition(_antennaWorldPos);
          satPositions = constellation.update(
            simTimeSec,
            dt,
            _antennaWorldPos,
            state.handoffInfo.activeSatelliteId,
            state.handoffInfo.nextSatelliteId,
            state.showSatellites,
            state.showBeams && state.showAntenna,
          );
        }

        // Throttled live telemetry & orbital handoff state update (every ~380ms for responsive handoffs)
        if (nowMs - lastTelemetryPushMs > 380) {
          lastTelemetryPushMs = nowMs;
          const handoff = selectOptimalSatellite(
            satPositions,
            state.networkCondition,
            previousSatId,
            state.handoffOffset,
          );
          previousSatId = handoff.activeSatelliteId;
          const airlineCfg = AIRLINES[state.airlineId];
          const telemetry = computeFlightTelemetry(
            airlineCfg.aircraft.illustrativeCruiseAltitudeFt,
            airlineCfg.aircraft.illustrativeCruiseSpeedKts,
            airlineCfg.aircraft.illustrativeSeatCount,
            simTimeSec,
            handoff,
            state.networkCondition,
          );
          state.updateLiveTelemetry(telemetry, handoff);
        }
      } else {
        constellation.root.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      unsubscribeStore();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (veilTimer !== null) window.clearTimeout(veilTimer);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      atmosphere.dispose();
      constellation.dispose();
      aircraftRig.dispose();
      cabinRig.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    const airline = AIRLINES[useSimulationStore.getState().airlineId];
    return (
      <div
        data-testid="webgl-fallback"
        className="fixed inset-0 flex items-center justify-center bg-[#050914] p-8 text-center"
      >
        <div className="max-w-xl hud-surface-elevated rounded-xl p-6">
          <img
            src={airline.aircraft.referenceImages.exterior}
            alt={`${airline.name} reference aircraft`}
            referrerPolicy="no-referrer"
            className="w-full h-56 object-cover rounded-lg mb-4"
          />
          <h2 className="text-lg font-semibold text-white mb-2">3D Hardware Acceleration Unavailable</h2>
          <p className="text-sm text-slate-300">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={mountRef}
        data-testid="simulation-canvas-container"
        className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />
      {/* Subtle cinema crossfade veil when transitioning between exterior flight & interior cabin */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-[#050914] opacity-0 z-10"
      />
    </>
  );
}
