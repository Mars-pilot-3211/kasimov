import * as THREE from 'three';
import { generateSoftSpriteTexture } from './TextureGenerator.js';

/**
 * Multi-tier procedural starfield, distant spiral galaxies, and cosmic dust particles.
 */
export class Starfield {
  constructor(scene, starMultiplier = 1.0) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.spriteTex = generateSoftSpriteTexture('rgba(255,255,255,1)', 'rgba(210,230,255,0.45)');
    this.dustField = null;
    this.galaxies = [];

    this._buildDeepStars(Math.round(5200 * starMultiplier));
    this._buildBrightStars(Math.round(900 * starMultiplier));
    this._buildDistantGalaxies();
    this._buildCosmicDust(Math.round(450 * starMultiplier));
  }

  _buildDeepStars(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#dbeafe'),
      new THREE.Color('#93c5fd'),
      new THREE.Color('#fef3c7'),
      new THREE.Color('#fed7aa'),
      new THREE.Color('#f5d0fe')
    ];

    for (let i = 0; i < count; i++) {
      const r = 9000 + Math.random() * 14000;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const i3 = i * 3;
      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = r * Math.cos(phi);

      const col = palette[Math.floor(Math.random() * palette.length)];
      const brightness = 0.55 + Math.random() * 0.45;
      colors[i3] = col.r * brightness;
      colors[i3 + 1] = col.g * brightness;
      colors[i3 + 2] = col.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 26,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      depthWrite: false
    });

    this.deepStars = new THREE.Points(geo, mat);
    this.group.add(this.deepStars);
  }

  _buildBrightStars(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#7dd3fc'),
      new THREE.Color('#fde68a'),
      new THREE.Color('#f9a8d4')
    ];

    for (let i = 0; i < count; i++) {
      const r = 6500 + Math.random() * 9500;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const i3 = i * 3;
      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = r * Math.cos(phi);

      const col = palette[Math.floor(Math.random() * palette.length)];
      colors[i3] = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 78,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.brightStars = new THREE.Points(geo, mat);
    this.group.add(this.brightStars);
  }

  _buildDistantGalaxies() {
    const configs = [
      { pos: [6200, 3200, -9500], rot: [0.5, 0.3, 0.8], core: '#c084fc', rim: '#38bdf8', scale: 1.4 },
      { pos: [-8800, -2400, 6800], rot: [-0.4, 0.7, 0.2], core: '#fb923c', rim: '#f472b6', scale: 1.1 },
      { pos: [2400, -5200, 8800], rot: [0.9, -0.2, 0.4], core: '#22d3ee', rim: '#818cf8', scale: 1.25 }
    ];

    configs.forEach((cfg) => {
      const count = 900;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const coreCol = new THREE.Color(cfg.core);
      const rimCol = new THREE.Color(cfg.rim);
      const arms = 3;

      for (let i = 0; i < count; i++) {
        const radius = Math.pow(Math.random(), 0.75) * 1800 * cfg.scale;
        const armAngle = ((i % arms) / arms) * Math.PI * 2;
        const spin = radius * 0.0042;
        const scatter = (Math.random() - 0.5) * (160 + radius * 0.22);

        const x = Math.cos(armAngle + spin) * radius + scatter;
        const z = Math.sin(armAngle + spin) * radius + scatter;
        const y = (Math.random() - 0.5) * (180 * (1 - radius / (2200 * cfg.scale)));

        const i3 = i * 3;
        positions[i3] = x;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z;

        const mixed = coreCol.clone().lerp(rimCol, radius / (1800 * cfg.scale));
        colors[i3] = mixed.r;
        colors[i3 + 1] = mixed.g;
        colors[i3 + 2] = mixed.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mat = new THREE.PointsMaterial({
        size: 52,
        map: this.spriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const galaxy = new THREE.Points(geo, mat);
      galaxy.position.set(...cfg.pos);
      galaxy.rotation.set(...cfg.rot);
      this.group.add(galaxy);
      this.galaxies.push(galaxy);
    });
  }

  _buildCosmicDust(count) {
    this.dustCount = count;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 280;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 280;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa5f3fc,
      size: 0.65,
      map: this.spriteTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.dustField = new THREE.Points(geo, mat);
    this.dustField.frustumCulled = false;
    this.scene.add(this.dustField);
  }

  update(dt, shipPos) {
    this.group.rotation.y += dt * 0.0012;
    for (const g of this.galaxies) {
      g.rotation.y += dt * 0.015;
    }

    // Wrap local cosmic dust box seamlessly around player ship for depth cues
    if (this.dustField && shipPos) {
      const posAttr = this.dustField.geometry.attributes.position;
      const arr = posAttr.array;
      const halfX = 140;
      const halfY = 100;
      const halfZ = 140;
      for (let i = 0; i < this.dustCount; i++) {
        const i3 = i * 3;
        if (arr[i3] - shipPos.x > halfX) arr[i3] -= halfX * 2;
        else if (arr[i3] - shipPos.x < -halfX) arr[i3] += halfX * 2;

        if (arr[i3 + 1] - shipPos.y > halfY) arr[i3 + 1] -= halfY * 2;
        else if (arr[i3 + 1] - shipPos.y < -halfY) arr[i3 + 1] += halfY * 2;

        if (arr[i3 + 2] - shipPos.z > halfZ) arr[i3 + 2] -= halfZ * 2;
        else if (arr[i3 + 2] - shipPos.z < -halfZ) arr[i3 + 2] += halfZ * 2;
      }
      posAttr.needsUpdate = true;
    }
  }
}
