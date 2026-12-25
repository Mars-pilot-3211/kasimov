import * as THREE from 'three';
import gsap from 'gsap';

export const CAMERA_MODES = ['chase', 'cockpit', 'cinematic', 'freelook'];
export const CAMERA_LABELS = {
  chase: '3RD PERSON CHASE',
  cockpit: '1ST PERSON COCKPIT',
  cinematic: 'CINEMATIC ORBIT',
  freelook: 'FREE-LOOK ORBIT'
};

/**
 * Multi-mode camera controller:
 * 1. Chase (smooth spring damping + banking follow)
 * 2. Cockpit (first-person mounted inside ship canopy with visible dashboard)
 * 3. Cinematic (sweeping orbital dramatic camera)
 * 4. Free-Look (mouse orbit + scroll zoom around ship)
 */
export class CameraManager {
  constructor(aspect, settings) {
    this.camera = new THREE.PerspectiveCamera(64, aspect, 0.2, 45000);
    this.settings = settings;
    this.mode = 'chase';

    this.chaseDistance = 14.5;
    this.chaseHeight = 4.2;
    this.freeYaw = 0.2;
    this.freePitch = 0.22;
    this.freeDistance = 18;
    this.cinematicAngle = 0;

    this.currentPos = new THREE.Vector3(0, 24, 560);
    this.currentLookAt = new THREE.Vector3(0, 18, 500);
    this.shakeAmount = 0;
    this.baseFov = 64;
    this.targetFov = 64;

    this.menuAngle = 0;
    this.isDockingOverride = false;
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  cycleMode() {
    const idx = CAMERA_MODES.indexOf(this.mode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    this.setMode(next);
    return next;
  }

  setMode(mode) {
    if (!CAMERA_MODES.includes(mode)) return;
    this.mode = mode;
    if (mode === 'freelook') {
      this.freeYaw = 0;
      this.freePitch = 0.2;
    }
    // Smooth FOV transition
    const nextBase = mode === 'cockpit' ? 74 : mode === 'cinematic' ? 56 : 64;
    gsap.to(this, { baseFov: nextBase, duration: 0.45, ease: 'power2.out' });
  }

  addShake(amount) {
    this.shakeAmount = Math.min(1.8, Math.max(this.shakeAmount, amount));
  }

  handleMouseMove(dx, dy) {
    const sens = 0.004 * (this.settings.cameraSensitivity || 1.0);
    const invert = this.settings.invertMouse ? -1 : 1;

    if (this.mode === 'freelook' || this.mode === 'cockpit') {
      this.freeYaw -= dx * sens;
      this.freePitch = Math.max(-1.1, Math.min(1.1, this.freePitch + dy * sens * invert));
    }
  }

  handleWheel(deltaY) {
    const step = deltaY * 0.015;
    if (this.mode === 'chase') {
      this.chaseDistance = Math.max(8.5, Math.min(28, this.chaseDistance + step));
    } else if (this.mode === 'freelook') {
      this.freeDistance = Math.max(8, Math.min(48, this.freeDistance + step));
    }
  }

  updateMenuCamera(dt, shipGroup) {
    this.menuAngle += dt * 0.14;
    const target = shipGroup ? shipGroup.position : new THREE.Vector3(0, 18, 540);
    const r = 17;
    const x = target.x + Math.cos(this.menuAngle) * r;
    const z = target.z + Math.sin(this.menuAngle) * r;
    const y = target.y + 4.8 + Math.sin(this.menuAngle * 1.6) * 1.8;

    this.camera.position.set(x, y, z);
    this.camera.lookAt(target.x, target.y + 0.5, target.z);
    if (Math.abs(this.camera.fov - 58) > 0.1) {
      this.camera.fov = 58;
      this.camera.updateProjectionMatrix();
    }
  }

  update(dt, spaceship, flightState) {
    if (this.isDockingOverride || !spaceship) return;

    const shipPos = spaceship.group.position;
    const shipQuat = spaceship.group.quaternion;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(shipQuat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(shipQuat);

    const speedRatio = flightState ? Math.min(1.5, flightState.speed / Math.max(1, flightState.maxSpeed)) : 0;
    const isBoosting = Boolean(flightState && flightState.isBoosting);
    const motionEnabled = this.settings.motionEffects !== false;

    // Dynamic FOV with speed & boost
    const fovBoost = motionEnabled ? (speedRatio * 10 + (isBoosting ? 12 : 0)) : 0;
    this.targetFov = this.baseFov + fovBoost;
    this.camera.fov += (this.targetFov - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();

    if (this.mode === 'cockpit') {
      // Mounted at cockpit seat position inside ship local space
      const eyeOffset = spaceship.getCockpitCameraOffset().clone().applyQuaternion(shipQuat);
      const desiredPos = shipPos.clone().add(eyeOffset);

      // Subtle mouse look inside cockpit
      const lookDir = forward.clone()
        .addScaledVector(right, Math.sin(this.freeYaw) * 0.65)
        .addScaledVector(up, -Math.sin(this.freePitch) * 0.55)
        .normalize();

      this.currentPos.copy(desiredPos);
      this.currentLookAt.copy(desiredPos).addScaledVector(lookDir, 60);

      this.camera.position.copy(this.currentPos);
      this.camera.up.copy(up);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'chase') {
      const pullBack = motionEnabled ? (speedRatio * 2.4 + (isBoosting ? 3.2 : 0)) : 0;
      const offset = forward.clone().multiplyScalar(-(this.chaseDistance + pullBack))
        .addScaledVector(up, this.chaseHeight);
      const desiredPos = shipPos.clone().add(offset);
      const desiredLook = shipPos.clone().addScaledVector(forward, 24).addScaledVector(up, 1.4);

      const posLerp = 1 - Math.exp(-9.5 * dt);
      const lookLerp = 1 - Math.exp(-12.0 * dt);
      this.currentPos.lerp(desiredPos, posLerp);
      this.currentLookAt.lerp(desiredLook, lookLerp);

      this.camera.position.copy(this.currentPos);
      this.camera.up.lerp(up, 1 - Math.exp(-6.5 * dt));
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'cinematic') {
      this.cinematicAngle += dt * 0.28;
      const dist = 21;
      const localOffset = new THREE.Vector3(
        Math.sin(this.cinematicAngle) * dist,
        4.5 + Math.sin(this.cinematicAngle * 0.7) * 3.5,
        Math.cos(this.cinematicAngle) * dist
      ).applyQuaternion(shipQuat);

      const desiredPos = shipPos.clone().add(localOffset);
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-4.5 * dt));
      this.currentLookAt.lerp(shipPos, 1 - Math.exp(-8.0 * dt));

      this.camera.position.copy(this.currentPos);
      this.camera.up.lerp(new THREE.Vector3(0, 1, 0), 1 - Math.exp(-4 * dt));
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'freelook') {
      const cosP = Math.cos(this.freePitch);
      const offset = new THREE.Vector3(
        Math.sin(this.freeYaw) * cosP * this.freeDistance,
        Math.sin(this.freePitch) * this.freeDistance + 2,
        Math.cos(this.freeYaw) * cosP * this.freeDistance
      ).applyQuaternion(shipQuat);

      const desiredPos = shipPos.clone().add(offset);
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-10 * dt));
      this.currentLookAt.lerp(shipPos, 1 - Math.exp(-12 * dt));

      this.camera.position.copy(this.currentPos);
      this.camera.up.lerp(up, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(this.currentLookAt);
    }

    // Acceleration / boost / collision camera shake
    if (motionEnabled) {
      const engineShake = isBoosting ? 0.08 : (flightState?.isAccelerating ? 0.02 : 0);
      const totalShake = this.shakeAmount + engineShake;
      if (totalShake > 0.002) {
        this.camera.position.x += (Math.random() - 0.5) * totalShake;
        this.camera.position.y += (Math.random() - 0.5) * totalShake;
        this.camera.position.z += (Math.random() - 0.5) * totalShake;
      }
    }
    this.shakeAmount *= Math.exp(-8 * dt);
  }
}
