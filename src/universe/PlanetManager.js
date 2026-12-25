import * as THREE from 'three';
import { Planet } from './Planet.js';
import { PLANETS_DATA, STAR_DATA } from './UniverseData.js';

/**
 * Manages Helios Prime and all 7 planets, handling discovery checks and soft atmospheric repulsion.
 */
export class PlanetManager {
  constructor(scene, segments = 64) {
    this.scene = scene;
    this.bodies = [];

    this.star = new Planet(STAR_DATA, Math.max(40, segments));
    this.scene.add(this.star.group);
    this.bodies.push(this.star);

    for (const pData of PLANETS_DATA) {
      const planet = new Planet(pData, segments);
      this.scene.add(planet.group);
      this.bodies.push(planet);
    }
  }

  update(dt, elapsed) {
    for (const b of this.bodies) {
      b.update(dt, elapsed);
    }
  }

  /**
   * Checks discovery range (boosted by scanner upgrade) and prevents flying through solid planets.
   */
  checkShipInteractions(shipPos, velocity, scanRangeBonus, discoveredIds, onDiscover, onCollision) {
    let nearestPlanet = null;
    let nearestDist = Infinity;

    for (const body of this.bodies) {
      const dist = shipPos.distanceTo(body.group.position);
      const surfaceDist = dist - body.data.radius;

      if (body.data.kind === 'planet' && surfaceDist < nearestDist) {
        nearestDist = surfaceDist;
        nearestPlanet = body.data;
      }

      // Discovery check
      const effectiveDiscoverRadius = body.data.discoveryRadius * scanRangeBonus;
      if (dist <= effectiveDiscoverRadius && !discoveredIds.includes(body.data.id)) {
        onDiscover(body.data);
      }

      // Soft planetary atmosphere / surface pushback so ship never clips inside
      const safeRadius = body.data.radius + (body.data.kind === 'star' ? 35 : 10);
      if (dist < safeRadius) {
        const normal = shipPos.clone().sub(body.group.position).normalize();
        if (normal.lengthSq() < 0.001) normal.set(0, 1, 0);
        shipPos.copy(body.group.position).addScaledVector(normal, safeRadius + 1.5);
        // Reflect inward velocity smoothly
        const vn = velocity.dot(normal);
        if (vn < 0) {
          velocity.addScaledVector(normal, -vn * 1.45);
          if (onCollision) onCollision(body.data.kind === 'star' ? 14 : 6);
        }
      }
    }

    return { nearestPlanet, nearestSurfaceDist: nearestDist };
  }
}
