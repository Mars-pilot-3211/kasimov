/**
 * Defines ship models, visual customization palettes, and upgrade progression.
 */
export const SHIP_MODELS = [
  {
    id: 'aether',
    name: 'Aether Mk-IV Interceptor',
    role: 'Balanced Reconnaissance Fighter',
    cost: 0,
    description: 'Agile delta-wing starfighter with twin vector thrusters and responsive atmospheric handling.',
    stats: { speedMult: 1.0, boostMult: 1.0, handlingMult: 1.1, armorMult: 1.0, fuelMult: 1.0 }
  },
  {
    id: 'valkyrie',
    name: 'Valkyrie Deep Explorer',
    role: 'Long-Range Science Vessel',
    cost: 1200,
    description: 'Forward-swept exploration craft equipped with twin extended warp nacelles and high-capacity fuel cells.',
    stats: { speedMult: 1.12, boostMult: 1.2, handlingMult: 1.0, armorMult: 1.1, fuelMult: 1.35 }
  },
  {
    id: 'titan',
    name: 'Titan Vanguard Cruiser',
    role: 'Heavy Armored Corvette',
    cost: 2400,
    description: 'Reinforced triple-engine exploration cruiser built to survive dense asteroid belts and deep-sector expeditions.',
    stats: { speedMult: 0.96, boostMult: 1.15, handlingMult: 0.92, armorMult: 1.6, fuelMult: 1.45 }
  }
];

export const UPGRADE_DEFS = [
  {
    id: 'engine',
    name: 'Ion Thruster Core',
    maxLevel: 5,
    baseCost: 300,
    description: 'Increases top cruising speed and forward thrust.',
    perLevelText: '+18% Top Speed'
  },
  {
    id: 'boost',
    name: 'Plasma Afterburner',
    maxLevel: 5,
    baseCost: 350,
    description: 'Increases boost velocity and boost regeneration rate.',
    perLevelText: '+16% Boost Power'
  },
  {
    id: 'handling',
    name: 'Gyroscopic RCS Array',
    maxLevel: 5,
    baseCost: 260,
    description: 'Sharpens pitch, yaw, roll agility and damping.',
    perLevelText: '+14% Maneuverability'
  },
  {
    id: 'fuel',
    name: 'Deuterium Fuel Tank',
    maxLevel: 5,
    baseCost: 250,
    description: 'Expands maximum fuel capacity and reduces consumption.',
    perLevelText: '+25% Fuel Capacity'
  },
  {
    id: 'scanner',
    name: 'Subspace Long Scanner',
    maxLevel: 5,
    baseCost: 280,
    description: 'Increases planet, anomaly, and resource discovery range.',
    perLevelText: '+22% Scan Radius'
  },
  {
    id: 'navigation',
    name: 'Quantum Nav Computer',
    maxLevel: 5,
    baseCost: 320,
    description: 'Accelerates autopilot warp alignment and radar precision.',
    perLevelText: '+20% Warp Speed'
  },
  {
    id: 'armor',
    name: 'Nanocomposite Hull',
    maxLevel: 5,
    baseCost: 300,
    description: 'Increases maximum hull integrity and impact resistance.',
    perLevelText: '+25% Hull Integrity'
  }
];

export const COLOR_PRESETS = {
  hull: ['#d8e4f2', '#1e293b', '#f8fafc', '#7c2d12', '#312e81', '#0f766e'],
  accent: ['#38bdf8', '#f97316', '#a855f7', '#10b981', '#f43f5e', '#eab308'],
  engine: ['#00d9ff', '#ff5e1a', '#c026d3', '#22c55e', '#fbbf24', '#60a5fa'],
  light: ['#38bdf8', '#fb923c', '#e879f9', '#34d399', '#f87171', '#facc15']
};

export function getUpgradeCost(def, currentLevel) {
  return Math.round(def.baseCost * Math.pow(1.55, currentLevel - 1));
}

export function computeShipStats(progress) {
  const ship = SHIP_MODELS.find((s) => s.id === progress.currentShipId) || SHIP_MODELS[0];
  const u = progress.upgrades || {};

  const engineLvl = u.engine || 1;
  const boostLvl = u.boost || 1;
  const handlingLvl = u.handling || 1;
  const fuelLvl = u.fuel || 1;
  const scannerLvl = u.scanner || 1;
  const navLvl = u.navigation || 1;
  const armorLvl = u.armor || 1;

  return {
    shipMeta: ship,
    maxSpeed: Math.round(135 * ship.stats.speedMult * (1 + (engineLvl - 1) * 0.18)),
    acceleration: 75 * ship.stats.speedMult * (1 + (engineLvl - 1) * 0.15),
    boostSpeed: Math.round(255 * ship.stats.boostMult * (1 + (boostLvl - 1) * 0.16)),
    boostRegen: 14 * (1 + (boostLvl - 1) * 0.18),
    turnRate: 1.55 * ship.stats.handlingMult * (1 + (handlingLvl - 1) * 0.14),
    rollRate: 2.15 * ship.stats.handlingMult * (1 + (handlingLvl - 1) * 0.14),
    maxFuel: Math.round(100 * ship.stats.fuelMult * (1 + (fuelLvl - 1) * 0.25)),
    fuelEfficiency: 1 / (1 + (fuelLvl - 1) * 0.14),
    scanRangeBonus: 1 + (scannerLvl - 1) * 0.22,
    warpSpeedMult: 1 + (navLvl - 1) * 0.2,
    maxHull: Math.round(100 * ship.stats.armorMult * (1 + (armorLvl - 1) * 0.25)),
    damageReduction: 1 / (1 + (armorLvl - 1) * 0.18)
  };
}
