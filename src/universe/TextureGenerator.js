import * as THREE from 'three';

/**
 * Deterministic PRNG + 2D Fractal Brownian Motion noise for rich procedural
 * planetary PBR maps (albedo, bump, roughness, emissive, clouds, rings).
 */
function hash2(ix, iy, seed) {
  let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed, octaves = 5) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return val / norm;
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k)
  ];
}

export function generatePlanetTextures(type, seed = 101) {
  const w = 512;
  const h = 256;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');
  const bImg = bCtx.createImageData(w, h);

  const emissiveCanvas = type === 'lava' || type === 'alien' ? document.createElement('canvas') : null;
  let eCtx = null;
  let eImg = null;
  if (emissiveCanvas) {
    emissiveCanvas.width = w;
    emissiveCanvas.height = h;
    eCtx = emissiveCanvas.getContext('2d');
    eImg = eCtx.createImageData(w, h);
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = Math.abs(v - 0.5) * 2; // 0 at equator, 1 at poles

    for (let x = 0; x < w; x++) {
      const u = x / w;
      // Seamless horizontal wrapping via cylindrical sampling approximation
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.4 + 4.0;
      const nz = Math.sin(angle) * 2.4 + 4.0;
      const ny = v * 4.8;

      const n1 = fbm(nx + ny * 0.15, nz + ny * 0.9, seed, 5);
      const n2 = fbm(nx * 2.2 + 12, nz * 2.2 + ny * 1.8, seed + 77, 4);
      const idx = (y * w + x) * 4;

      let rgb = [128, 128, 128];
      let bump = n1;
      let emit = [0, 0, 0];

      if (type === 'earth') {
        if (lat > 0.84 - n2 * 0.1) {
          rgb = [235, 244, 255]; // Polar ice caps
          bump = 0.72;
        } else if (n1 < 0.49) {
          const depth = n1 / 0.49;
          rgb = lerpColor([10, 38, 105], [24, 118, 196], depth); // Deep & shallow oceans
          bump = 0.15;
        } else {
          const elev = (n1 - 0.49) / 0.51;
          if (elev < 0.14) rgb = lerpColor([194, 178, 128], [62, 134, 72], elev / 0.14);
          else if (elev < 0.65) rgb = lerpColor([38, 120, 62], [96, 114, 62], (elev - 0.14) / 0.51);
          else rgb = lerpColor([110, 100, 92], [225, 232, 238], (elev - 0.65) / 0.35);
          bump = 0.35 + elev * 0.65;
        }
      } else if (type === 'desert') {
        const ridge = Math.abs(n2 - 0.5) * 2;
        const val = n1 * 0.7 + ridge * 0.3;
        rgb = lerpColor([142, 48, 22], [238, 148, 72], val);
        if (val > 0.72) rgb = lerpColor(rgb, [248, 196, 128], (val - 0.72) / 0.28);
        bump = val;
      } else if (type === 'ice') {
        const crack = Math.abs(n2 - 0.5) * 2;
        if (crack < 0.12) {
          rgb = lerpColor([28, 116, 168], [96, 198, 240], crack / 0.12);
          bump = 0.2;
        } else {
          rgb = lerpColor([175, 224, 248], [246, 252, 255], n1);
          bump = 0.45 + n1 * 0.55;
        }
      } else if (type === 'lava') {
        const fissure = Math.abs(n2 - 0.5) * 2;
        if (fissure < 0.16) {
          const heat = 1 - fissure / 0.16;
          rgb = lerpColor([190, 35, 10], [255, 215, 70], heat);
          emit = lerpColor([160, 20, 0], [255, 180, 40], heat);
          bump = 0.15;
        } else {
          rgb = lerpColor([24, 20, 24], [62, 46, 44], n1);
          bump = 0.4 + n1 * 0.6;
        }
      } else if (type === 'gas') {
        const swirl = (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.06;
        const band = Math.sin((v + swirl) * Math.PI * 12) * 0.5 + 0.5;
        const cA = lerpColor([124, 68, 36], [235, 178, 106], band);
        rgb = lerpColor(cA, [252, 224, 175], n2 * 0.45);
        // Great storm vortex
        const dx = u - 0.38;
        const dy = (v - 0.62) * 2.1;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.11) {
          rgb = lerpColor([215, 78, 42], rgb, d / 0.11);
        }
        bump = 0.35 + band * 0.25;
      } else if (type === 'ringed') {
        const swirl = (n1 - 0.5) * 0.09;
        const band = Math.sin((v + swirl) * Math.PI * 14) * 0.5 + 0.5;
        rgb = lerpColor([36, 128, 134], [198, 228, 208], band * 0.8 + n2 * 0.2);
        bump = 0.4 + band * 0.2;
      } else if (type === 'alien') {
        if (n1 < 0.48) {
          rgb = lerpColor([22, 12, 54], [68, 28, 138], n1 / 0.48);
          bump = 0.2;
        } else {
          rgb = lerpColor([72, 26, 122], [186, 68, 228], (n1 - 0.48) / 0.52);
          bump = 0.4 + n1 * 0.55;
          if (n2 > 0.64) {
            emit = [190, 60, 255];
          }
        }
      } else {
        // Moon / rocky body
        const crater = Math.pow(n2, 1.5);
        rgb = lerpColor([92, 98, 110], [186, 194, 206], n1 * 0.7 + crater * 0.3);
        bump = n1 * 0.7 + crater * 0.3;
      }

      aImg.data[idx] = rgb[0];
      aImg.data[idx + 1] = rgb[1];
      aImg.data[idx + 2] = rgb[2];
      aImg.data[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round(bump * 255)));
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      if (eImg) {
        eImg.data[idx] = emit[0];
        eImg.data[idx + 1] = emit[1];
        eImg.data[idx + 2] = emit[2];
        eImg.data[idx + 3] = 255;
      }
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  let emissiveMap = null;
  if (eImg && eCtx) {
    eCtx.putImageData(eImg, 0, 0);
    emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
  }

  return { map, bumpMap, emissiveMap };
}

export function generateCloudTexture(seed = 505) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const angle = u * Math.PI * 2;
      const n = fbm(Math.cos(angle) * 3.0 + 5, Math.sin(angle) * 3.0 + v * 5.0, seed, 5);
      const alpha = Math.max(0, Math.min(255, Math.round((n - 0.44) * 580)));
      const idx = (y * w + x) * 4;
      img.data[idx] = 248;
      img.data[idx + 1] = 252;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function generateRingTexture() {
  const w = 512;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  for (let x = 0; x < w; x++) {
    const t = x / w;
    // Concentric ringlets + Cassini-style gaps
    const wave = Math.sin(t * 95) * 0.35 + Math.sin(t * 210) * 0.2 + 0.55;
    const gap = (t > 0.48 && t < 0.55) || (t > 0.78 && t < 0.81) ? 0.12 : 1.0;
    const edgeFade = Math.sin(t * Math.PI);
    const alpha = Math.max(0, Math.min(1, wave * gap * edgeFade * 0.92));

    const r = Math.round(145 + t * 80);
    const g = Math.round(215 + Math.sin(t * 25) * 25);
    const b = Math.round(220 - t * 40);
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function generateSoftSpriteTexture(innerColor = 'rgba(255,255,255,1)', midColor = 'rgba(255,255,255,0.45)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
