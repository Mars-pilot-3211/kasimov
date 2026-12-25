import * as THREE from 'three';

/**
 * 6DOF Spacecraft Flight Controller with inertia, damping, banking,
 * boost energy, fuel management, assisted flight stabilization, and hyperdrive autopilot.
 */
export class FlightController {
  constructor(spaceship, settings, stats) {
    this.spaceship = spaceship;
    this.settings = settings;
    this.stats = stats;

    this.keys = new Set();
    this.velocity = new THREE.Vector3();
    this.angularVelocity = new THREE.Vector3(); // pitch (x), yaw (y), roll (z)

    this.boostEnergy = 100;
    this.fuel = 100;
    this.hull = 100;

    this.isBoosting = false;
    this.isAccelerating = false;
    this.isBraking = false;
    this.throttleVisual = 0.15;
    this.bankAngle = 0;
    this.pitchVisual = 0;

    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    this.autopilotTarget = null;
    this.autopilotCallback = null;
    this.controlsLocked = false;
  }

  updateStats(stats) {
    this.stats = stats;
    this.fuel = Math.min(this.fuel, stats.maxFuel);
    this.hull = Math.min(this.hull, stats.maxHull);
  }

  setKey(code, isDown) {
    if (isDown) this.keys.add(code);
    else this.keys.delete(code);
  }

  clearInputs() {
    this.keys.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
  }

  addMouseSteering(dx, dy) {
    if (!this.settings.mouseFlight || this.controlsLocked) return;
    this.mouseDeltaX += dx;
    this.mouseDeltaY += dy;
  }

  startAutopilot(targetPos, onArrive) {
    this.autopilotTarget = targetPos.clone();
    this.autopilotCallback = onArrive || null;
  }

  cancelAutopilot() {
    this.autopilotTarget = null;
    this.autopilotCallback = null;
  }

  getState() {
    const speed = this.velocity.length();
    return {
      speed,
      maxSpeed: this.stats.maxSpeed,
      boostSpeed: this.stats.boostSpeed,
      boostEnergy: this.boostEnergy,
      fuel: this.fuel,
      maxFuel: this.stats.maxFuel,
      hull: this.hull,
      maxHull: this.stats.maxHull,
      isBoosting: this.isBoosting,
      isAccelerating: this.isAccelerating,
      isBraking: this.isBraking,
      isAutopilot: Boolean(this.autopilotTarget),
      throttleVisual: this.throttleVisual,
      bankAngle: this.bankAngle,
      pitchVisual: this.pitchVisual
    };
  }

  update(dt) {
    if (!this.spaceship) return this.getState();
    const clampedDt = Math.min(dt, 0.05);

    // Handle Autopilot / Hyperdrive cruise if active
    if (this.autopilotTarget) {
      return this._updateAutopilot(clampedDt);
    }

    if (this.controlsLocked) {
      this.velocity.multiplyScalar(Math.exp(-4 * clampedDt));
      this.angularVelocity.multiplyScalar(Math.exp(-6 * clampedDt));
      this.spaceship.group.position.addScaledVector(this.velocity, clampedDt);
      this.isBoosting = false;
      this.isAccelerating = false;
      return this.getState();
    }

    const shipObj = this.spaceship.group;
    const accelKey = this.keys.has('KeyW');
    const reverseKey = this.keys.has('KeyS');
    const yawLeft = this.keys.has('KeyA');
    const yawRight = this.keys.has('KeyD');
    const rollLeft = this.keys.has('KeyQ');
    const rollRight = this.keys.has('KeyE');
    const pitchUp = this.keys.has('ArrowUp') || this.keys.has('KeyI');
    const pitchDown = this.keys.has('ArrowDown') || this.keys.has('KeyK');
    const yawArrowLeft = this.keys.has('ArrowLeft');
    const yawArrowRight = this.keys.has('ArrowRight');
    const brakeKey = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const boostKey = this.keys.has('Space');

    // Boost logic
    const canBoost = boostKey && this.boostEnergy > 4 && (accelKey || this.velocity.length() > 15);
    if (canBoost) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - 24 * clampedDt);
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(100, this.boostEnergy + this.stats.boostRegen * clampedDt);
    }

    // Steering inputs
    const yawInput = (yawLeft || yawArrowLeft ? 1 : 0) - (yawRight || yawArrowRight ? 1 : 0);
    const rollInput = (rollLeft ? 1 : 0) - (rollRight ? 1 : 0);
    let pitchInput = (pitchUp ? 1 : 0) - (pitchDown ? 1 : 0);

    // Optional mouse steering when enabled
    let mouseYaw = 0;
    if (this.settings.mouseFlight) {
      const sens = 0.008 * (this.settings.mouseSensitivity || 1);
      const inv = this.settings.invertMouse ? -1 : 1;
      mouseYaw = THREE.MathUtils.clamp(-this.mouseDeltaX * sens, -1.2, 1.2);
      pitchInput += THREE.MathUtils.clamp(-this.mouseDeltaY * sens * inv, -1.2, 1.2);
      this.mouseDeltaX *= 0.35;
      this.mouseDeltaY *= 0.35;
    }

    const turnAccel = this.stats.turnRate * 4.5;
    const rollAccel = this.stats.rollRate * 5.2;

    this.angularVelocity.y += (yawInput + mouseYaw) * turnAccel * clampedDt;
    this.angularVelocity.x += pitchInput * turnAccel * clampedDt;
    this.angularVelocity.z += rollInput * rollAccel * clampedDt;

    // Angular damping (tighter in assisted flight mode)
    const angDamp = this.settings.assistedFlight ? 6.2 : 2.8;
    this.angularVelocity.multiplyScalar(Math.exp(-angDamp * clampedDt));

    // Apply local rotation increments
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.angularVelocity.y * clampedDt);
    const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.angularVelocity.x * clampedDt);
    const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.angularVelocity.z * clampedDt);

    shipObj.quaternion.multiply(qYaw).multiply(qPitch).multiply(qRoll).normalize();

    // Subtle auto-leveling of excessive roll in Assisted Flight mode when not manually rolling
    if (this.settings.assistedFlight && rollInput === 0) {
      const euler = new THREE.Euler().setFromQuaternion(shipObj.quaternion, 'YXZ');
      if (Math.abs(euler.x) < 1.25) {
        const levelRoll = -euler.z * 0.42 * clampedDt;
        const qFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), levelRoll);
        shipObj.quaternion.multiply(qFix).normalize();
      }
    }

    // Forward / Reverse thrust
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipObj.quaternion);
    const fuelFactor = this.fuel > 0.2 ? 1.0 : 0.35; // Limp-home reserve thrust if fuel hits 0
    this.isAccelerating = accelKey || this.isBoosting;
    this.isBraking = brakeKey;

    if (accelKey || this.isBoosting) {
      const thrust = this.stats.acceleration * (this.isBoosting ? 2.15 : 1.0) * fuelFactor;
      this.velocity.addScaledVector(forward, thrust * clampedDt);
      if (this.fuel > 0) {
        const drain = (this.isBoosting ? 1.45 : 0.42) * this.stats.fuelEfficiency * clampedDt;
        this.fuel = Math.max(0, this.fuel - drain);
      }
    }

    if (reverseKey) {
      this.velocity.addScaledVector(forward, -this.stats.acceleration * 0.65 * clampedDt);
    }

    // Assisted flight: gently align velocity vector toward ship nose for satisfying arcade-sim feel
    if (this.settings.assistedFlight && !reverseKey) {
      const currentSpeed = this.velocity.length();
      if (currentSpeed > 1) {
        const desiredVel = forward.clone().multiplyScalar(currentSpeed);
        const alignRate = accelKey || this.isBoosting ? 2.8 : 1.4;
        this.velocity.lerp(desiredVel, 1 - Math.exp(-alignRate * clampedDt));
      }
    }

    // Braking & passive drag
    if (brakeKey) {
      this.velocity.multiplyScalar(Math.exp(-4.8 * clampedDt));
    } else if (!accelKey && !reverseKey && !this.isBoosting) {
      const drag = this.settings.assistedFlight ? 0.55 : 0.14;
      this.velocity.multiplyScalar(Math.exp(-drag * clampedDt));
    }

    // Speed clamp
    const cap = this.isBoosting ? this.stats.boostSpeed : this.stats.maxSpeed;
    if (this.velocity.length() > cap) {
      this.velocity.setLength(
        THREE.MathUtils.lerp(this.velocity.length(), cap, 1 - Math.exp(-7 * clampedDt))
      );
    }

    // Move ship
    shipObj.position.addScaledVector(this.velocity, clampedDt);

    // Visual banking & pitch tilt
    const targetBank = THREE.MathUtils.clamp((yawInput + mouseYaw) * 0.38, -0.45, 0.45);
    const targetPitchVis = THREE.MathUtils.clamp(pitchInput * 0.12, -0.18, 0.18);
    this.bankAngle += (targetBank - this.bankAngle) * Math.min(1, 8 * clampedDt);
    this.pitchVisual += (targetPitchVis - this.pitchVisual) * Math.min(1, 8 * clampedDt);

    const speedRatio = Math.min(1, this.velocity.length() / Math.max(1, this.stats.maxSpeed));
    const targetThrottle = this.isBoosting ? 1.0 : (accelKey ? 0.8 : speedRatio * 0.55 + 0.08);
    this.throttleVisual += (targetThrottle - this.throttleVisual) * Math.min(1, 6 * clampedDt);

    return this.getState();
  }

  _updateAutopilot(dt) {
    const shipObj = this.spaceship.group;
    const toTarget = this.autopilotTarget.clone().sub(shipObj.position);
    const dist = toTarget.length();

    if (dist < 140) {
      const cb = this.autopilotCallback;
      this.cancelAutopilot();
      this.velocity.multiplyScalar(0.35);
      this.isBoosting = false;
      if (cb) cb();
      return this.getState();
    }

    const dir = toTarget.normalize();
    const targetQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
    shipObj.quaternion.slerp(targetQuat, 1 - Math.exp(-5 * dt));

    const warpSpeed = this.stats.boostSpeed * 3.4 * this.stats.warpSpeedMult;
    const desiredVel = dir.multiplyScalar(Math.min(warpSpeed, dist * 2.2));
    this.velocity.lerp(desiredVel, 1 - Math.exp(-5 * dt));
    shipObj.position.addScaledVector(this.velocity, dt);

    this.isBoosting = true;
    this.isAccelerating = true;
    this.throttleVisual = 1.0;
    this.bankAngle *= 0.9;
    this.pitchVisual *= 0.9;

    return this.getState();
  }
}
