import * as THREE from 'three';
import gsap from 'gsap';
import { SpaceStation } from './SpaceStation.js';
import { STATIONS_DATA } from '../universe/UniverseData.js';

/**
 * Manages all Space Stations, docking proximity checks, and smooth GSAP docking/undocking.
 */
export class StationManager {
  constructor(scene) {
    this.scene = scene;
    this.stations = [];
    this.dockedStation = null;
    this.isTransitioning = false;

    for (const sData of STATIONS_DATA) {
      const st = new SpaceStation(sData);
      this.scene.add(st.group);
      this.stations.push(st);
    }
  }

  update(dt, elapsed) {
    for (const s of this.stations) {
      s.update(dt, elapsed);
    }
  }

  getDockingCandidate(shipPos, scanBonus, discoveredIds, onDiscover) {
    let candidate = null;
    let minDist = Infinity;

    for (const s of this.stations) {
      const dist = shipPos.distanceTo(s.group.position);
      if (dist <= s.data.discoveryRadius * scanBonus && !discoveredIds.includes(s.data.id)) {
        onDiscover(s.data);
      }

      const bayDist = shipPos.distanceTo(s.getDockingEntryPosition());
      const coreDist = dist;
      const effectiveDist = Math.min(bayDist, coreDist);

      if (effectiveDist <= 52 && effectiveDist < minDist) {
        minDist = effectiveDist;
        candidate = { station: s, distance: effectiveDist };
      }
    }
    return candidate;
  }

  dockAt(station, spaceship, flightController, cameraManager, onComplete) {
    if (this.isTransitioning || this.dockedStation) return;
    this.isTransitioning = true;
    this.dockedStation = station;

    flightController.cancelAutopilot();
    flightController.controlsLocked = true;
    flightController.velocity.set(0, 0, 0);
    flightController.angularVelocity.set(0, 0, 0);

    cameraManager.isDockingOverride = true;
    if (!spaceship.gearDeployed) spaceship.toggleLandingGear();

    const entry = station.getDockingEntryPosition();
    const bay = station.getDockingBayPosition();

    const tl = gsap.timeline({
      onComplete: () => {
        this.isTransitioning = false;
        if (onComplete) onComplete(station.data);
      }
    });

    // Smoothly orient and fly into the docking bay
    tl.to(spaceship.group.position, {
      x: entry.x,
      y: entry.y,
      z: entry.z,
      duration: 0.9,
      ease: 'power2.inOut',
      onUpdate: () => {
        cameraManager.camera.position.lerp(
          entry.clone().add(new THREE.Vector3(24, -10, 26)),
          0.12
        );
        cameraManager.camera.lookAt(spaceship.group.position);
      }
    });

    tl.to(spaceship.group.position, {
      x: bay.x,
      y: bay.y,
      z: bay.z,
      duration: 1.0,
      ease: 'power3.out',
      onUpdate: () => {
        cameraManager.camera.lookAt(spaceship.group.position);
      }
    });
  }

  undock(spaceship, flightController, cameraManager, onComplete) {
    if (this.isTransitioning || !this.dockedStation) return;
    this.isTransitioning = true;
    const station = this.dockedStation;
    const exitPos = station.getDockingEntryPosition().add(new THREE.Vector3(0, -18, 22));

    if (spaceship.gearDeployed) spaceship.toggleLandingGear();

    gsap.to(spaceship.group.position, {
      x: exitPos.x,
      y: exitPos.y,
      z: exitPos.z,
      duration: 1.1,
      ease: 'power2.out',
      onUpdate: () => {
        cameraManager.camera.lookAt(spaceship.group.position);
      },
      onComplete: () => {
        this.dockedStation = null;
        this.isTransitioning = false;
        cameraManager.isDockingOverride = false;
        flightController.controlsLocked = false;
        if (onComplete) onComplete();
      }
    });
  }
}
