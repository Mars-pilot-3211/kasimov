/**
 * Canonical definitions for the Helios Sector: stars, 7 unique planets, moons,
 * space stations, asteroid belts, abandoned satellites, and anomalies.
 */

export const STAR_DATA = {
  id: 'helios',
  name: 'Helios Prime',
  kind: 'star',
  classification: 'G2V Yellow-White Main Sequence Star',
  position: [0, 0, 0],
  radius: 115,
  discoveryRadius: 420,
  color: '#ffcf70',
  description: 'A luminous main-sequence star anchoring the Helios Sector. Intense solar winds illuminate all inner and outer worlds.'
};

export const PLANETS_DATA = [
  {
    id: 'terra_nova',
    name: 'Terra Nova',
    kind: 'planet',
    planetType: 'earth',
    classification: 'Temperate Oceanic World',
    position: [0, 0, 650],
    radius: 56,
    discoveryRadius: 195,
    rotationSpeed: 0.045,
    atmosphereColor: '#48a9ff',
    color: '#3b82f6',
    description: 'Deep sapphire oceans, verdant continental shelves, dynamic cloud bands, and a breathable nitrogen-oxygen atmosphere.',
    moons: [
      { id: 'luna_ii', name: 'Luna II', radius: 11, orbitRadius: 115, orbitSpeed: 0.12, color: '#cbd5e1', seed: 11 }
    ]
  },
  {
    id: 'aridia',
    name: 'Aridia IV',
    kind: 'planet',
    planetType: 'desert',
    classification: 'Arid Canyon Desert World',
    position: [-920, 45, -320],
    radius: 48,
    discoveryRadius: 185,
    rotationSpeed: 0.038,
    atmosphereColor: '#ff7b3b',
    color: '#ea580c',
    description: 'Iron-rich crimson dunes, towering basalt mesas, and swirling silicate dust storms across equatorial canyons.',
    moons: []
  },
  {
    id: 'glacius',
    name: 'Glacius IX',
    kind: 'planet',
    planetType: 'ice',
    classification: 'Cryogenic Glacial World',
    position: [1150, -55, 760],
    radius: 52,
    discoveryRadius: 190,
    rotationSpeed: 0.032,
    atmosphereColor: '#8be9ff',
    color: '#67e8f9',
    description: 'Frozen methane plains fractured by crystalline mountain ridges and reflective subsurface ice sheets.',
    moons: [
      { id: 'frost_shard', name: 'Frost Shard', radius: 8.5, orbitRadius: 96, orbitSpeed: 0.16, color: '#e0f2fe', seed: 29 }
    ]
  },
  {
    id: 'ignis',
    name: 'Ignis Prime',
    kind: 'planet',
    planetType: 'lava',
    classification: 'Volcanic Magma World',
    position: [-470, -28, -740],
    radius: 44,
    discoveryRadius: 180,
    rotationSpeed: 0.05,
    atmosphereColor: '#ff3b1f',
    color: '#ef4444',
    description: 'Tectonically unstable crust split by glowing rivers of molten magma and superheated thermal plumes.',
    moons: []
  },
  {
    id: 'aurelia',
    name: 'Aurelia Major',
    kind: 'planet',
    planetType: 'gas',
    classification: 'Jovian Gas Supergiant',
    position: [1680, 95, -1120],
    radius: 118,
    discoveryRadius: 310,
    rotationSpeed: 0.065,
    atmosphereColor: '#f59e0b',
    color: '#f59e0b',
    description: 'Colossal multi-banded hydrogen giant dominated by supersonic amber jet streams and an ancient anti-cyclonic storm.',
    moons: [
      { id: 'aur_io', name: 'Io Minor', radius: 13, orbitRadius: 195, orbitSpeed: 0.09, color: '#fde047', seed: 42 },
      { id: 'aur_cal', name: 'Callisto Rift', radius: 10, orbitRadius: 250, orbitSpeed: -0.06, color: '#94a3b8', seed: 73 }
    ]
  },
  {
    id: 'kronos',
    name: 'Kronos Halo',
    kind: 'planet',
    planetType: 'ringed',
    classification: 'Ringed Ice-Silicate Giant',
    position: [-1820, 110, 1340],
    radius: 78,
    discoveryRadius: 270,
    rotationSpeed: 0.04,
    atmosphereColor: '#5eead4',
    color: '#2dd4bf',
    hasRings: true,
    ringInner: 105,
    ringOuter: 196,
    description: 'Cerulean-ochre giant encircled by dazzling concentric ice and mineral rings stretching hundreds of kilometers.',
    moons: []
  },
  {
    id: 'nyx',
    name: 'Nyx Abyss',
    kind: 'planet',
    planetType: 'alien',
    classification: 'Bioluminescent Exoplanet',
    position: [640, 160, -2100],
    radius: 60,
    discoveryRadius: 210,
    rotationSpeed: 0.036,
    atmosphereColor: '#d946ef',
    color: '#c084fc',
    description: 'Deep-rim exoplanet bathed in violet nebula light with glowing bioluminescent fungal continents.',
    moons: []
  }
];

export const STATIONS_DATA = [
  {
    id: 'aegis_hub',
    name: 'Aegis Orbital Hub',
    kind: 'station',
    position: [115, 22, 540],
    discoveryRadius: 140,
    dockingRadius: 34,
    color: '#38bdf8',
    accentColor: '#22d3ee',
    description: 'Primary Frontier Command station orbiting Terra Nova. Equipped with shipyard, refuel bays, and mission uplink.'
  },
  {
    id: 'hephaestus_forge',
    name: 'Hephaestus Forge',
    kind: 'station',
    position: [-635, -12, -620],
    discoveryRadius: 140,
    dockingRadius: 34,
    color: '#fb923c',
    accentColor: '#f97316',
    description: 'Industrial orbital refinery harvesting geothermal energy near Ignis Prime and the Inner Asteroid Belt.'
  },
  {
    id: 'horizon_relay',
    name: 'Horizon Deep Relay',
    kind: 'station',
    position: [-1630, 120, 1200],
    discoveryRadius: 140,
    dockingRadius: 34,
    color: '#a855f7',
    accentColor: '#e879f9',
    description: 'Long-range subspace observatory stationed along the outer rim overlooking Kronos Halo.'
  }
];

export const ASTEROID_CLUSTERS = [
  { id: 'belt_inner', name: 'Inner Debris Belt', center: [-520, 10, -180], radiusX: 340, radiusZ: 280, height: 95, count: 260 },
  { id: 'belt_kronos', name: 'Kronos Shepherd Cluster', center: [-1350, 75, 920], radiusX: 290, radiusZ: 290, height: 110, count: 200 },
  { id: 'belt_aurelia', name: 'Aurelia Trojan Field', center: [1220, 45, -750], radiusX: 320, radiusZ: 260, height: 100, count: 210 }
];

export const ANOMALIES_DATA = [
  {
    id: 'monolith_alpha',
    name: 'Quantum Monolith Alpha',
    kind: 'anomaly',
    position: [320, 125, -1480],
    discoveryRadius: 130,
    color: '#e879f9',
    description: 'Unexplained crystalline hyper-structure emitting rhythmic subspace harmonics.'
  },
  {
    id: 'void_singularity',
    name: 'Chromatic Singularity',
    kind: 'anomaly',
    position: [1950, -110, 150],
    discoveryRadius: 150,
    color: '#22d3ee',
    description: 'Stable micro-singularity surrounded by ionized plasma filaments.'
  }
];

export const SATELLITES_DATA = [
  { id: 'sat_voyager', name: 'Lost Probe Voyager-7', kind: 'satellite', position: [-340, 35, 310], color: '#38bdf8' },
  { id: 'sat_sentinel', name: 'Relay Sentinel-12', kind: 'satellite', position: [820, -20, 390], color: '#fbbf24' },
  { id: 'sat_deep', name: 'Deep Survey Beacon-X', kind: 'satellite', position: [140, 95, -1180], color: '#a855f7' }
];

export function getAllNavigableLocations() {
  return [
    STAR_DATA,
    ...PLANETS_DATA,
    ...STATIONS_DATA,
    ...ANOMALIES_DATA
  ];
}

export function findLocationById(id) {
  return getAllNavigableLocations().find((loc) => loc.id === id) || null;
}
