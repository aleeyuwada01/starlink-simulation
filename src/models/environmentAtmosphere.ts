import * as THREE from 'three';

export interface AtmosphereRig {
  root: THREE.Group;
  update: (simTimeSec: number, isPlaying: boolean, visible: boolean) => void;
  dispose: () => void;
}

interface CloudSpriteSeed {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  baseX: number;
  y: number;
  z: number;
  speed: number;
  baseOpacity: number;
}

/**
 * Generates a rich, painterly multi-puff volumetric cumulus cloud sprite texture
 * with sunlit warm-white crowns and cool atmospheric blue-slate undersides.
 */
function createCumulusPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const puffs = [
    // Cool shaded underside puffs
    { x: 128, y: 158, r: 74, c0: 'rgba(138, 168, 204, 0.52)', c1: 'rgba(104, 138, 180, 0.0)' },
    { x: 86, y: 150, r: 58, c0: 'rgba(150, 178, 212, 0.48)', c1: 'rgba(116, 148, 188, 0.0)' },
    { x: 172, y: 152, r: 60, c0: 'rgba(148, 176, 210, 0.48)', c1: 'rgba(116, 148, 188, 0.0)' },
    // Mid-body bright white cumulus puffs
    { x: 96, y: 124, r: 64, c0: 'rgba(244, 248, 255, 0.72)', c1: 'rgba(220, 232, 248, 0.0)' },
    { x: 162, y: 126, r: 62, c0: 'rgba(246, 249, 255, 0.70)', c1: 'rgba(220, 232, 248, 0.0)' },
    { x: 128, y: 118, r: 72, c0: 'rgba(255, 253, 249, 0.78)', c1: 'rgba(235, 242, 252, 0.0)' },
    // Sunlit golden-white upper ridge highlights
    { x: 116, y: 92, r: 52, c0: 'rgba(255, 250, 238, 0.84)', c1: 'rgba(255, 246, 230, 0.0)' },
    { x: 152, y: 100, r: 44, c0: 'rgba(255, 246, 224, 0.76)', c1: 'rgba(255, 242, 218, 0.0)' },
    { x: 84, y: 110, r: 42, c0: 'rgba(255, 252, 245, 0.68)', c1: 'rgba(240, 245, 255, 0.0)' },
  ];

  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.08, p.x, p.y, p.r);
    g.addColorStop(0, p.c0);
    g.addColorStop(0.62, p.c0.replace(/[\d.]+\)$/, '0.26)'));
    g.addColorStop(1, p.c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildAtmosphereEnvironment(): AtmosphereRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const sunDirection = new THREE.Vector3(0.62, 0.17, -0.76).normalize();

  // 1. Cinematic Golden-Hour Stratosphere Sky Dome (Orbital Indigo -> Rich Azure -> Luminous Sunlit Horizon)
  const skyGeo = new THREE.SphereGeometry(240, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color('#041028') },
      uUpperSkyColor: { value: new THREE.Color('#0B3F82') },
      uLowerSkyColor: { value: new THREE.Color('#3B82C4') },
      uHorizonColor: { value: new THREE.Color('#A8D4F0') },
      uSunWarmColor: { value: new THREE.Color('#FFCB85') },
      uSunCoreColor: { value: new THREE.Color('#FFF6E3') },
      uSunDir: { value: sunDirection },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uUpperSkyColor;
      uniform vec3 uLowerSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunWarmColor;
      uniform vec3 uSunCoreColor;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col;
        if (h >= 0.0) {
          float tLow = smoothstep(0.0, 0.16, h);
          float tMid = smoothstep(0.10, 0.44, h);
          float tTop = smoothstep(0.35, 0.85, h);
          col = mix(uHorizonColor, uLowerSkyColor, tLow);
          col = mix(col, uUpperSkyColor, tMid);
          col = mix(col, uZenithColor, tTop);
        } else {
          float tBelow = smoothstep(0.0, -0.32, h);
          col = mix(uHorizonColor * 0.92, vec3(0.04, 0.14, 0.28), tBelow);
        }

        // Golden-hour Mie atmospheric scattering glow around sun azimuth
        float sunCos = max(dot(vDir, uSunDir), 0.0);
        float horizonBand = exp(-abs(h - 0.03) * 7.5);
        col += uSunWarmColor * pow(sunCos, 4.0) * (0.28 + 0.46 * horizonBand);
        col += uSunCoreColor * pow(sunCos, 48.0) * 0.58;
        col += uSunCoreColor * smoothstep(0.9985, 0.9997, sunCos) * 0.9;

        // Crisp atmospheric horizon scattering veil
        col += vec3(0.45, 0.72, 0.95) * exp(-abs(h) * 14.0) * 0.14;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Subtle High-Altitude Orbital Stars in Upper Dark Zenith
  const starCount = 340;
  const starPositions = new Float32Array(starCount * 3);
  let starSeed = 9187;
  const sRand = () => {
    starSeed = (starSeed * 16807) % 2147483647;
    return (starSeed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = sRand() * Math.PI * 2;
    const phi = sRand() * Math.PI * 0.34;
    const r = 190 + sRand() * 20;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.65,
    transparent: true,
    opacity: 0.55,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);
  disposables.push(starGeo, starMat);

  // 3. Curved Ocean / Earth Horizon Globe far below clouds
  const earthGeo = new THREE.SphereGeometry(225, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const earthMat = new THREE.MeshStandardMaterial({
    color: 0x0f3b6b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const earthCurve = new THREE.Mesh(earthGeo, earthMat);
  earthCurve.position.set(0, -252, 0);
  root.add(earthCurve);
  disposables.push(earthGeo, earthMat);

  // 4. Lightweight Volumetric-Style GLSL FBM Cumulus Cloud Sea (Animated Scrolling Stratosphere Deck)
  const cloudSeaGeo = new THREE.PlaneGeometry(620, 620, 1, 1);
  const cloudSeaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uScroll: { value: 0 },
      uSunDir2D: { value: new THREE.Vector2(0.62, -0.76).normalize() },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uScroll;
      uniform vec2 uSunDir2D;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Fast 3-octave FBM (great visual density & fast on software WebGL)
      float fbm(vec2 p) {
        float v = 0.0;
        v += 0.54 * noise(p);
        p = p * 2.05 + vec2(17.3, 9.2);
        v += 0.30 * noise(p);
        p = p * 2.08 + vec2(4.1, 23.7);
        v += 0.16 * noise(p);
        return v;
      }

      void main() {
        vec2 p = vWorldPos.xz * 0.036 + vec2(uScroll * 0.045, 0.0);
        float d = fbm(p);
        float dSun = fbm(p + uSunDir2D * 0.36);

        // Soft cloud billow coverage
        float cloudMask = smoothstep(0.24, 0.74, d);

        // Directional sunlit ridge shading vs cool blue-slate cloud troughs
        float ridge = clamp((d - dSun) * 2.3 + 0.54, 0.0, 1.0);
        vec3 deepTrough = vec3(0.42, 0.56, 0.74);
        vec3 midCloud = vec3(0.84, 0.90, 0.96);
        vec3 sunlitCrest = vec3(1.0, 0.96, 0.88);

        vec3 cloudCol = mix(deepTrough, midCloud, smoothstep(0.18, 0.65, ridge));
        cloudCol = mix(cloudCol, sunlitCrest, smoothstep(0.58, 0.94, ridge));

        // Warm golden horizon reflection toward the sun azimuth
        float radialDist = length(vWorldPos.xz) / 300.0;
        vec2 dir2D = normalize(vWorldPos.xz + vec2(0.0001));
        float towardSun = max(dot(dir2D, uSunDir2D), 0.0);
        cloudCol = mix(cloudCol, vec3(1.0, 0.85, 0.64), pow(towardSun, 2.2) * radialDist * 0.55);

        // Blend distant edges smoothly into atmospheric horizon mist
        vec3 horizonMist = mix(vec3(0.55, 0.74, 0.92), vec3(0.98, 0.82, 0.62), pow(towardSun, 2.5) * 0.65);
        cloudCol = mix(cloudCol, horizonMist, smoothstep(0.48, 0.95, radialDist));

        float edgeFade = 1.0 - smoothstep(0.78, 1.0, radialDist);
        float alpha = clamp(cloudMask * 0.94 + radialDist * 0.42, 0.0, 0.98) * edgeFade;

        gl_FragColor = vec4(cloudCol, alpha);
      }
    `,
  });
  const cloudSea = new THREE.Mesh(cloudSeaGeo, cloudSeaMat);
  cloudSea.rotation.x = -Math.PI / 2;
  cloudSea.position.y = -13.0;
  root.add(cloudSea);
  disposables.push(cloudSeaGeo, cloudSeaMat);

  // 5. 68 Volumetric Multi-Puff 3D Parallax Cumulus Cloud Sprites Drifting Beneath the Wings
  const puffTex = createCumulusPuffTexture();
  disposables.push(puffTex);

  const cloudSprites: CloudSpriteSeed[] = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const spriteCount = 68;
  for (let i = 0; i < spriteCount; i++) {
    const angle = (i / spriteCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const dist = 10 + Math.pow(rand(), 0.72) * 86;
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist;
    const cy = -6.0 - rand() * 5.2;

    const scaleX = 11.5 + rand() * 14.0;
    const scaleY = 5.0 + rand() * 5.5;

    const shade = 0.90 + rand() * 0.1;
    const baseOpacity = 0.42 + rand() * 0.28;
    const mat = new THREE.SpriteMaterial({
      map: puffTex,
      color: new THREE.Color(shade, shade * 0.985, Math.min(1, shade * 0.97)),
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(cx, cy, cz);
    sprite.scale.set(scaleX, scaleY, 1);
    root.add(sprite);
    disposables.push(mat);

    cloudSprites.push({
      sprite,
      mat,
      baseX: cx,
      y: cy,
      z: cz,
      speed: 5.5 + rand() * 2.4,
      baseOpacity,
    });
  }

  let scrollOffset = 0;
  let lastTime = 0;

  const update = (simTimeSec: number, isPlaying: boolean, visible: boolean) => {
    root.visible = visible;
    if (!visible) return;

    const dt = Math.max(0, Math.min(0.08, simTimeSec - lastTime));
    lastTime = simTimeSec;
    if (isPlaying) {
      scrollOffset += dt * 7.2;
    }

    cloudSeaMat.uniforms.uScroll.value = scrollOffset;

    const span = 180;
    const halfSpan = span * 0.5;
    for (let i = 0; i < cloudSprites.length; i++) {
      const c = cloudSprites[i];
      let x = (c.baseX - scrollOffset * (c.speed / 6.5) + halfSpan) % span;
      if (x < 0) x += span;
      x -= halfSpan;
      c.sprite.position.set(x, c.y, c.z);

      // Smooth fade at wrap boundaries so clouds never pop in or out
      const edgeNorm = Math.min(1, Math.abs(x) / halfSpan);
      const edgeFade = edgeNorm < 0.72 ? 1 : Math.max(0, 1 - (edgeNorm - 0.72) / 0.28);
      c.mat.opacity = c.baseOpacity * edgeFade * edgeFade;
    }
  };

  update(0, false, true);

  return {
    root,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
