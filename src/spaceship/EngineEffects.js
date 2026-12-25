import * as THREE from 'three';

/**
 * Renders engine exhaust particles and high-speed cosmic warp streaks.
 */
export class EngineEffects {
  constructor(scene, initialColor = '#00d9ff') {
    this.scene = scene;
    this.maxParticles = 260;
    this.cursor = 0;
    this.color = new THREE.Color(initialColor);

    this.positions = new Float32Array(this.maxParticles * 3);
    this.velocities = new Float32Array(this.maxParticles * 3);
    this.lifetimes = new Float32Array(this.maxParticles);

    for (let i = 0; i < this.maxParticles; i++) {
      this.lifetimes[i] = 0;
      this.positions[i * 3 + 1] = -99999;
    }

    const spriteTex = this._createGlowTexture();
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    this.particleMat = new THREE.PointsMaterial({
      color: this.color,
      size: 1.85,
      map: spriteTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.particles = new THREE.Points(this.particleGeo, this.particleMat);
    this.particles.frustumCulled = false;
    this.scene.add(this.particles);

    // Speed lines / warp streaks around the ship
    this._createSpeedLines();
  }

  _createGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(200,245,255,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  _createSpeedLines() {
    this.lineCount = 120;
    this.linePositions = new Float32Array(this.lineCount * 6);
    this.lineOffsets = [];

    for (let i = 0; i < this.lineCount; i++) {
      this.lineOffsets.push(new THREE.Vector3(
        (Math.random() - 0.5) * 90,
        (Math.random() - 0.5) * 70,
        (Math.random() - 0.5) * 140
      ));
    }

    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.lineMat = new THREE.LineBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.speedLines = new THREE.LineSegments(this.lineGeo, this.lineMat);
    this.speedLines.frustumCulled = false;
    this.scene.add(this.speedLines);
  }

  setColor(hex) {
    this.color.set(hex);
    this.particleMat.color.copy(this.color);
  }

  emitExhaust(worldPos, backwardDir, speedFactor, isBoosting) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;

    const i3 = idx * 3;
    this.positions[i3] = worldPos.x + (Math.random() - 0.5) * 0.22;
    this.positions[i3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.22;
    this.positions[i3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.22;

    const ejection = (14 + speedFactor * 20 + (isBoosting ? 24 : 0));
    this.velocities[i3] = backwardDir.x * ejection + (Math.random() - 0.5) * 2.5;
    this.velocities[i3 + 1] = backwardDir.y * ejection + (Math.random() - 0.5) * 2.5;
    this.velocities[i3 + 2] = backwardDir.z * ejection + (Math.random() - 0.5) * 2.5;

    this.lifetimes[idx] = isBoosting ? 0.55 : 0.38;
  }

  update(dt, spaceship, flightState, motionEffectsEnabled = true) {
    const thrusters = spaceship.getThrusterWorldPositions();
    const backward = new THREE.Vector3(0, 0, 1).applyQuaternion(spaceship.group.quaternion);
    const speedRatio = flightState ? Math.min(1.5, flightState.speed / Math.max(1, flightState.maxSpeed)) : 0;
    const isBoosting = Boolean(flightState && flightState.isBoosting);
    const isAccel = Boolean(flightState && flightState.isAccelerating);

    // Emit exhaust particles from each thruster
    const spawnCount = isBoosting ? 2 : (isAccel || speedRatio > 0.12 ? 1 : 0);
    if (spawnCount > 0) {
      for (let s = 0; s < spawnCount; s++) {
        for (const tPos of thrusters) {
          this.emitExhaust(tPos, backward, speedRatio, isBoosting);
        }
      }
    }

    this.particleMat.size = isBoosting ? 2.45 : 1.7;

    // Update particles
    for (let i = 0; i < this.maxParticles; i++) {
      if (this.lifetimes[i] > 0) {
        this.lifetimes[i] -= dt;
        const i3 = i * 3;
        this.positions[i3] += this.velocities[i3] * dt;
        this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
        this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;
        if (this.lifetimes[i] <= 0) {
          this.positions[i3 + 1] = -99999;
        }
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;

    // Update speed streak lines
    if (!motionEffectsEnabled || speedRatio < 0.35) {
      this.lineMat.opacity += (0 - this.lineMat.opacity) * Math.min(1, dt * 8);
      return;
    }

    const forward = backward.clone().negate();
    const shipPos = spaceship.group.position;
    const shipQuat = spaceship.group.quaternion;
    const targetOpacity = isBoosting ? 0.55 : Math.max(0, (speedRatio - 0.35) * 0.35);
    this.lineMat.opacity += (targetOpacity - this.lineMat.opacity) * Math.min(1, dt * 6);

    const streakLen = isBoosting ? 14 : 5 + speedRatio * 5;
    const speedMove = (65 + speedRatio * 140 + (isBoosting ? 180 : 0)) * dt;
    const worldPt = new THREE.Vector3();

    for (let i = 0; i < this.lineCount; i++) {
      const off = this.lineOffsets[i];
      off.z += speedMove;
      if (off.z > 70) {
        off.z = -70;
        off.x = (Math.random() - 0.5) * 90;
        off.y = (Math.random() - 0.5) * 70;
      }
      worldPt.copy(off).applyQuaternion(shipQuat).add(shipPos);

      const i6 = i * 6;
      this.linePositions[i6] = worldPt.x;
      this.linePositions[i6 + 1] = worldPt.y;
      this.linePositions[i6 + 2] = worldPt.z;
      this.linePositions[i6 + 3] = worldPt.x - forward.x * streakLen;
      this.linePositions[i6 + 4] = worldPt.y - forward.y * streakLen;
      this.linePositions[i6 + 5] = worldPt.z - forward.z * streakLen;
    }
    this.lineGeo.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.particles);
    this.scene.remove(this.speedLines);
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.lineGeo.dispose();
    this.lineMat.dispose();
  }
}
