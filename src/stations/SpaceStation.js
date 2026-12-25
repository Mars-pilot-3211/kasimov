import * as THREE from 'three';

/**
 * Detailed 3D rotating Space Station with habitat ring, glowing windows,
 * solar arrays, animated beacons, and a glowing docking bay.
 */
export class SpaceStation {
  constructor(data) {
    this.data = data;
    this.group = new THREE.Group();
    this.group.position.set(...data.position);

    this.habitatRing = null;
    this.upperRing = null;
    this.radarDish = null;
    this.beacons = [];
    this.guideLights = [];

    this._build();
  }

  _build() {
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.28
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.35
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: this.data.color,
      emissive: this.data.color,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: this.data.accentColor || '#38bdf8',
      emissiveIntensity: 1.8,
      roughness: 0.15
    });
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.65,
      roughness: 0.18
    });

    // Central command spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.5, 34, 12), hullMat);
    this.group.add(spire);

    const upperHub = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 6.0, 7, 12), darkMat);
    upperHub.position.y = 14;
    this.group.add(upperHub);

    // Lower docking bay core
    const dockCore = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 8.2, 8.5, 16, 1, true), darkMat);
    dockCore.material.side = THREE.DoubleSide;
    dockCore.position.y = -13;
    this.group.add(dockCore);

    // Glowing docking bay portal ring
    const dockPortal = new THREE.Mesh(
      new THREE.TorusGeometry(8.6, 0.55, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    dockPortal.rotation.x = Math.PI / 2;
    dockPortal.position.y = -17.2;
    this.group.add(dockPortal);

    // Approach guide lights extending out from docking bay
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5 - i * 0.6, 0.18, 8, 28), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -21 - i * 4.5;
      this.group.add(ring);
      this.guideLights.push(ring);
    }

    // Main rotating Habitat Ring
    this.habitatRing = new THREE.Group();
    const torus = new THREE.Mesh(new THREE.TorusGeometry(22, 2.8, 16, 48), hullMat);
    torus.rotation.x = Math.PI / 2;
    this.habitatRing.add(torus);

    // Glowing window band around outer rim
    const winBand = new THREE.Mesh(new THREE.TorusGeometry(24.6, 0.38, 8, 48), windowMat);
    winBand.rotation.x = Math.PI / 2;
    this.habitatRing.add(winBand);

    // 4 spokes connecting central spire to habitat ring
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 22), darkMat);
      spoke.position.set(Math.sin(ang) * 11, 0, Math.cos(ang) * 11);
      spoke.rotation.y = ang;
      this.habitatRing.add(spoke);
    }
    this.group.add(this.habitatRing);

    // Secondary counter-rotating ring
    this.upperRing = new THREE.Group();
    this.upperRing.position.y = 11;
    const uTorus = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.3, 12, 36), darkMat);
    uTorus.rotation.x = Math.PI / 2;
    this.upperRing.add(uTorus);

    // Solar wings
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 4.8), solarMat);
      panel.position.set(side * 22, 0, 0);
      this.upperRing.add(panel);
    }
    this.group.add(this.upperRing);

    // Rotating top antenna dish
    this.radarDish = new THREE.Group();
    this.radarDish.position.y = 19;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 5, 8), hullMat);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 16, 1, true), accentMat);
    dish.position.y = 2.8;
    dish.rotation.x = Math.PI * 0.8;
    this.radarDish.add(mast, dish);
    this.group.add(this.radarDish);

    // Navigation beacons on ring perimeter
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const bMat = new THREE.MeshBasicMaterial({ color: this.data.accentColor || '#38bdf8' });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), bMat);
      beacon.position.set(Math.cos(ang) * 22, 3.0, Math.sin(ang) * 22);
      this.habitatRing.add(beacon);
      this.beacons.push(beacon);
    }

    // Station illumination light
    const light = new THREE.PointLight(this.data.color, 4.0, 140);
    light.position.set(0, -14, 0);
    this.group.add(light);
  }

  getDockingEntryPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, -34, 0));
  }

  getDockingBayPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, -13, 0));
  }

  update(dt, elapsed) {
    if (this.habitatRing) this.habitatRing.rotation.y += dt * 0.14;
    if (this.upperRing) this.upperRing.rotation.y -= dt * 0.22;
    if (this.radarDish) this.radarDish.rotation.y += dt * 0.65;

    // Animated docking guide wave
    for (let i = 0; i < this.guideLights.length; i++) {
      const wave = Math.sin(elapsed * 4.5 + i * 0.9) * 0.5 + 0.5;
      this.guideLights[i].material.opacity = 0.25 + wave * 0.7;
    }

    // Blinking beacons
    const blink = Math.sin(elapsed * 3.5) > 0.2 ? 1.0 : 0.25;
    for (const b of this.beacons) {
      b.scale.setScalar(blink);
    }
  }
}
