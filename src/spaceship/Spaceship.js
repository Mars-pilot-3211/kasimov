import * as THREE from 'three';

/**
 * Procedural 3D Spaceship builder supporting 3 distinct ship hulls,
 * interior cockpit dashboard, landing gear, animated thrusters, and nav lights.
 */
export class Spaceship {
  constructor(shipId = 'aether', colors = {}) {
    this.group = new THREE.Group();
    this.visualRoot = new THREE.Group();
    this.group.add(this.visualRoot);

    this.shipId = shipId;
    this.colors = {
      hull: colors.hull || '#d8e4f2',
      accent: colors.accent || '#38bdf8',
      engine: colors.engine || '#00d9ff',
      light: colors.light || '#38bdf8'
    };

    this.thrusterMeshes = [];
    this.thrusterPlumes = [];
    this.navLights = [];
    this.strobeLight = null;
    this.strobeMesh = null;
    this.landingGearGroup = null;
    this.gearDeployed = false;
    this.gearAnim = 0;

    this.hullMaterials = [];
    this.accentMaterials = [];
    this.engineMaterials = [];
    this.cockpitDisplays = [];
    this.cockpitCameraOffset = new THREE.Vector3(0, 1.08, -1.65);

    this.build(shipId);
  }

  _disposeCurrent() {
    this.visualRoot.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
    while (this.visualRoot.children.length > 0) {
      this.visualRoot.remove(this.visualRoot.children[0]);
    }
    this.thrusterMeshes = [];
    this.thrusterPlumes = [];
    this.navLights = [];
    this.hullMaterials = [];
    this.accentMaterials = [];
    this.engineMaterials = [];
    this.cockpitDisplays = [];
  }

  setModel(shipId) {
    if (this.shipId === shipId) return;
    this.shipId = shipId;
    this.build(shipId);
  }

  applyColors(colors) {
    this.colors = { ...this.colors, ...colors };
    this.hullMaterials.forEach((m) => m.color.set(this.colors.hull));
    this.accentMaterials.forEach((m) => m.color.set(this.colors.accent));
    this.engineMaterials.forEach((m) => {
      m.color.set(this.colors.engine);
      m.emissive.set(this.colors.engine);
    });
    if (this.strobeLight) this.strobeLight.color.set(this.colors.light);
    if (this.strobeMesh) this.strobeMesh.material.emissive.set(this.colors.light);
    if (this.headLight) this.headLight.color.set(this.colors.light);
    this.thrusterPlumes.forEach((p) => {
      p.material.color.set(this.colors.engine);
    });
  }

  build(shipId) {
    this._disposeCurrent();

    const hullMat = new THREE.MeshStandardMaterial({
      color: this.colors.hull,
      metalness: 0.72,
      roughness: 0.28
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x161c28,
      metalness: 0.85,
      roughness: 0.35
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: this.colors.accent,
      metalness: 0.55,
      roughness: 0.3
    });
    const engineMat = new THREE.MeshStandardMaterial({
      color: this.colors.engine,
      emissive: this.colors.engine,
      emissiveIntensity: 2.2,
      roughness: 0.15
    });
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: 0x7fd4ff,
      metalness: 0.1,
      roughness: 0.08,
      transmission: 0.65,
      transparent: true,
      opacity: 0.42,
      ior: 1.45,
      side: THREE.DoubleSide
    });

    this.hullMaterials.push(hullMat);
    this.accentMaterials.push(accentMat);
    this.engineMaterials.push(engineMat);

    // Build shared cockpit interior dashboard (visible in 1st-person cockpit mode!)
    this._buildCockpitInterior(darkMetalMat, accentMat);

    if (shipId === 'valkyrie') {
      this._buildValkyrie(hullMat, darkMetalMat, accentMat, engineMat, canopyMat);
      this.cockpitCameraOffset.set(0, 1.15, -1.9);
    } else if (shipId === 'titan') {
      this._buildTitan(hullMat, darkMetalMat, accentMat, engineMat, canopyMat);
      this.cockpitCameraOffset.set(0, 1.42, -2.3);
    } else {
      this._buildAether(hullMat, darkMetalMat, accentMat, engineMat, canopyMat);
      this.cockpitCameraOffset.set(0, 1.06, -1.55);
    }

    // Navigation lights & dorsal strobe
    this._buildNavigationLights();

    // Retractable Landing Gear
    this._buildLandingGear(darkMetalMat);

    this.visualRoot.traverse((obj) => {
      if (obj.isMesh && !obj.userData.noShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  _buildCockpitInterior(darkMetalMat, accentMat) {
    const cockpit = new THREE.Group();
    cockpit.position.set(0, 0.72, -1.85);

    // Main curved instrument shroud
    const dashGeo = new THREE.BoxGeometry(1.3, 0.35, 0.55);
    const dash = new THREE.Mesh(dashGeo, darkMetalMat);
    dash.position.set(0, -0.02, -0.45);
    dash.rotation.x = 0.25;
    cockpit.add(dash);

    // Glowing holographic MFD panels (left, center, right)
    const createScreen = (w, h, x, y, z, ry, colorHex) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        transparent: true,
        opacity: 0.85
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      mesh.rotation.x = -0.3;
      mesh.userData.noShadow = true;
      cockpit.add(mesh);
      this.cockpitDisplays.push(mesh);
    };

    createScreen(0.38, 0.2, 0, 0.21, -0.58, 0, 0x38bdf8);
    createScreen(0.28, 0.17, -0.38, 0.18, -0.48, 0.35, 0x22d3ee);
    createScreen(0.28, 0.17, 0.38, 0.18, -0.48, -0.35, 0xa855f7);

    // Canopy frame struts for strong 1st-person immersion
    const strutGeo = new THREE.CylinderGeometry(0.025, 0.03, 1.3, 8);
    [-0.55, 0.55].forEach((x) => {
      const strut = new THREE.Mesh(strutGeo, darkMetalMat);
      strut.position.set(x * 0.85, 0.45, -0.25);
      strut.rotation.z = x > 0 ? 0.38 : -0.38;
      strut.rotation.x = 0.65;
      cockpit.add(strut);
    });

    // Nose guide rail visible through canopy
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.1), accentMat);
    rail.position.set(0, 0.08, -1.25);
    cockpit.add(rail);

    this.visualRoot.add(cockpit);
  }

  _addThruster(x, y, z, radius, length, engineMat, darkMetalMat) {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.15, radius * 1.35, length, 16),
      darkMetalMat
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.set(x, y, z);
    this.visualRoot.add(housing);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.88, radius * 0.72, 0.25, 16),
      engineMat
    );
    core.rotation.x = Math.PI / 2;
    core.position.set(x, y, z + length * 0.45);
    core.userData.noShadow = true;
    this.visualRoot.add(core);
    this.thrusterMeshes.push(core);

    // Translucent volumetric plasma cone plume
    const plumeMat = new THREE.MeshBasicMaterial({
      color: this.colors.engine,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const plumeGeo = new THREE.ConeGeometry(radius * 0.85, 3.2, 16, 1, true);
    plumeGeo.translate(0, 1.6, 0);
    plumeGeo.rotateX(Math.PI / 2);
    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.position.set(x, y, z + length * 0.52);
    plume.userData.noShadow = true;
    plume.userData.baseScale = 1;
    this.visualRoot.add(plume);
    this.thrusterPlumes.push(plume);
  }

  _buildAether(hullMat, darkMetalMat, accentMat, engineMat, canopyMat) {
    // Sleek central fuselage
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 8), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.scale.set(1.2, 1, 0.65);
    nose.position.set(0, 0.15, -3.5);
    this.visualRoot.add(nose);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 4.2), hullMat);
    body.position.set(0, 0.15, 0.1);
    this.visualRoot.add(body);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 3.8), accentMat);
    spine.position.set(0, 0.65, 0.4);
    this.visualRoot.add(spine);

    // Cockpit canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.74, 20, 14), canopyMat);
    canopy.scale.set(0.92, 0.68, 2.05);
    canopy.position.set(0, 0.82, -1.75);
    canopy.userData.noShadow = true;
    this.visualRoot.add(canopy);

    // Swept delta wings (port & starboard)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -1.8);
    wingShape.lineTo(4.2, 1.4);
    wingShape.lineTo(4.2, 2.3);
    wingShape.lineTo(0.4, 1.8);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05 });
    wingGeo.rotateX(Math.PI / 2);

    const rightWing = new THREE.Mesh(wingGeo, hullMat);
    rightWing.position.set(0.6, 0.08, 0.2);
    this.visualRoot.add(rightWing);

    const leftWing = rightWing.clone();
    leftWing.scale.x = -1;
    leftWing.position.set(-0.6, 0.08, 0.2);
    this.visualRoot.add(leftWing);

    // Angled twin vertical stabilizers
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 1.8), accentMat);
      fin.position.set(side * 1.65, 0.78, 1.75);
      fin.rotation.z = side * -0.35;
      fin.rotation.x = -0.25;
      this.visualRoot.add(fin);

      // Wingtip accent pods
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 10), darkMetalMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 4.6, 0.05, 1.7);
      this.visualRoot.add(pod);
    });

    // Twin main thrusters
    this._addThruster(-0.72, 0.12, 2.35, 0.45, 1.3, engineMat, darkMetalMat);
    this._addThruster(0.72, 0.12, 2.35, 0.45, 1.3, engineMat, darkMetalMat);
  }

  _buildValkyrie(hullMat, darkMetalMat, accentMat, engineMat, canopyMat) {
    // Extended twin-nacelle exploration craft
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.05, 6.2, 10), hullMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.scale.set(1.3, 1, 0.72);
    fuselage.position.set(0, 0.15, -0.4);
    this.visualRoot.add(fuselage);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.78, 2.5, 10), accentMat);
    nose.rotation.x = -Math.PI / 2;
    nose.scale.set(1.25, 1, 0.7);
    nose.position.set(0, 0.15, -4.6);
    this.visualRoot.add(nose);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 14), canopyMat);
    canopy.scale.set(0.95, 0.72, 2.2);
    canopy.position.set(0, 0.88, -1.9);
    canopy.userData.noShadow = true;
    this.visualRoot.add(canopy);

    // Forward-swept exploration wings + outer warp nacelles
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.5), hullMat);
      wing.position.set(side * 2.2, 0.12, 0.5);
      wing.rotation.y = side * 0.35;
      this.visualRoot.add(wing);

      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 5.2, 14), darkMetalMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(side * 3.6, 0.2, 0.4);
      this.visualRoot.add(nacelle);

      const nacelleStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 4.2), accentMat);
      nacelleStripe.position.set(side * 3.6, 0.65, 0.4);
      this.visualRoot.add(nacelleStripe);

      this._addThruster(side * 3.6, 0.2, 3.0, 0.42, 0.9, engineMat, darkMetalMat);
    });

    // Center auxiliary booster
    this._addThruster(0, 0.15, 2.75, 0.4, 1.0, engineMat, darkMetalMat);
  }

  _buildTitan(hullMat, darkMetalMat, accentMat, engineMat, canopyMat) {
    // Heavy armored exploration frigate
    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 6.4), hullMat);
    mainHull.position.set(0, 0.25, 0);
    this.visualRoot.add(mainHull);

    const prow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 2.8), accentMat);
    prow.position.set(0, 0.2, -4.1);
    this.visualRoot.add(prow);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 2.2), darkMetalMat);
    bridge.position.set(0, 1.15, -1.6);
    this.visualRoot.add(bridge);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.55, 1.2), canopyMat);
    canopy.position.set(0, 1.32, -2.35);
    canopy.userData.noShadow = true;
    this.visualRoot.add(canopy);

    // Heavy armored side sponsons
    [-1, 1].forEach((side) => {
      const sponson = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 4.6), darkMetalMat);
      sponson.position.set(side * 2.05, 0.18, 0.5);
      this.visualRoot.add(sponson);

      const wingPlate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 2.4), hullMat);
      wingPlate.position.set(side * 3.4, 0.2, 1.2);
      wingPlate.rotation.z = side * -0.14;
      this.visualRoot.add(wingPlate);

      this._addThruster(side * 2.05, 0.18, 3.0, 0.52, 1.1, engineMat, darkMetalMat);
    });

    this._addThruster(0, 0.28, 3.3, 0.62, 1.2, engineMat, darkMetalMat);
  }

  _buildNavigationLights() {
    // Port red, Starboard green
    const portMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    const starMat = new THREE.MeshBasicMaterial({ color: 0x22ff66 });
    const strobeMat = new THREE.MeshStandardMaterial({
      color: this.colors.light,
      emissive: this.colors.light,
      emissiveIntensity: 3
    });

    const portBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), portMat);
    portBeacon.position.set(-4.3, 0.15, 1.6);
    portBeacon.userData.noShadow = true;
    this.visualRoot.add(portBeacon);

    const starBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), starMat);
    starBeacon.position.set(4.3, 0.15, 1.6);
    starBeacon.userData.noShadow = true;
    this.visualRoot.add(starBeacon);

    this.strobeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), strobeMat);
    this.strobeMesh.position.set(0, 1.05, 1.2);
    this.strobeMesh.userData.noShadow = true;
    this.visualRoot.add(this.strobeMesh);

    this.strobeLight = new THREE.PointLight(this.colors.light, 1.5, 22);
    this.strobeLight.position.set(0, 1.2, 1.2);
    this.visualRoot.add(this.strobeLight);

    // Forward ship headlight spotlight
    this.headLight = new THREE.SpotLight(this.colors.light, 2.8, 120, Math.PI / 6, 0.5, 1.0);
    this.headLight.position.set(0, 0.2, -3.5);
    this.headLight.target.position.set(0, 0, -40);
    this.visualRoot.add(this.headLight);
    this.visualRoot.add(this.headLight.target);
  }

  _buildLandingGear(darkMetalMat) {
    this.landingGearGroup = new THREE.Group();
    const positions = [
      [0, -0.5, -2.5],
      [-1.5, -0.5, 1.4],
      [1.5, -0.5, 1.4]
    ];
    positions.forEach(([x, y, z]) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), darkMetalMat);
      strut.position.set(x, y - 0.35, z);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.55), darkMetalMat);
      pad.position.set(x, y - 0.8, z);
      this.landingGearGroup.add(strut);
      this.landingGearGroup.add(pad);
    });
    this.landingGearGroup.scale.y = 0.01;
    this.landingGearGroup.visible = false;
    this.visualRoot.add(this.landingGearGroup);
  }

  toggleLandingGear() {
    this.gearDeployed = !this.gearDeployed;
    return this.gearDeployed;
  }

  getCockpitCameraOffset() {
    return this.cockpitCameraOffset;
  }

  getThrusterWorldPositions() {
    const out = [];
    const tmp = new THREE.Vector3();
    for (const t of this.thrusterMeshes) {
      t.getWorldPosition(tmp);
      out.push(tmp.clone());
    }
    return out;
  }

  updateVisuals(dt, elapsed, flightState) {
    const throttle = flightState ? flightState.throttleVisual : 0.2;
    const isBoosting = Boolean(flightState && flightState.isBoosting);
    const bankRoll = flightState ? flightState.bankAngle : 0;
    const pitchTilt = flightState ? flightState.pitchVisual : 0;

    // Smooth banking & pitch feel inside visualRoot
    this.visualRoot.rotation.z += (bankRoll - this.visualRoot.rotation.z) * Math.min(1, dt * 8);
    this.visualRoot.rotation.x += (pitchTilt - this.visualRoot.rotation.x) * Math.min(1, dt * 8);

    // Thruster glow & animated plasma plume length
    const glowIntensity = 1.1 + throttle * 2.5 + (isBoosting ? 2.6 : 0);
    for (const mat of this.engineMaterials) {
      mat.emissiveIntensity = glowIntensity;
    }

    const flicker = 0.92 + Math.sin(elapsed * 42) * 0.08;
    const plumeScaleZ = (0.35 + throttle * 1.1 + (isBoosting ? 1.45 : 0)) * flicker;
    const plumeScaleXY = 0.8 + throttle * 0.28 + (isBoosting ? 0.35 : 0);
    for (const plume of this.thrusterPlumes) {
      plume.scale.set(plumeScaleXY, plumeScaleXY, plumeScaleZ);
      plume.material.opacity = Math.min(0.95, 0.22 + throttle * 0.52 + (isBoosting ? 0.3 : 0));
    }

    // Strobe beacon pulse
    const pulse = Math.pow(Math.max(0, Math.sin(elapsed * 4.2)), 10);
    if (this.strobeLight) this.strobeLight.intensity = 0.3 + pulse * 2.6;
    if (this.strobeMesh) this.strobeMesh.material.emissiveIntensity = 0.6 + pulse * 4.0;

    // Animate landing gear deployment
    const targetGear = this.gearDeployed ? 1 : 0;
    this.gearAnim += (targetGear - this.gearAnim) * Math.min(1, dt * 6);
    if (this.landingGearGroup) {
      this.landingGearGroup.visible = this.gearAnim > 0.03;
      this.landingGearGroup.scale.y = Math.max(0.01, this.gearAnim);
    }

    // Subtle cockpit HUD flicker
    for (let i = 0; i < this.cockpitDisplays.length; i++) {
      const m = this.cockpitDisplays[i].material;
      m.emissiveIntensity = 1.35 + Math.sin(elapsed * 3 + i) * 0.15 + (isBoosting ? 0.5 : 0);
    }
  }
}
