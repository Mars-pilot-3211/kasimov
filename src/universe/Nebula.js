import * as THREE from 'three';

/**
 * Volumetric-looking cosmic nebulas using layered additive FBM sprite clouds
 * in blue, purple, pink, cyan, and orange without harming FPS.
 */
export class Nebula {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cloudSprites = [];
    this.cloudTexture = this._createNebulaCloudTexture();

    const regions = [
      { center: [2200, 480, -3200], colors: ['#6366f1', '#ec4899', '#38bdf8'], radius: 1300, count: 16 },
      { center: [-3100, 320, 2100], colors: ['#22d3ee', '#3b82f6', '#a855f7'], radius: 1450, count: 16 },
      { center: [-1900, -480, -2600], colors: ['#f97316', '#ec4899', '#8b5cf6'], radius: 1200, count: 14 },
      { center: [2800, -300, 2400], colors: ['#06b6d4', '#818cf8', '#f472b6'], radius: 1350, count: 14 }
    ];

    regions.forEach((region) => {
      this._spawnNebulaRegion(region);
    });
  }

  _createNebulaCloudTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);
    // Overlapping soft radial wisps to mimic rich gaseous nebula clouds
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 14 + (i % 4) * 14;
      const cx = size / 2 + Math.cos(ang) * dist;
      const cy = size / 2 + Math.sin(ang) * dist;
      const r = 56 + (i % 3) * 26;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.16)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _spawnNebulaRegion(region) {
    const [cx, cy, cz] = region.center;
    for (let i = 0; i < region.count; i++) {
      const col = region.colors[i % region.colors.length];
      const mat = new THREE.SpriteMaterial({
        map: this.cloudTexture,
        color: col,
        transparent: true,
        opacity: 0.24 + Math.random() * 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const sprite = new THREE.Sprite(mat);
      const r = Math.random() * region.radius;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.55;

      sprite.position.set(
        cx + Math.cos(theta) * Math.cos(phi) * r,
        cy + Math.sin(phi) * r * 0.65,
        cz + Math.sin(theta) * Math.cos(phi) * r
      );

      const scale = 1200 + Math.random() * 1450;
      sprite.scale.set(scale, scale * (0.7 + Math.random() * 0.5), 1);
      sprite.userData.rotSpeed = (Math.random() - 0.5) * 0.06;
      this.group.add(sprite);
      this.cloudSprites.push(sprite);
    }
  }

  update(dt) {
    for (const s of this.cloudSprites) {
      s.material.rotation += s.userData.rotSpeed * dt;
    }
  }
}
