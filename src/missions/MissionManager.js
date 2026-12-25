/**
 * Complete Mission System supporting Exploration, Navigation (Checkpoints & Stations),
 * and Collection missions with live progress tracking and credit rewards.
 */
export const MISSIONS_CATALOG = [
  {
    id: 'explore_worlds',
    title: 'First Horizons',
    type: 'Exploration',
    description: 'Chart the inner Helios Sector by scanning Terra Nova, Aridia IV, and Ignis Prime.',
    objectiveText: 'Discover inner planets',
    targets: ['terra_nova', 'aridia', 'ignis'],
    requiredCount: 3,
    rewardCredits: 650
  },
  {
    id: 'nav_slalom',
    title: 'Helios Orbital Slalom',
    type: 'Navigation',
    description: 'Test your thruster calibration by flying sequentially through 4 orbital navigation beacons.',
    objectiveText: 'Fly through orbital checkpoints',
    checkpoints: [
      [140, 25, 420],
      [280, 40, 220],
      [120, 15, 20],
      [-180, -10, 190]
    ],
    requiredCount: 4,
    rewardCredits: 800
  },
  {
    id: 'collect_crystals',
    title: 'Crystal Harvest',
    type: 'Collection',
    description: 'Locate and collect 3 rare cosmic crystal caches scattered near asteroid clusters.',
    objectiveText: 'Collect cosmic resource caches',
    requiredCount: 3,
    rewardCredits: 900
  },
  {
    id: 'nav_forge',
    title: 'Industrial Frontier',
    type: 'Navigation',
    description: 'Fly across the inner debris belt and dock at Hephaestus Forge near Ignis Prime.',
    objectiveText: 'Dock at Hephaestus Forge',
    targetStationId: 'hephaestus_forge',
    requiredCount: 1,
    rewardCredits: 750
  },
  {
    id: 'explore_outer',
    title: 'Deep Rim Expedition',
    type: 'Exploration',
    description: 'Venture into deep space and survey the outer giants: Aurelia Major, Kronos Halo, and Nyx Abyss.',
    objectiveText: 'Discover outer-rim planets',
    targets: ['aurelia', 'kronos', 'nyx'],
    requiredCount: 3,
    rewardCredits: 1400
  },
  {
    id: 'collect_satellites',
    title: 'Silent Sentinels',
    type: 'Collection',
    description: 'Approach and extract telemetry from all 3 abandoned survey satellites in the sector.',
    objectiveText: 'Recover satellite telemetry',
    requiredCount: 3,
    rewardCredits: 1200
  },
  {
    id: 'explore_anomalies',
    title: 'Enigma Protocol',
    type: 'Exploration',
    description: 'Investigate the mysterious Quantum Monolith Alpha and the Chromatic Singularity.',
    objectiveText: 'Scan unknown anomalies',
    targets: ['monolith_alpha', 'void_singularity'],
    requiredCount: 2,
    rewardCredits: 1800
  }
];

export class MissionManager {
  constructor(progress, spaceObjects, onMissionComplete, onMissionUpdate) {
    this.progress = progress;
    this.spaceObjects = spaceObjects;
    this.onMissionComplete = onMissionComplete;
    this.onMissionUpdate = onMissionUpdate;

    this.syncActiveMissionVisuals();
    this.evaluateAll();
  }

  setActiveMission(missionId) {
    const exists = MISSIONS_CATALOG.find((m) => m.id === missionId);
    if (!exists) return;
    this.progress.activeMissionId = missionId;
    this.syncActiveMissionVisuals();
    this.evaluateAll();
    if (this.onMissionUpdate) this.onMissionUpdate();
  }

  getActiveMission() {
    if (!this.progress.activeMissionId) return null;
    return MISSIONS_CATALOG.find((m) => m.id === this.progress.activeMissionId) || null;
  }

  getMissionStatus(mission) {
    const completed = this.progress.completedMissions.includes(mission.id);
    let current = 0;

    if (mission.id === 'explore_worlds' || mission.id === 'explore_outer' || mission.id === 'explore_anomalies') {
      current = mission.targets.filter((id) => this.progress.discoveredIds.includes(id)).length;
    } else if (mission.id === 'nav_slalom') {
      current = Math.min(mission.requiredCount, this.progress.missionProgress.nav_slalom || 0);
    } else if (mission.id === 'collect_crystals') {
      const crystalIds = this.progress.collectedObjects.filter((id) => id.startsWith('res_'));
      current = Math.min(mission.requiredCount, crystalIds.length);
    } else if (mission.id === 'nav_forge') {
      current = this.progress.visitedStationIds.includes(mission.targetStationId) ? 1 : 0;
    } else if (mission.id === 'collect_satellites') {
      const satIds = this.progress.collectedObjects.filter((id) => id.startsWith('sat_'));
      current = Math.min(mission.requiredCount, satIds.length);
    }

    return {
      completed,
      current,
      required: mission.requiredCount,
      isActive: this.progress.activeMissionId === mission.id
    };
  }

  syncActiveMissionVisuals() {
    const active = this.getActiveMission();
    if (active && active.id === 'nav_slalom' && !this.progress.completedMissions.includes('nav_slalom')) {
      const idx = this.progress.missionProgress.nav_slalom || 0;
      this.spaceObjects.setMissionCheckpoints(active.checkpoints);
      this.spaceObjects.updateCheckpointHighlight(idx);
    } else {
      this.spaceObjects.setMissionCheckpoints([]);
    }
  }

  checkCheckpoints(shipPos, onCheckpoint) {
    const active = this.getActiveMission();
    if (!active || active.id !== 'nav_slalom' || this.progress.completedMissions.includes('nav_slalom')) return null;

    const idx = this.progress.missionProgress.nav_slalom || 0;
    const cp = this.spaceObjects.checkpoints[idx];
    if (!cp) return null;

    if (shipPos.distanceTo(cp.position) <= 26) {
      this.progress.missionProgress.nav_slalom = idx + 1;
      this.spaceObjects.updateCheckpointHighlight(idx + 1);
      if (onCheckpoint) onCheckpoint(idx + 1, active.checkpoints.length);
      this.evaluateAll();
      if (this.onMissionUpdate) this.onMissionUpdate();
    }

    // Return active checkpoint position for HUD pointer
    const nextCp = this.spaceObjects.checkpoints[this.progress.missionProgress.nav_slalom || 0];
    return nextCp ? nextCp.position : null;
  }

  evaluateAll() {
    for (const mission of MISSIONS_CATALOG) {
      if (this.progress.completedMissions.includes(mission.id)) continue;
      const status = this.getMissionStatus(mission);
      if (status.current >= mission.requiredCount) {
        this.progress.completedMissions.push(mission.id);
        this.progress.credits += mission.rewardCredits;

        if (mission.id === 'nav_slalom') {
          this.spaceObjects.setMissionCheckpoints([]);
        }

        // Automatically select next uncompleted mission if current completed
        if (this.progress.activeMissionId === mission.id) {
          const next = MISSIONS_CATALOG.find((m) => !this.progress.completedMissions.includes(m.id));
          this.progress.activeMissionId = next ? next.id : null;
          this.syncActiveMissionVisuals();
        }

        if (this.onMissionComplete) {
          this.onMissionComplete(mission);
        }
      }
    }
  }
}
