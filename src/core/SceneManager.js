import * as THREE from 'three';

/**
 * Manages the Three.js scene, global lighting, and environment backdrop.
 */
export class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040b);

    this.sunLight = null;
    this.fillLight = null;
    this.ambientLight = null;

    this._setupLights();
  }

  _setupLights() {
    // Subtle deep-space ambient fill so dark sides of hulls remain legible
    this.ambientLight = new THREE.AmbientLight(0x283a66, 0.55);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x5b8cff, 0x160f29, 0.45);
    this.scene.add(this.hemiLight);

    // Main central star point light + directional key light for crisp shadows
    this.sunPointLight = new THREE.PointLight(0xfff1d6, 3.2, 16000, 0.35);
    this.sunPointLight.position.set(0, 0, 0);
    this.scene.add(this.sunPointLight);

    this.sunDirLight = new THREE.DirectionalLight(0xfff5e4, 2.1);
    this.sunDirLight.position.set(0, 120, 0);
    this.sunDirLight.castShadow = true;
    this.sunDirLight.shadow.mapSize.set(1024, 1024);
    this.sunDirLight.shadow.camera.near = 10;
    this.sunDirLight.shadow.camera.far = 600;
    const d = 120;
    this.sunDirLight.shadow.camera.left = -d;
    this.sunDirLight.shadow.camera.right = d;
    this.sunDirLight.shadow.camera.top = d;
    this.sunDirLight.shadow.camera.bottom = -d;
    this.sunDirLight.shadow.bias = -0.0005;
    this.scene.add(this.sunDirLight);
    this.scene.add(this.sunDirLight.target);
  }

  /**
   * Keeps directional shadow frustum aligned from Helios Prime toward the player ship.
   */
  updateLightingForShip(shipPos) {
    if (!shipPos) return;
    const dir = shipPos.clone().normalize();
    if (dir.lengthSq() < 0.001) dir.set(0, 1, 0);
    this.sunDirLight.position.copy(shipPos).sub(dir.multiplyScalar(180));
    this.sunDirLight.target.position.copy(shipPos);
    this.sunDirLight.target.updateMatrixWorld();
  }

  applyShadowQuality(quality) {
    if (quality === 'off') {
      this.sunDirLight.castShadow = false;
      return;
    }
    this.sunDirLight.castShadow = true;
    const size = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
    if (this.sunDirLight.shadow.mapSize.x !== size) {
      this.sunDirLight.shadow.mapSize.set(size, size);
      if (this.sunDirLight.shadow.map) {
        this.sunDirLight.shadow.map.dispose();
        this.sunDirLight.shadow.map = null;
      }
    }
  }

  add(obj) {
    this.scene.add(obj);
  }

  remove(obj) {
    this.scene.remove(obj);
  }
}
