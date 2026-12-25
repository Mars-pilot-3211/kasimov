import * as THREE from 'three';
import { ANOMALIES_DATA, SATELLITES_DATA } from './UniverseData.js';

export const COLLECTIBLES_DATA = [
  { id: 'res_c1', name: 'Quantum Crystal Shard', kind: 'crystal', resource: 'darkCrystal', amount: 1, position: [-380, 22, -110], color: '#e879f9' },
  { id: 'res_c2', name: 'Plasma Energy Core', kind: 'crystal', resource: 'plasmaCore', amount: 2, position: [-620, 18, -320], color: '#38bdf8' },
  { id: 'res_c3', name: 'Aether Crystal Cluster', kind: 'crystal', resource: 'darkCrystal', amount: 1, position: [960, -35, 620], color: '#22d3ee' },
  { id: 'res_c4', name: 'Solar Titanium Cache', kind: 'crystal', resource: 'titanium', amount: 10, position: [210, 10, 310], color: '#fbbf24' },
  { id: 'res_c5', name: 'Kronos Ice Diamond', kind: 'crystal', resource: 'darkCrystal', amount: 2, position: [-1420, 95, 1020], color: '#a855f7' },
  { id: 'res_c6', name: 'Nyx Lumina Shard', kind: 'crystal', resource: 'quantumData', amount: 2, position: [520, 140, -1820], color: '#f472b6' }
];

/**
 * Renders Unknown Anomalies, Abandoned Satellites, Collectible Space Resources,
 * and active Navigation Checkpoint Rings.
 */
export class SpaceObjects {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.anomalies = [];
    this.satellites = [];
    this.collectibles = [];
    this.checkpoints = [];

    this._buildAnomalies();
    this._buildSatellites();
    this._buildCollectibles();
  }

  _buildAnomalies() {
    ANOMALIES_DATA.forEach((data, idx) => {
      const root = new THREE.Group();
      root.position.set(...data.position);

      const coreMat = new THREE.MeshStandardMaterial({
        color: data.color,
        emissive: data.color,
        emissiveIntensity: 2.4,
        roughness: 0.1,
        metalness: 0.8
      });

      const core = idx === 0
        ? new THREE.Mesh(new THREE.OctahedronGeometry(14, 0), coreMat)
        : new THREE.Mesh(new THREE.SphereGeometry(12, 24, 24), coreMat);
      root.add(core);

      const ringMat = new THREE.MeshBasicMaterial({
        color: data.color,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(24, 0.8, 12, 48), ringMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(32, 0.6, 12, 48), ringMat);
      ring2.rotation.x = Math.PI / 3;
      root.add(ring1, ring2);

      const light = new THREE.PointLight(data.color, 3.5, 220);
      root.add(light);

      this.group.add(root);
      this.anomalies.push({ data, root, core, ring1, ring2 });
    });
  }

  _buildSatellites() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.5, roughness: 0.2 });

    SATELLITES_DATA.forEach((data) => {
      const root = new THREE.Group();
      root.position.set(...data.position);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.5, 10), metalMat);
      root.add(body);

      const dish = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.2, 16, 1, true), metalMat);
      dish.position.y = 3.0;
      dish.rotation.x = Math.PI;
      root.add(dish);

      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 0.12), panelMat);
        wing.position.set(side * 4.8, 0, 0);
        root.add(wing);
      });

      const beaconMat = new THREE.MeshBasicMaterial({ color: data.color });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beaconMat);
      beacon.position.y = -2.6;
      root.add(beacon);

      // Subtle beacon halo ring so players can spot satellites in deep space
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(6.5, 0.15, 8, 32),
        new THREE.MeshBasicMaterial({ color: data.color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
      );
      root.add(halo);

      this.group.add(root);
      this.satellites.push({ data, root, beacon });
    });
  }

  _buildCollectibles() {
    COLLECTIBLES_DATA.forEach((data) => {
      const root = new THREE.Group();
      root.position.set(...data.position);

      const mat = new THREE.MeshStandardMaterial({
        color: data.color,
        emissive: data.color,
        emissiveIntensity: 2.0,
        roughness: 0.15,
        metalness: 0.6
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), mat);
      root.add(crystal);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(6.2, 0.18, 8, 32),
        new THREE.MeshBasicMaterial({ color: data.color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
      );
      root.add(ring);

      this.group.add(root);
      this.collectibles.push({ data, root, crystal, ring, collected: false });
    });
  }

  syncCollected(collectedIds) {
    for (const c of this.collectibles) {
      c.collected = collectedIds.includes(c.data.id);
      c.root.visible = !c.collected;
    }
  }

  setMissionCheckpoints(points = []) {
    for (const cp of this.checkpoints) {
      this.group.remove(cp.mesh);
      cp.mesh.geometry.dispose();
      cp.mesh.material.dispose();
    }
    this.checkpoints = [];

    points.forEach((pt, idx) => {
      const geo = new THREE.TorusGeometry(18, 0.9, 12, 40);
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x22d3ee : 0x6366f1,
        transparent: true,
        opacity: idx === 0 ? 0.85 : 0.35,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...pt);
      mesh.lookAt(0, 0, 0);
      this.group.add(mesh);
      this.checkpoints.push({ index: idx, position: new THREE.Vector3(...pt), mesh, cleared: false });
    });
  }

  updateCheckpointHighlight(activeIndex) {
    this.checkpoints.forEach((cp, idx) => {
      cp.mesh.visible = idx >= activeIndex;
      cp.mesh.material.color.setHex(idx === activeIndex ? 0x22d3ee : 0x6366f1);
      cp.mesh.material.opacity = idx === activeIndex ? 0.9 : 0.28;
    });
  }

  update(dt, elapsed) {
    for (const a of this.anomalies) {
      a.core.rotation.y += dt * 0.5;
      a.core.rotation.x += dt * 0.25;
      a.ring1.rotation.z += dt * 0.6;
      a.ring2.rotation.y -= dt * 0.45;
    }

    for (const s of this.satellites) {
      s.root.rotation.y += dt * 0.25;
      s.root.rotation.z = Math.sin(elapsed * 0.6) * 0.12;
    }

    for (const c of this.collectibles) {
      if (!c.collected) {
        c.crystal.rotation.y += dt * 1.3;
        c.crystal.rotation.x += dt * 0.7;
        c.ring.rotation.x += dt * 0.9;
        c.ring.rotation.y += dt * 0.5;
      }
    }

    for (const cp of this.checkpoints) {
      if (cp.mesh.visible) {
        cp.mesh.rotation.z += dt * 0.9;
      }
    }
  }

  checkInteractions(shipPos, scanBonus, discoveredIds, collectedIds, onDiscoverAnomaly, onScanSatellite, onCollectItem) {
    // Anomalies
    for (const a of this.anomalies) {
      const dist = shipPos.distanceTo(a.root.position);
      if (dist <= a.data.discoveryRadius * scanBonus && !discoveredIds.includes(a.data.id)) {
        onDiscoverAnomaly(a.data);
      }
    }

    // Abandoned satellites
    for (const s of this.satellites) {
      const dist = shipPos.distanceTo(s.root.position);
      if (dist <= 45 * scanBonus && !collectedIds.includes(s.data.id)) {
        onScanSatellite(s.data);
      }
    }

    // Collectible crystals/resources
    for (const c of this.collectibles) {
      if (c.collected) continue;
      const dist = shipPos.distanceTo(c.root.position);
      if (dist <= 24 * Math.min(1.6, scanBonus)) {
        c.collected = true;
        c.root.visible = false;
        onCollectItem(c.data);
      }
    }
  }
}
