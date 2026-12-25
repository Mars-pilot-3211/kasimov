import * as THREE from 'three';
import { ASTEROID_CLUSTERS } from './UniverseData.js';

/**
 * High-performance instanced asteroid fields across multiple clusters
 * with irregular displaced geometries, rotation, collision deflection, and proximity alerts.
 */
export class AsteroidField {
  constructor(scene, ratio = 1.0) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.asteroids = [];
    this.meshes = [];
    this.dummy = new THREE.Object3D();

    this._buildFields(ratio);
  }

  _createRockGeometry(seed) {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 - seed) * Math.sin(v.z * 3.5 + seed * 0.5);
      const scale = 0.78 + n * 0.34;
      v.multiplyScalar(scale);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _buildFields(ratio) {
    const rockGeos = [
      this._createRockGeometry(1.4),
      this._createRockGeometry(5.2),
      this._createRockGeometry(9.7)
    ];

    const rockMats = [
      new THREE.MeshStandardMaterial({ color: 0x6b6f7a, roughness: 0.92, metalness: 0.12, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x7c6556, roughness: 0.9, metalness: 0.15, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x556270, roughness: 0.85, metalness: 0.25, flatShading: true })
    ];

    const buckets = [[], [], []];

    ASTEROID_CLUSTERS.forEach((cluster) => {
      const count = Math.max(20, Math.round(cluster.count * ratio));
      const [cx, cy, cz] = cluster.center;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rFactor = 0.35 + Math.random() * 0.65;
        const x = cx + Math.cos(angle) * cluster.radiusX * rFactor;
        const z = cz + Math.sin(angle) * cluster.radiusZ * rFactor;
        const y = cy + (Math.random() - 0.5) * cluster.height;
        const radius = 2.2 + Math.pow(Math.random(), 1.8) * 11.5;

        const variant = i % 3;
        const item = {
          clusterId: cluster.id,
          position: new THREE.Vector3(x, y, z),
          rotation: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
          rotSpeed: new THREE.Vector3(
            (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.45
          ),
          driftVel: new THREE.Vector3(
            (Math.random() - 0.5) * 1.4,
            (Math.random() - 0.5) * 0.4,
            (Math.random() - 0.5) * 1.4
          ),
          radius,
          variant,
          instanceIndex: buckets[variant].length
        };

        buckets[variant].push(item);
        this.asteroids.push(item);
      }
    });

    for (let v = 0; v < 3; v++) {
      const list = buckets[v];
      const inst = new THREE.InstancedMesh(rockGeos[v], rockMats[v], list.length);
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.frustumCulled = false;

      list.forEach((a, idx) => {
        this.dummy.position.copy(a.position);
        this.dummy.rotation.copy(a.rotation);
        this.dummy.scale.setScalar(a.radius);
        this.dummy.updateMatrix();
        inst.setMatrixAt(idx, this.dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
      this.meshes[v] = inst;
    }
  }

  update(dt, shipPos) {
    // Only update matrices for asteroids near enough to matter visually for great performance
    const maxActiveDistSq = 1800 * 1800;
    const dirty = [false, false, false];

    for (const a of this.asteroids) {
      if (shipPos && a.position.distanceToSquared(shipPos) > maxActiveDistSq) continue;

      a.rotation.x += a.rotSpeed.x * dt;
      a.rotation.y += a.rotSpeed.y * dt;
      a.rotation.z += a.rotSpeed.z * dt;
      a.position.addScaledVector(a.driftVel, dt * 0.25);

      this.dummy.position.copy(a.position);
      this.dummy.rotation.copy(a.rotation);
      this.dummy.scale.setScalar(a.radius);
      this.dummy.updateMatrix();
      this.meshes[a.variant].setMatrixAt(a.instanceIndex, this.dummy.matrix);
      dirty[a.variant] = true;
    }

    for (let v = 0; v < 3; v++) {
      if (dirty[v]) {
        this.meshes[v].instanceMatrix.needsUpdate = true;
      }
    }
  }

  /**
   * Returns proximity warning level (0..1) and handles elastic collision with asteroids.
   */
  checkCollisions(shipPos, velocity, onImpact) {
    const shipRadius = 4.2;
    let closestClearance = Infinity;

    for (const a of this.asteroids) {
      const dx = shipPos.x - a.position.x;
      const dy = shipPos.y - a.position.y;
      const dz = shipPos.z - a.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const hitDist = a.radius + shipRadius;

      if (distSq < (hitDist + 28) * (hitDist + 28)) {
        const dist = Math.sqrt(distSq);
        const clearance = dist - hitDist;
        if (clearance < closestClearance) closestClearance = clearance;

        if (dist < hitDist) {
          const normal = new THREE.Vector3(dx, dy, dz).normalize();
          if (normal.lengthSq() < 0.001) normal.set(0, 1, 0);
          shipPos.copy(a.position).addScaledVector(normal, hitDist + 1.2);

          const speedAlong = velocity.dot(normal);
          if (speedAlong < 0) {
            const impactSpeed = Math.abs(speedAlong);
            velocity.addScaledVector(normal, -speedAlong * 1.55);
            if (onImpact) {
              const dmg = Math.max(2, Math.min(18, impactSpeed * 0.14));
              onImpact(dmg);
            }
          }
        }
      }
    }

    if (closestClearance < 24) {
      return Math.max(0, Math.min(1, 1 - closestClearance / 24));
    }
    return 0;
  }
}
