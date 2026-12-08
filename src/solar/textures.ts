import * as THREE from 'three';
import { BiomePreset } from './types';

function createSeededNoise(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTrackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededNoise(4217);

  // Weathered desert slate base
  ctx.fillStyle = '#2d292a';
  ctx.fillRect(0, 0, w, h);

  // Subtle alloy panel grid
  ctx.fillStyle = '#332e2f';
  for (let y = 0; y < h; y += 128) {
    ctx.fillRect(104, y + 3, w - 208, 122);
  }

  // Wind-swept sand drift along outer shoulders
  const leftGrad = ctx.createLinearGradient(0, 0, 220, 0);
  leftGrad.addColorStop(0, 'rgba(204, 130, 82, 0.96)');
  leftGrad.addColorStop(0.42, 'rgba(196, 122, 76, 0.65)');
  leftGrad.addColorStop(1, 'rgba(196, 122, 76, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 220, h);

  const rightGrad = ctx.createLinearGradient(w, 0, w - 220, 0);
  rightGrad.addColorStop(0, 'rgba(204, 130, 82, 0.96)');
  rightGrad.addColorStop(0.42, 'rgba(196, 122, 76, 0.65)');
  rightGrad.addColorStop(1, 'rgba(196, 122, 76, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(w - 220, 0, 220, h);

  // Crisp amber/cream boundary guide rails painted on runway
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(108, 0, 14, h);
  ctx.fillRect(w - 122, 0, 14, h);

  // Inner subtle lane stripes
  ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
  for (let y = 0; y < h; y += 128) {
    ctx.fillRect(w * 0.34 - 3, y + 18, 6, 70);
    ctx.fillRect(w * 0.66 - 3, y + 18, 6, 70);
  }

  // Forward speed chevrons down center lane
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 64; y < h; y += 256) {
    ctx.beginPath();
    ctx.moveTo(w / 2 - 42, y + 26);
    ctx.lineTo(w / 2, y - 16);
    ctx.lineTo(w / 2 + 42, y + 26);
    ctx.stroke();
  }

  // Horizontal expansion seams
  ctx.fillStyle = 'rgba(12, 10, 12, 0.45)';
  for (let y = 0; y < h; y += 128) {
    ctx.fillRect(104, y, w - 208, 3);
  }

  // Fine mineral grain & worn tire/scorch dust
  for (let i = 0; i < 6500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const alpha = 0.03 + rand() * 0.05;
    ctx.fillStyle = rand() > 0.45 ? `rgba(245, 208, 169, ${alpha})` : `rgba(15, 12, 14, ${alpha})`;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 20);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSandstoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededNoise(9031);

  const bands = [
    '#9c472e',
    '#b85c38',
    '#c97044',
    '#823724',
    '#d48351',
    '#a34e32',
    '#6f2e1f',
    '#bf683f',
  ];

  // Horizontal stratified rock layers
  let y = 0;
  let bandIdx = 0;
  while (y < h) {
    const thickness = 14 + Math.floor(rand() * 34);
    ctx.fillStyle = bands[bandIdx % bands.length];
    ctx.fillRect(0, y, w, thickness + 2);

    // Subtle wavy sediment line
    ctx.fillStyle = 'rgba(42, 16, 10, 0.24)';
    ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = 'rgba(255, 214, 170, 0.14)';
    ctx.fillRect(0, y + 2, w, 2);

    y += thickness;
    bandIdx += 1 + Math.floor(rand() * 2);
  }

  // Fine sandstone speckle & vertical erosion streaks
  for (let i = 0; i < 45; i++) {
    const sx = rand() * w;
    const sw = 4 + rand() * 14;
    ctx.fillStyle = `rgba(38, 16, 12, ${0.06 + rand() * 0.08})`;
    ctx.fillRect(sx, 0, sw, h);
  }

  for (let i = 0; i < 3200; i++) {
    const px = rand() * w;
    const py = rand() * h;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(255, 224, 185, 0.08)' : 'rgba(30, 12, 8, 0.11)';
    ctx.fillRect(px, py, 2 + rand() * 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createDesertFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededNoise(1337);

  ctx.fillStyle = '#c47b4e';
  ctx.fillRect(0, 0, w, h);

  // Subtle wind-carved sand ripples
  for (let y = 0; y < h; y += 16) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 16);
    grad.addColorStop(0, 'rgba(255, 224, 185, 0.12)');
    grad.addColorStop(0.5, 'rgba(130, 62, 32, 0.14)');
    grad.addColorStop(1, 'rgba(255, 224, 185, 0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, 16);
  }

  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,232,200,0.08)' : 'rgba(80,35,18,0.09)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 32);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(8, 6, 10, 0.78)');
  grad.addColorStop(0.55, 'rgba(8, 6, 10, 0.35)');
  grad.addColorStop(1, 'rgba(8, 6, 10, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createSkyTexture(
  preset: Pick<BiomePreset, 'skyTop' | 'skyMid' | 'skyHorizon' | 'sunColor'>
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, preset.skyTop);
  grad.addColorStop(0.36, preset.skyMid);
  grad.addColorStop(0.54, preset.skyHorizon);
  grad.addColorStop(1, preset.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Radiant desert sun glow centered forward on the horizon
  const sunX = w * 0.5;
  const sunY = h * 0.46;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
  glow.addColorStop(0, preset.sunColor);
  glow.addColorStop(0.14, 'rgba(255, 232, 182, 0.78)');
  glow.addColorStop(0.45, 'rgba(255, 180, 110, 0.24)');
  glow.addColorStop(1, 'rgba(255, 180, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Subtle high-altitude wispy clouds
  ctx.fillStyle = 'rgba(255, 236, 212, 0.08)';
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 193) % w);
    const cy = h * (0.24 + (i % 4) * 0.045);
    const rw = 90 + (i % 3) * 65;
    const rh = 6 + (i % 2) * 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRampChevronTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 52; y < h; y += 78) {
    ctx.beginPath();
    ctx.moveTo(46, y + 30);
    ctx.lineTo(w / 2, y - 16);
    ctx.lineTo(w - 46, y + 30);
    ctx.stroke();
  }

  // Metallic side edges
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 16, h);
  ctx.fillRect(w - 16, 0, 16, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
