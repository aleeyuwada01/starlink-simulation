import * as THREE from 'three';
import type { AirlineId } from '../config/airlines';

function drawRanoEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = radius * 0.1;

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, -Math.PI * 0.72, Math.PI * 0.96);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-radius * 0.08, -radius * 0.14, radius * 0.42, -Math.PI * 0.8, Math.PI * 0.42);
  ctx.lineWidth = radius * 0.11;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-radius * 0.42, -radius * 0.25);
  ctx.quadraticCurveTo(radius * 0.05, -radius * 0.42, radius * 0.34, -radius * 0.05);
  ctx.quadraticCurveTo(radius * 0.04, radius * 0.14, -radius * 0.28, radius * 0.16);
  ctx.quadraticCurveTo(radius * 0.18, radius * 0.22, radius * 0.62, radius * 0.66);
  ctx.lineWidth = radius * 0.1;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-radius * 0.34, radius * 0.06);
  ctx.quadraticCurveTo(radius * 0.05, radius * 0.02, radius * 0.46, radius * 0.42);
  ctx.lineWidth = radius * 0.065;
  ctx.stroke();

  ctx.restore();
}

function drawMaxAirEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  withWhiteDisc = true,
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (withWhiteDisc) {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#12151C';
  ctx.lineWidth = radius * 0.145;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, -Math.PI * 0.85, Math.PI * 0.68);
  ctx.stroke();

  ctx.strokeStyle = '#CE131D';
  ctx.lineWidth = radius * 0.135;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, Math.PI * 0.15, Math.PI * 1.65);
  ctx.stroke();

  ctx.fillStyle = '#CE131D';
  const spikes = 5;
  const outerR = radius * 0.38;
  const innerR = radius * 0.16;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function createFuselageLiveryTexture(
  airlineId: AirlineId,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Base aerospace lacquer off-white calibrated for ACES Filmic lighting (preserves cylindrical shading)
  ctx.fillStyle = '#E4EAF2';
  ctx.fillRect(0, 0, width, height);

  // Subtle metallic skin panel variation & micro-weathering streaks
  for (let i = 0; i < 16; i++) {
    const y = (i / 16) * height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(100, 116, 139, 0.055)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(0, y, width, height / 16);
  }

  // Fine aluminum skin panel seams + subtle fuselage station rings
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.6;
  for (let y = 64; y < height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let x = 96; x < width; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  if (airlineId === 'max') {
    const bellyStart = width * 0.095;
    const bellyEnd = width * 0.405;

    // Rich automotive-grade crimson belly with subtle center sheen
    const redGrad = ctx.createLinearGradient(bellyStart, 0, bellyEnd, 0);
    redGrad.addColorStop(0, '#B81018');
    redGrad.addColorStop(0.5, '#D81822');
    redGrad.addColorStop(1, '#B81018');
    ctx.fillStyle = redGrad;
    ctx.fillRect(bellyStart, 0, bellyEnd - bellyStart, height);

    // Sleek obsidian black mid-cheatline
    ctx.fillStyle = '#11141B';
    ctx.fillRect(bellyStart - 28, 0, 28, height);
    ctx.fillRect(bellyEnd, 0, 28, height);

    // Razor-sharp white pin stripe separating black & crimson
    ctx.fillStyle = '#F5F7FA';
    ctx.fillRect(bellyStart, 0, 5.5, height);
    ctx.fillRect(bellyEnd - 5.5, 0, 5.5, height);
  } else {
    // Rano Air: Deep magenta-crimson lower cheatline & subtle pearl-silver belly
    const bellyGrad = ctx.createLinearGradient(width * 0.12, 0, width * 0.38, 0);
    bellyGrad.addColorStop(0, '#E3E9F0');
    bellyGrad.addColorStop(0.5, '#D7E0EB');
    bellyGrad.addColorStop(1, '#E3E9F0');
    ctx.fillStyle = bellyGrad;
    ctx.fillRect(width * 0.10, 0, width * 0.30, height);

    ctx.fillStyle = '#9E0B46';
    ctx.fillRect(width * 0.078, 0, 15, height);
    ctx.fillRect(width * 0.415, 0, 15, height);
  }

  const drawSideElements = (side: 'starboard' | 'port') => {
    ctx.save();
    const windowX = side === 'starboard' ? width * 0.974 : width * 0.526;
    const textX = side === 'starboard' ? width * 0.928 : width * 0.572;

    // Realistic deeply recessed passenger windows with aluminum frames, dark cabin depth & sky reflection
    const windowCount = airlineId === 'rano' ? 18 : 28;
    const startY = height * 0.15;
    const endY = height * 0.83;
    const stepY = (endY - startY) / (windowCount - 1);

    for (let i = 0; i < windowCount; i++) {
      const wy = startY + i * stepY;

      // Subtle aerodynamic shadow recess around window bezel
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.roundRect(windowX - 16, wy - 9.5, 32, 19, 7);
      ctx.fill();

      // Brushed metallic frame
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(windowX - 14.5, wy - 8.5, 29, 17, 6.5);
      ctx.fill();

      // Deep dark tinted cabin window glass gradient
      const winGrad = ctx.createLinearGradient(windowX - 12, wy - 7, windowX + 12, wy + 7);
      winGrad.addColorStop(0, '#070E1A');
      winGrad.addColorStop(0.55, '#132640');
      winGrad.addColorStop(1, '#09111F');
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.roundRect(windowX - 12, wy - 6.8, 24, 13.6, 5);
      ctx.fill();

      // Crisp upper glass specular glint + occasional warm cabin shade
      ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 235, 195, 0.34)' : 'rgba(186, 230, 253, 0.45)';
      ctx.beginPath();
      ctx.roundRect(windowX - 9, wy - 4.5, 9, 4.5, 2);
      ctx.fill();
    }

    // Forward & Aft boarding doors with realistic handle recess & red safety exit marking
    const doorX = side === 'starboard' ? width * 0.97 : width * 0.53;
    const drawDoor = (dy: number, w: number, h: number) => {
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.58)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(doorX - w / 2, dy, w, h, 8);
      ctx.stroke();

      // Small door porthole window
      ctx.fillStyle = '#0B1626';
      ctx.beginPath();
      ctx.roundRect(doorX - 10, dy + h * 0.35, 14, 10, 4);
      ctx.fill();

      // Red aviation warning arrow stripe
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(doorX + w * 0.12, dy + h * 0.68, 12, 3);
    };
    drawDoor(height * 0.055, 62, 46);
    drawDoor(height * 0.855, 54, 38);

    // Overwing emergency exit outline (mid fuselage)
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(doorX - 24, height * 0.49, 48, 30);

    // Airline title wordmark with crisp paint edges
    ctx.save();
    ctx.translate(textX, height * 0.29);
    ctx.rotate(side === 'starboard' ? -Math.PI / 2 : Math.PI / 2);

    if (airlineId === 'rano') {
      ctx.font = 'italic 800 94px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillStyle = '#A60E49';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Rano Air', 0, 0);
    } else {
      ctx.font = '700 90px Georgia, "Times New Roman", serif';
      ctx.fillStyle = '#12151C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MaxAir', 0, 0);
      const starX = 87;
      const starY = -36;
      ctx.fillStyle = '#D3141E';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 16.5 : 6.8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = starX + Math.cos(a) * r;
        const py = starY + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  };

  drawSideElements('starboard');
  drawSideElements('port');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createWingSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base aerospace light gray composite wing paint
  ctx.fillStyle = '#DCE3EC';
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic aluminum leading edge strip
  const leGrad = ctx.createLinearGradient(0, 0, size * 0.14, 0);
  leGrad.addColorStop(0, '#B8C4D4');
  leGrad.addColorStop(0.5, '#E2E8F0');
  leGrad.addColorStop(1, '#DCE3EC');
  ctx.fillStyle = leGrad;
  ctx.fillRect(0, 0, size * 0.14, size);

  // Darker wing walk / spar composite corridor
  ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
  ctx.fillRect(size * 0.25, 0, size * 0.36, size);

  // Wing panel seams, flap hinges & spoiler outlines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(size * 0.68, 0);
  ctx.lineTo(size * 0.68, size);
  ctx.stroke();

  // Subtle "NO STEP" red hatched aviation stencil lines
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(size * 0.72, size * 0.15, size * 0.2, size * 0.68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTailFinTexture(
  airlineId: AirlineId,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (airlineId === 'rano') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#B61252');
    grad.addColorStop(0.6, '#9E0B46');
    grad.addColorStop(1, '#7D0837');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    drawRanoEmblem(ctx, size * 0.48, size * 0.52, size * 0.245, '#FFFFFF');
  } else {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#DF1722');
    grad.addColorStop(0.65, '#C8111B');
    grad.addColorStop(1, '#9E0D15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#12151C';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, size * 0.31);
    ctx.lineTo(0, size * 0.13);
    ctx.closePath();
    ctx.fill();

    drawMaxAirEmblem(ctx, size * 0.48, size * 0.52, size * 0.255, true);
  }

  // Subtle vertical rudder hinge seam line for aerospace realism
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size * 0.30, 0);
  ctx.lineTo(size * 0.18, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createHeadrestTexture(
  airlineId: AirlineId,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Woven linen white antimacassar headrest cover with realistic subtle fold shading
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.5, '#F6F8FB');
  grad.addColorStop(1, '#E8EDF4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle stitched hem border
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, width - 32, height - 32);
  ctx.setLineDash([]);

  if (airlineId === 'rano') {
    drawRanoEmblem(ctx, width * 0.5, height * 0.40, 96, '#A60E49');
    ctx.font = 'italic 700 48px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillStyle = '#A60E49';
    ctx.textAlign = 'center';
    ctx.fillText('Rano Air', width * 0.5, height * 0.78);
  } else {
    drawMaxAirEmblem(ctx, width * 0.5, height * 0.40, 108, false);
    ctx.font = '700 50px Georgia, serif';
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'center';
    ctx.fillText('MaxAir', width * 0.5, height * 0.79);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  // Upgrade headrest cover asynchronously with the official attached emblem artwork
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 16, width - 32, height - 32);
      ctx.setLineDash([]);

      const logoSize = 220;
      ctx.drawImage(img, (width - logoSize) / 2, 62, logoSize, logoSize);

      ctx.textAlign = 'center';
      if (airlineId === 'rano') {
        ctx.font = 'italic 800 50px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillStyle = '#A60E49';
        ctx.fillText('Rano Air', width * 0.5, height * 0.80);
      } else {
        ctx.font = '700 52px Georgia, serif';
        ctx.fillStyle = '#1E293B';
        ctx.fillText('MaxAir', width * 0.5, height * 0.80);
      }
      tex.needsUpdate = true;
    };
    img.src =
      airlineId === 'rano'
        ? '/assets/aistudio/images__40__99e12d97.jpg'
        : '/assets/aistudio/dvRjdpvf_400x400_c108c4de.jpg';
  }

  return tex;
}

export function createSeatFabricTexture(baseHex: string, isLeather: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (isLeather) {
    // Subtle stitched leather grain & vertical bolster seam lines
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect((i * 47) % size, (i * 89) % size, 3, 2);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(22, 12, size - 44, size - 24);
  } else {
    // Woven airline tweed/fabric micro-pattern
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < size; y += 6) {
      for (let x = (y % 12 === 0 ? 0 : 3); x < size; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let y = 3; y < size; y += 6) {
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createDeviceScreenTexture(kind: 'browsing' | 'streaming' | 'videocall' | 'productivity'): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  // Top browser/app bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, w, 20);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(10, 7, 50, 6);

  if (kind === 'streaming') {
    const grad = ctx.createLinearGradient(0, 20, w, h);
    grad.addColorStop(0, '#0C4A6E');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#7C2D12');
    ctx.fillStyle = grad;
    ctx.fillRect(8, 26, w - 16, h - 42);
    // Play progress bar
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(8, h - 12, (w - 16) * 0.62, 4);
  } else if (kind === 'videocall') {
    // 2x2 live executive video grid
    const cols = ['#1E3A5F', '#14532D', '#312E81', '#334155'];
    for (let i = 0; i < 4; i++) {
      const gx = 8 + (i % 2) * 122;
      const gy = 26 + Math.floor(i / 2) * 62;
      ctx.fillStyle = cols[i];
      ctx.fillRect(gx, gy, 116, 56);
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(gx + 58, gy + 22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(gx + 40, gy + 36, 36, 16);
    }
  } else if (kind === 'productivity') {
    // Cloud document + charts
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(8, 26, w - 16, h - 34);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(18, 36, 90, 12);
    ctx.fillStyle = '#94A3B8';
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(18, 58 + r * 14, 110, 6);
    }
    ctx.fillStyle = '#10B981';
    ctx.fillRect(150, 72, 18, 48);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(176, 52, 18, 68);
    ctx.fillStyle = '#6366F1';
    ctx.fillRect(202, 64, 18, 56);
  } else {
    // News / web browsing portal
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(8, 26, w - 16, h - 34);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(16, 36, 140, 14);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(16, 58, 100, 44);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(126, 58, 104, 8);
    ctx.fillRect(126, 72, 92, 8);
    ctx.fillRect(126, 86, 98, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAeroPanelBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#626262';
  ctx.lineWidth = 2;
  for (let i = 0; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle rivet lines along panel edges
  ctx.fillStyle = '#9A9A9A';
  for (let y = 8; y < size; y += 64) {
    for (let x = 6; x < size; x += 12) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

export function createPhasedArrayGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 16; y < size - 16; y += step) {
    for (let x = 16; x < size - 16; x += step) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.fillStyle = '#38BDF8';
      ctx.globalAlpha = 0.28;
      ctx.fillRect(x + 6, y + 6, step - 12, step - 12);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 4, y + 4, step - 8, step - 8);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
