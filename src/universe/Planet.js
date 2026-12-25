import * as THREE from 'three';
import { generateCloudTexture, generatePlanetTextures, generateRingTexture, generateSoftSpriteTexture } from './TextureGenerator.js';

const ATMOSPHERE_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ATMOSPHERE_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(max(0.0, 0.72 - dot(vNormal, viewDir)), 3.2);
    float sunFactor = max(0.28, dot(normalize(vWorldPos), normalize(-vWorldPos)) * 0.5 + 0.65);
    gl_FragColor = vec4(uColor * uIntensity * sunFactor, fresnel * 0.85);
  }
`;

const STAR_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAR_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;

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

  void main() {
    vec2 uv = vUv * 10.0;
    float n = noise(uv + vec2(uTime * 0.18, uTime * 0.11));
    float n2 = noise(uv * 2.3 - vec2(uTime * 0.25, uTime * 0.08));
    float plasma = n * 0.6 + n2 * 0.4;
    vec3 darkSun = vec3(1.0, 0.36, 0.06);
    vec3 brightSun = vec3(1.0, 0.92, 0.58);
    vec3 col = mix(darkSun, brightSun, smoothstep(0.2, 0.85, plasma));
    gl_FragColor = vec4(col * 1.45, 1.0);
  }
`;

/**
 * Builds Helios Prime (animated plasma star) or a unique procedural Planet
 * with atmosphere scattering shader, clouds, rings, and orbiting moons.
 */
export class Planet {
  constructor(data, segments = 64) {
    this.data = data;
    this.group = new THREE.Group();
    this.group.position.set(...data.position);

    this.surfaceMesh = null;
    this.cloudMesh = null;
    this.ringMesh = null;
    this.starUniforms = null;
    this.moons = [];

    if (data.kind === 'star') {
      this._buildStar(segments);
    } else {
      this._buildPlanet(segments);
    }
  }

  _buildStar(segments) {
    this.starUniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT
    });
    const geo = new THREE.SphereGeometry(this.data.radius, segments, segments);
    this.surfaceMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.surfaceMesh);

    // Multi-layer solar corona sprites
    const coronaTex = generateSoftSpriteTexture('rgba(255,240,180,0.95)', 'rgba(255,140,40,0.35)');
    const corona1 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    corona1.scale.setScalar(this.data.radius * 4.4);
    this.group.add(corona1);

    const corona2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    corona2.scale.setScalar(this.data.radius * 7.2);
    this.group.add(corona2);
  }

  _buildPlanet(segments) {
    const seed = this.data.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17);
    const { map, bumpMap, emissiveMap } = generatePlanetTextures(this.data.planetType, seed);

    const matOptions = {
      map,
      bumpMap,
      bumpScale: this.data.planetType === 'gas' || this.data.planetType === 'ringed' ? 0.3 : 1.65,
      roughness: this.data.planetType === 'ice' ? 0.32 : (this.data.planetType === 'earth' ? 0.52 : 0.8),
      metalness: this.data.planetType === 'ice' ? 0.15 : 0.05
    };
    if (emissiveMap) {
      matOptions.emissiveMap = emissiveMap;
      matOptions.emissive = new THREE.Color(this.data.planetType === 'lava' ? 0xff5a1f : 0xc026d3);
      matOptions.emissiveIntensity = 1.6;
    }

    const geo = new THREE.SphereGeometry(this.data.radius, segments, segments);
    const mat = new THREE.MeshStandardMaterial(matOptions);
    this.surfaceMesh = new THREE.Mesh(geo, mat);
    this.surfaceMesh.castShadow = true;
    this.surfaceMesh.receiveShadow = true;
    this.group.add(this.surfaceMesh);

    // Cloud layer for Earth-like and Alien worlds
    if (this.data.planetType === 'earth' || this.data.planetType === 'alien') {
      const cloudTex = generateCloudTexture(seed + 99);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.82,
        roughness: 0.9,
        depthWrite: false
      });
      this.cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(this.data.radius * 1.022, segments, segments),
        cloudMat
      );
      this.group.add(this.cloudMesh);
    }

    // Atmospheric scattering halo
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(this.data.atmosphereColor || '#60a5fa') },
        uIntensity: { value: 1.35 }
      },
      vertexShader: ATMOSPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false
    });
    const atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.data.radius * 1.13, segments, segments),
      atmoMat
    );
    this.group.add(atmoMesh);

    // Planetary rings for Kronos Halo
    if (this.data.hasRings) {
      const ringGeo = new THREE.RingGeometry(this.data.ringInner, this.data.ringOuter, 96);
      // Remap UVs radially so 1D ring texture maps cleanly from inner to outer radius
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      const v3 = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v3.fromBufferAttribute(pos, i);
        const r = v3.length();
        const u = (r - this.data.ringInner) / (this.data.ringOuter - this.data.ringInner);
        uv.setXY(i, u, 0.5);
      }

      const ringTex = generateRingTexture();
      const ringMat = new THREE.MeshStandardMaterial({
        map: ringTex,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.65,
        depthWrite: false
      });
      this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
      this.ringMesh.rotation.x = Math.PI / 2 - 0.34;
      this.ringMesh.rotation.y = 0.22;
      this.ringMesh.receiveShadow = true;
      this.group.add(this.ringMesh);
    }

    // Orbiting Moons
    if (Array.isArray(this.data.moons)) {
      this.data.moons.forEach((moonCfg, idx) => {
        const mTex = generatePlanetTextures('moon', moonCfg.seed || idx * 23);
        const mGeo = new THREE.SphereGeometry(moonCfg.radius, Math.max(24, Math.floor(segments / 2)), Math.max(24, Math.floor(segments / 2)));
        const mMat = new THREE.MeshStandardMaterial({
          map: mTex.map,
          bumpMap: mTex.bumpMap,
          bumpScale: 1.1,
          roughness: 0.88
        });
        const mMesh = new THREE.Mesh(mGeo, mMat);
        mMesh.castShadow = true;
        mMesh.receiveShadow = true;
        this.group.add(mMesh);

        this.moons.push({
          cfg: moonCfg,
          mesh: mMesh,
          angle: idx * 2.1
        });
      });
    }
  }

  update(dt, elapsed) {
    if (this.starUniforms) {
      this.starUniforms.uTime.value = elapsed;
    }
    if (this.surfaceMesh) {
      this.surfaceMesh.rotation.y += dt * (this.data.rotationSpeed || 0.02);
    }
    if (this.cloudMesh) {
      this.cloudMesh.rotation.y += dt * ((this.data.rotationSpeed || 0.02) * 1.45);
    }
    if (this.ringMesh) {
      this.ringMesh.rotation.z += dt * 0.015;
    }
    for (const m of this.moons) {
      m.angle += dt * m.cfg.orbitSpeed;
      m.mesh.position.set(
        Math.cos(m.angle) * m.cfg.orbitRadius,
        Math.sin(m.angle * 0.6) * (m.cfg.orbitRadius * 0.08),
        Math.sin(m.angle) * m.cfg.orbitRadius
      );
      m.mesh.rotation.y += dt * 0.08;
    }
  }
}
