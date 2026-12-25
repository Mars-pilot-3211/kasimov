import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const GRAPHICS_PRESETS = {
  low: {
    pixelRatioCap: 1.0,
    bloomStrength: 0.35,
    bloomRadius: 0.3,
    bloomThreshold: 0.82,
    starMultiplier: 0.45,
    asteroidRatio: 0.45,
    planetSegments: 32
  },
  medium: {
    pixelRatioCap: 1.25,
    bloomStrength: 0.52,
    bloomRadius: 0.4,
    bloomThreshold: 0.72,
    starMultiplier: 0.7,
    asteroidRatio: 0.7,
    planetSegments: 48
  },
  high: {
    pixelRatioCap: 1.75,
    bloomStrength: 0.68,
    bloomRadius: 0.5,
    bloomThreshold: 0.66,
    starMultiplier: 1.0,
    asteroidRatio: 1.0,
    planetSegments: 64
  },
  ultra: {
    pixelRatioCap: 2.0,
    bloomStrength: 0.82,
    bloomRadius: 0.58,
    bloomThreshold: 0.6,
    starMultiplier: 1.0,
    asteroidRatio: 1.0,
    planetSegments: 80
  }
};

/**
 * Configures WebGLRenderer + post-processing EffectComposer with Bloom and Tone Mapping.
 */
export class Renderer {
  constructor(container, scene, camera, settings) {
    this.container = container;
    this.scene = scene;
    this.camera = camera;
    this.settings = settings;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = settings.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // Post-processing pipeline
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.68, 0.5, 0.66);
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.applySettings(settings);
    this.resize(w, h);
  }

  applySettings(settings) {
    this.settings = settings;
    const preset = GRAPHICS_PRESETS[settings.graphicsQuality] || GRAPHICS_PRESETS.high;
    const dpr = Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap) * (settings.resolutionScale || 1);

    this.renderer.setPixelRatio(Math.max(0.5, dpr));
    this.renderer.shadowMap.enabled = settings.shadowQuality !== 'off';

    this.bloomPass.enabled = Boolean(settings.bloomEnabled);
    this.bloomPass.strength = preset.bloomStrength;
    this.bloomPass.radius = preset.bloomRadius;
    this.bloomPass.threshold = preset.bloomThreshold;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.resize(w, h);
  }

  resize(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  render() {
    if (this.settings.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.composer.dispose();
    this.renderer.dispose();
  }
}
