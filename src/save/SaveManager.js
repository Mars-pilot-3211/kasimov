const SAVE_KEY = 'space_explorer_save_v1';
const SETTINGS_KEY = 'space_explorer_settings_v1';

export const DEFAULT_SETTINGS = {
  graphicsQuality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
  resolutionScale: 1.0,
  shadowQuality: 'medium', // 'off' | 'low' | 'medium' | 'high'
  bloomEnabled: true,
  motionEffects: true,
  soundVolume: 0.75,
  musicVolume: 0.45,
  mouseSensitivity: 1.0,
  cameraSensitivity: 1.0,
  invertMouse: false,
  assistedFlight: true,
  mouseFlight: false
};

export function createDefaultProgress() {
  return {
    version: 1,
    timestamp: Date.now(),
    credits: 600,
    fuel: 100,
    hull: 100,
    currentShipId: 'aether',
    unlockedShips: ['aether'],
    shipColors: {
      hull: '#d8e4f2',
      accent: '#38bdf8',
      engine: '#00d9ff',
      light: '#38bdf8'
    },
    upgrades: {
      engine: 1,
      boost: 1,
      handling: 1,
      fuel: 1,
      scanner: 1,
      navigation: 1,
      armor: 1
    },
    discoveredIds: ['helios', 'terra_nova', 'aegis_hub'],
    visitedStationIds: ['aegis_hub'],
    completedMissions: [],
    activeMissionId: 'explore_worlds',
    missionProgress: {},
    collectedObjects: [],
    resources: {
      titanium: 12,
      plasmaCore: 2,
      darkCrystal: 0,
      quantumData: 1
    },
    selectedTargetId: 'aridia',
    shipPosition: { x: 0, y: 18, z: 540 },
    shipRotation: { x: 0, y: 0, z: 0, w: 1 },
    playTimeSeconds: 0
  };
}

/**
 * Manages persistence of player progress and game settings in LocalStorage.
 * Safely handles missing, partial, or corrupted JSON data.
 */
export class SaveManager {
  constructor() {
    this.settings = this.loadSettings();
    this.progress = null;
  }

  hasSaveGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && typeof parsed === 'object' && parsed.version === 1);
    } catch {
      return false;
    }
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return this.sanitizeSettings(parsed);
    } catch (err) {
      console.warn('[SaveManager] Corrupted settings detected, using defaults.', err);
      return { ...DEFAULT_SETTINGS };
    }
  }

  sanitizeSettings(raw) {
    const s = { ...DEFAULT_SETTINGS };
    if (!raw || typeof raw !== 'object') return s;
    if (['low', 'medium', 'high', 'ultra'].includes(raw.graphicsQuality)) s.graphicsQuality = raw.graphicsQuality;
    if (typeof raw.resolutionScale === 'number' && raw.resolutionScale >= 0.5 && raw.resolutionScale <= 1.5) s.resolutionScale = raw.resolutionScale;
    if (['off', 'low', 'medium', 'high'].includes(raw.shadowQuality)) s.shadowQuality = raw.shadowQuality;
    if (typeof raw.bloomEnabled === 'boolean') s.bloomEnabled = raw.bloomEnabled;
    if (typeof raw.motionEffects === 'boolean') s.motionEffects = raw.motionEffects;
    if (typeof raw.soundVolume === 'number') s.soundVolume = Math.max(0, Math.min(1, raw.soundVolume));
    if (typeof raw.musicVolume === 'number') s.musicVolume = Math.max(0, Math.min(1, raw.musicVolume));
    if (typeof raw.mouseSensitivity === 'number') s.mouseSensitivity = Math.max(0.2, Math.min(3, raw.mouseSensitivity));
    if (typeof raw.cameraSensitivity === 'number') s.cameraSensitivity = Math.max(0.2, Math.min(3, raw.cameraSensitivity));
    if (typeof raw.invertMouse === 'boolean') s.invertMouse = raw.invertMouse;
    if (typeof raw.assistedFlight === 'boolean') s.assistedFlight = raw.assistedFlight;
    if (typeof raw.mouseFlight === 'boolean') s.mouseFlight = raw.mouseFlight;
    return s;
  }

  saveSettings(settings) {
    this.settings = this.sanitizeSettings(settings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (err) {
      console.warn('[SaveManager] Failed to save settings:', err);
    }
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        this.progress = createDefaultProgress();
        return this.progress;
      }
      const parsed = JSON.parse(raw);
      this.progress = this.sanitizeProgress(parsed);
      return this.progress;
    } catch (err) {
      console.warn('[SaveManager] Corrupted save file detected, creating fresh save.', err);
      this.progress = createDefaultProgress();
      return this.progress;
    }
  }

  sanitizeProgress(raw) {
    const def = createDefaultProgress();
    if (!raw || typeof raw !== 'object') return def;

    const p = {
      ...def,
      credits: typeof raw.credits === 'number' && Number.isFinite(raw.credits) ? Math.max(0, raw.credits) : def.credits,
      fuel: typeof raw.fuel === 'number' && Number.isFinite(raw.fuel) ? Math.max(0, Math.min(250, raw.fuel)) : def.fuel,
      hull: typeof raw.hull === 'number' && Number.isFinite(raw.hull) ? Math.max(10, Math.min(300, raw.hull)) : def.hull,
      currentShipId: typeof raw.currentShipId === 'string' ? raw.currentShipId : def.currentShipId,
      unlockedShips: Array.isArray(raw.unlockedShips) && raw.unlockedShips.length ? [...new Set(raw.unlockedShips)] : def.unlockedShips,
      shipColors: { ...def.shipColors, ...(raw.shipColors && typeof raw.shipColors === 'object' ? raw.shipColors : {}) },
      upgrades: { ...def.upgrades, ...(raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}) },
      discoveredIds: Array.isArray(raw.discoveredIds) ? [...new Set(raw.discoveredIds)] : def.discoveredIds,
      visitedStationIds: Array.isArray(raw.visitedStationIds) ? [...new Set(raw.visitedStationIds)] : def.visitedStationIds,
      completedMissions: Array.isArray(raw.completedMissions) ? [...new Set(raw.completedMissions)] : def.completedMissions,
      activeMissionId: typeof raw.activeMissionId === 'string' || raw.activeMissionId === null ? raw.activeMissionId : def.activeMissionId,
      missionProgress: raw.missionProgress && typeof raw.missionProgress === 'object' ? raw.missionProgress : {},
      collectedObjects: Array.isArray(raw.collectedObjects) ? [...new Set(raw.collectedObjects)] : [],
      resources: { ...def.resources, ...(raw.resources && typeof raw.resources === 'object' ? raw.resources : {}) },
      selectedTargetId: typeof raw.selectedTargetId === 'string' || raw.selectedTargetId === null ? raw.selectedTargetId : def.selectedTargetId,
      shipPosition: raw.shipPosition && typeof raw.shipPosition.x === 'number' ? raw.shipPosition : def.shipPosition,
      shipRotation: raw.shipRotation && typeof raw.shipRotation.w === 'number' ? raw.shipRotation : def.shipRotation,
      playTimeSeconds: typeof raw.playTimeSeconds === 'number' ? raw.playTimeSeconds : 0,
      timestamp: Date.now()
    };

    return p;
  }

  newGame() {
    this.progress = createDefaultProgress();
    this.saveProgress(this.progress);
    return this.progress;
  }

  saveProgress(progress = this.progress) {
    if (!progress) return;
    this.progress = progress;
    this.progress.timestamp = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.progress));
    } catch (err) {
      console.warn('[SaveManager] Failed to persist progress:', err);
    }
  }
}
