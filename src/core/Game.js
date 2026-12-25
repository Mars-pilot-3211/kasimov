import * as THREE from 'three';
import { SaveManager } from '../save/SaveManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { SceneManager } from './SceneManager.js';
import { Renderer, GRAPHICS_PRESETS } from './Renderer.js';
import { CameraManager, CAMERA_LABELS } from './CameraManager.js';
import { Starfield } from '../universe/Starfield.js';
import { Nebula } from '../universe/Nebula.js';
import { PlanetManager } from '../universe/PlanetManager.js';
import { AsteroidField } from '../universe/AsteroidField.js';
import { SpaceObjects } from '../universe/SpaceObjects.js';
import { StationManager } from '../stations/StationManager.js';
import { Spaceship } from '../spaceship/Spaceship.js';
import { EngineEffects } from '../spaceship/EngineEffects.js';
import { FlightController } from '../spaceship/FlightController.js';
import {
  SHIP_MODELS,
  UPGRADE_DEFS,
  computeShipStats,
  getUpgradeCost
} from '../spaceship/ShipCustomization.js';
import { MissionManager } from '../missions/MissionManager.js';
import { findLocationById } from '../universe/UniverseData.js';
import { GalaxyMap } from '../navigation/GalaxyMap.js';
import { UIManager } from '../ui/UIManager.js';
import { MainMenu } from '../ui/MainMenu.js';
import { HUD } from '../ui/HUD.js';
import { MissionUI } from '../ui/MissionUI.js';
import { StationUI } from '../ui/StationUI.js';
import { SettingsUI } from '../ui/SettingsUI.js';
import { PauseMenu } from '../ui/PauseMenu.js';

/**
 * Main SPACE EXPLORER game coordinator managing lifecycle, state transitions,
 * input, physics, rendering loop, and UI orchestration.
 */
export class Game {
  constructor(container) {
    this.container = container;
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'docked'
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.autoSaveTimer = 0;
    this.wasBoosting = false;

    // Persistence & Audio
    this.saveManager = new SaveManager();
    this.settings = this.saveManager.settings;
    this.progress = this.saveManager.loadProgress();
    this.audio = new AudioManager(this.settings);
    this.uiManager = new UIManager();

    // 3D Core
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.sceneManager = new SceneManager();
    this.sceneManager.applyShadowQuality(this.settings.shadowQuality);
    this.cameraManager = new CameraManager(aspect, this.settings);
    this.renderer = new Renderer(container, this.sceneManager.scene, this.cameraManager.camera, this.settings);

    // Universe
    const preset = GRAPHICS_PRESETS[this.settings.graphicsQuality] || GRAPHICS_PRESETS.high;
    this.starfield = new Starfield(this.sceneManager.scene, preset.starMultiplier);
    this.nebula = new Nebula(this.sceneManager.scene);
    this.planetManager = new PlanetManager(this.sceneManager.scene, preset.planetSegments);
    this.asteroidField = new AsteroidField(this.sceneManager.scene, preset.asteroidRatio);
    this.spaceObjects = new SpaceObjects(this.sceneManager.scene);
    this.stationManager = new StationManager(this.sceneManager.scene);

    // Spaceship & Flight
    const stats = computeShipStats(this.progress);
    this.spaceship = new Spaceship(this.progress.currentShipId, this.progress.shipColors);
    this.sceneManager.add(this.spaceship.group);
    this.engineEffects = new EngineEffects(this.sceneManager.scene, this.progress.shipColors.engine);
    this.flightController = new FlightController(this.spaceship, this.settings, stats);

    // Missions
    this.missionManager = new MissionManager(
      this.progress,
      this.spaceObjects,
      (mission) => {
        this.audio.playMissionComplete();
        this.uiManager.showNotification(
          `MISSION COMPLETE: ${mission.title.toUpperCase()}`,
          `+${mission.rewardCredits} CR credited to your account`,
          'mission',
          5.0
        );
        this.saveCurrentState();
      },
      () => this.saveCurrentState()
    );

    // UI Screens
    this._initUI();
    this._applyProgressToShip();
    this._bindGlobalEvents();

    // Show Main Menu
    this.mainMenu.show(this.saveManager.hasSaveGame(), this.progress);
    this._animate();
  }

  _initUI() {
    this.mainMenu = new MainMenu(document.getElementById('main-menu'), this.audio, {
      onNewGame: () => this.startNewGame(),
      onContinue: () => this.continueGame(),
      onSettings: () => this.settingsUI.open(this.settings),
      onCredits: () => this.pauseMenu.openCredits()
    });

    this.hud = new HUD(document.getElementById('hud'), {
      onOpenMap: () => this.toggleGalaxyMap(),
      onOpenMissions: () => this.toggleMissionModal(),
      onCycleCamera: () => this.cycleCamera(),
      onToggleGear: () => this.toggleGear(),
      onOpenPause: () => this.togglePause(),
      onDock: () => this.tryDock(),
      onCancelAutopilot: () => this.flightController.cancelAutopilot()
    });

    this.galaxyMap = new GalaxyMap(
      document.getElementById('galaxy-map-modal'),
      this.audio,
      (targetId) => {
        this.progress.selectedTargetId = targetId;
        this.saveCurrentState();
      },
      (loc) => this.engageWarpTo(loc),
      () => this.closeModalsToGame()
    );

    this.missionUI = new MissionUI(
      document.getElementById('mission-modal'),
      this.audio,
      this.missionManager,
      (missionId) => {
        this.missionManager.setActiveMission(missionId);
        this.saveCurrentState();
      },
      () => this.closeModalsToGame()
    );

    this.stationUI = new StationUI(document.getElementById('station-modal'), this.audio, {
      onUndock: () => this.undockFromStation(),
      onBuyUpgrade: (id) => this.buyUpgrade(id),
      onBuyShip: (id) => this.buyShip(id),
      onSelectShip: (id) => this.selectShip(id),
      onChangeColor: (part, hex) => this.changeShipColor(part, hex),
      onRepairHull: () => this.repairHull(),
      onRefuel: () => this.refuelShip(),
      onSellResource: (key, price) => this.sellResource(key, price),
      onSelectMission: (id) => {
        this.missionManager.setActiveMission(id);
        this.saveCurrentState();
      }
    });

    this.settingsUI = new SettingsUI(
      document.getElementById('settings-modal'),
      this.audio,
      this.settings,
      (newSettings) => this.applySettings(newSettings),
      () => this.settingsUI.close()
    );

    this.pauseMenu = new PauseMenu(
      document.getElementById('pause-modal'),
      document.getElementById('credits-modal'),
      this.audio,
      {
        onResume: () => this.resumeGame(),
        onOpenMap: () => {
          this.pauseMenu.closePause();
          this.galaxyMap.open(this.progress, this.spaceship.group.position);
        },
        onOpenMissions: () => {
          this.pauseMenu.closePause();
          this.missionUI.open();
        },
        onOpenSettings: () => this.settingsUI.open(this.settings),
        onExitToMenu: () => this.exitToMenu()
      }
    );
  }

  _applyProgressToShip() {
    this.spaceship.setModel(this.progress.currentShipId);
    this.spaceship.applyColors(this.progress.shipColors);
    this.engineEffects.setColor(this.progress.shipColors.engine);

    const stats = computeShipStats(this.progress);
    this.flightController.updateStats(stats);
    this.flightController.fuel = Math.min(stats.maxFuel, this.progress.fuel);
    this.flightController.hull = Math.min(stats.maxHull, this.progress.hull);
    this.flightController.velocity.set(0, 0, 0);
    this.flightController.angularVelocity.set(0, 0, 0);

    const p = this.progress.shipPosition;
    const r = this.progress.shipRotation;
    this.spaceship.group.position.set(p.x, p.y, p.z);
    this.spaceship.group.quaternion.set(r.x, r.y, r.z, r.w).normalize();

    this.spaceObjects.syncCollected(this.progress.collectedObjects);
    this.missionManager.progress = this.progress;
    this.missionManager.syncActiveMissionVisuals();
  }

  startNewGame() {
    this.progress = this.saveManager.newGame();
    this._applyProgressToShip();
    this._enterFlightMode('NEW EXPEDITION LAUNCHED', 'Approach Aegis Hub [F] to dock or explore the Helios Sector.');
  }

  continueGame() {
    this.progress = this.saveManager.loadProgress();
    this._applyProgressToShip();
    this._enterFlightMode('EXPEDITION RESUMED', `Welcome back, Commander · ${this.progress.credits} CR`);
  }

  _enterFlightMode(title, subtitle) {
    this.uiManager.flashTransition(() => {
      this.mainMenu.hide();
      this.pauseMenu.closePause();
      this.stationUI.close();
      this.galaxyMap.close();
      this.missionUI.close();
      this.hud.show();
      this.state = 'playing';
      this.cameraManager.isDockingOverride = false;
      this.flightController.controlsLocked = false;
      this.uiManager.showNotification(title, subtitle, 'info', 4.5);
    });
  }

  exitToMenu() {
    this.saveCurrentState();
    this.flightController.cancelAutopilot();
    this.flightController.clearInputs();
    this.uiManager.flashTransition(() => {
      this.hud.hide();
      this.pauseMenu.closePause();
      this.galaxyMap.close();
      this.missionUI.close();
      this.stationUI.close();
      this.state = 'menu';
      this.mainMenu.show(this.saveManager.hasSaveGame(), this.progress);
    });
  }

  saveCurrentState() {
    if (!this.progress) return;
    const pos = this.spaceship.group.position;
    const quat = this.spaceship.group.quaternion;
    this.progress.shipPosition = { x: pos.x, y: pos.y, z: pos.z };
    this.progress.shipRotation = { x: quat.x, y: quat.y, z: quat.z, w: quat.w };
    this.progress.fuel = this.flightController.fuel;
    this.progress.hull = this.flightController.hull;
    this.saveManager.saveProgress(this.progress);
  }

  applySettings(newSettings) {
    this.settings = { ...newSettings };
    this.saveManager.saveSettings(this.settings);

    this.renderer.applySettings(this.settings);
    this.sceneManager.applyShadowQuality(this.settings.shadowQuality);
    this.audio.updateVolumes(this.settings.soundVolume, this.settings.musicVolume);
    this.cameraManager.settings = this.settings;
    this.flightController.settings = this.settings;
  }

  _isModalBlockingFlight() {
    return this.galaxyMap.isOpen || this.missionUI.isOpen || this.settingsUI.isOpen || this.pauseMenu.isPaused || this.pauseMenu.isCreditsOpen || this.state === 'docked';
  }

  _bindGlobalEvents() {
    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.cameraManager.setAspect(w / Math.max(1, h));
      this.renderer.resize(w, h);
    });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      this.audio.unlock();

      if (e.code === 'Escape') {
        e.preventDefault();
        if (this.settingsUI.isOpen) {
          this.settingsUI.close();
        } else if (this.pauseMenu.isCreditsOpen) {
          this.pauseMenu.closeCredits();
        } else if (this.galaxyMap.isOpen || this.missionUI.isOpen) {
          this.closeModalsToGame();
        } else if (this.state === 'playing' || this.state === 'paused') {
          this.togglePause();
        }
        return;
      }

      if (this.state === 'menu' || this.state === 'docked') return;

      if (e.code === 'KeyM') {
        e.preventDefault();
        this.toggleGalaxyMap();
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        this.toggleMissionModal();
        return;
      }

      if (this._isModalBlockingFlight()) return;

      if (e.code === 'Space') e.preventDefault();
      if (e.code === 'KeyC' && !e.repeat) {
        this.cycleCamera();
        return;
      }
      if (e.code === 'KeyG' && !e.repeat) {
        this.toggleGear();
        return;
      }
      if (e.code === 'KeyF' && !e.repeat) {
        this.tryDock();
        return;
      }

      this.flightController.setKey(e.code, true);
    });

    window.addEventListener('keyup', (e) => {
      this.flightController.setKey(e.code, false);
    });

    window.addEventListener('blur', () => {
      this.flightController.clearInputs();
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || this._isModalBlockingFlight()) return;
      if (e.movementX || e.movementY) {
        this.cameraManager.handleMouseMove(e.movementX, e.movementY);
        this.flightController.addMouseSteering(e.movementX, e.movementY);
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.state !== 'playing' || this._isModalBlockingFlight()) return;
      this.cameraManager.handleWheel(e.deltaY);
    }, { passive: true });
  }

  cycleCamera() {
    this.audio.playClick();
    const mode = this.cameraManager.cycleMode();
    this.uiManager.showNotification('CAMERA VIEW', CAMERA_LABELS[mode], 'info', 1.8);
  }

  toggleGear() {
    this.audio.playClick();
    const deployed = this.spaceship.toggleLandingGear();
    this.uiManager.showNotification('LANDING GEAR', deployed ? 'Landing struts deployed' : 'Landing struts retracted', 'info', 1.8);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.flightController.clearInputs();
      this.pauseMenu.openPause();
    } else if (this.state === 'paused') {
      this.resumeGame();
    }
  }

  resumeGame() {
    this.pauseMenu.closePause();
    this.settingsUI.close();
    this.state = 'playing';
  }

  toggleGalaxyMap() {
    if (this.galaxyMap.isOpen) {
      this.closeModalsToGame();
    } else {
      this.missionUI.close();
      this.pauseMenu.closePause();
      this.flightController.clearInputs();
      this.state = 'paused';
      this.galaxyMap.open(this.progress, this.spaceship.group.position);
    }
  }

  toggleMissionModal() {
    if (this.missionUI.isOpen) {
      this.closeModalsToGame();
    } else {
      this.galaxyMap.close();
      this.pauseMenu.closePause();
      this.flightController.clearInputs();
      this.state = 'paused';
      this.missionUI.open();
    }
  }

  closeModalsToGame() {
    this.galaxyMap.close();
    this.missionUI.close();
    this.pauseMenu.closePause();
    if (this.state !== 'docked' && this.state !== 'menu') {
      this.state = 'playing';
    }
  }

  engageWarpTo(loc) {
    this.progress.selectedTargetId = loc.id;
    this.closeModalsToGame();

    const dest = new THREE.Vector3(...loc.position);
    const offsetRadius = (loc.radius || 38) + 85;
    const approachDir = this.spaceship.group.position.clone().sub(dest);
    if (approachDir.lengthSq() < 1) approachDir.set(0, 0.2, 1);
    approachDir.normalize();
    const stopPoint = dest.clone().addScaledVector(approachDir, offsetRadius);

    this.uiManager.showNotification('HYPERDRIVE ENGAGED', `Warping to ${loc.name}`, 'info', 3.5);
    this.flightController.startAutopilot(stopPoint, () => {
      this.audio.playCheckpoint();
      this.uiManager.showNotification('ARRIVED AT DESTINATION', `${loc.name} · Subspace cruise complete`, 'discovery', 3.2);
    });
  }

  tryDock() {
    if (!this.currentDockCandidate || this.state !== 'playing') return;
    const { station } = this.currentDockCandidate;
    this.state = 'docked';
    this.flightController.clearInputs();
    this.audio.playDock();

    this.stationManager.dockAt(
      station,
      this.spaceship,
      this.flightController,
      this.cameraManager,
      (stationData) => {
        if (!this.progress.visitedStationIds.includes(stationData.id)) {
          this.progress.visitedStationIds.push(stationData.id);
        }
        this.missionManager.evaluateAll();
        this.saveCurrentState();
        this.hud.hide();
        this.stationUI.open(stationData, this.progress, this.flightController.getState(), this.missionManager);
      }
    );
  }

  undockFromStation() {
    this.stationUI.close();
    this.audio.playDock();
    this.stationManager.undock(
      this.spaceship,
      this.flightController,
      this.cameraManager,
      () => {
        this.hud.show();
        this.state = 'playing';
        this.uiManager.showNotification('UNDOCKED', 'Clear of station perimeter · Safe travels', 'info', 2.5);
      }
    );
  }

  // Station Actions
  buyUpgrade(id) {
    const def = UPGRADE_DEFS.find((u) => u.id === id);
    if (!def) return;
    const lvl = this.progress.upgrades[id] || 1;
    if (lvl >= def.maxLevel) return;
    const cost = getUpgradeCost(def, lvl);
    if (this.progress.credits < cost) return;

    this.progress.credits -= cost;
    this.progress.upgrades[id] = lvl + 1;
    const stats = computeShipStats(this.progress);
    this.flightController.updateStats(stats);
    this.saveCurrentState();
    this.uiManager.showNotification('UPGRADE INSTALLED', `${def.name} upgraded to Level ${lvl + 1}`, 'discovery', 2.8);
  }

  buyShip(shipId) {
    const ship = SHIP_MODELS.find((s) => s.id === shipId);
    if (!ship || this.progress.unlockedShips.includes(shipId)) return;
    if (this.progress.credits < ship.cost) return;

    this.progress.credits -= ship.cost;
    this.progress.unlockedShips.push(shipId);
    this.selectShip(shipId);
    this.uiManager.showNotification('VESSEL ACQUIRED', `${ship.name} is now active in hangar`, 'mission', 3.5);
  }

  selectShip(shipId) {
    if (!this.progress.unlockedShips.includes(shipId)) return;
    this.progress.currentShipId = shipId;
    this.spaceship.setModel(shipId);
    this.spaceship.applyColors(this.progress.shipColors);
    const stats = computeShipStats(this.progress);
    this.flightController.updateStats(stats);
    this.flightController.fuel = stats.maxFuel;
    this.flightController.hull = stats.maxHull;
    this.saveCurrentState();
  }

  changeShipColor(part, hex) {
    this.progress.shipColors[part] = hex;
    this.spaceship.applyColors(this.progress.shipColors);
    if (part === 'engine') this.engineEffects.setColor(hex);
    this.saveCurrentState();
  }

  repairHull() {
    const stats = computeShipStats(this.progress);
    const missing = Math.max(0, Math.ceil(stats.maxHull - this.flightController.hull));
    const cost = missing * 2;
    if (missing <= 0 || this.progress.credits < cost) return;
    this.progress.credits -= cost;
    this.flightController.hull = stats.maxHull;
    this.saveCurrentState();
  }

  refuelShip() {
    const stats = computeShipStats(this.progress);
    const missing = Math.max(0, Math.ceil(stats.maxFuel - this.flightController.fuel));
    const cost = Math.ceil(missing * 0.8);
    if (missing <= 0 || this.progress.credits < cost) return;
    this.progress.credits -= cost;
    this.flightController.fuel = stats.maxFuel;
    this.saveCurrentState();
  }

  sellResource(key, unitPrice) {
    const qty = this.progress.resources[key] || 0;
    if (qty <= 0) return;
    this.progress.credits += qty * unitPrice;
    this.progress.resources[key] = 0;
    this.saveCurrentState();
  }

  _handleDiscovery(bodyData) {
    if (!this.progress.discoveredIds.includes(bodyData.id)) {
      this.progress.discoveredIds.push(bodyData.id);
      this.progress.credits += 150;
      this.audio.playDiscovery();
      this.uiManager.showNotification(
        `NEW DISCOVERY: ${bodyData.name.toUpperCase()}`,
        `${bodyData.classification || bodyData.kind} · +150 CR Telemetry Bonus`,
        'discovery',
        4.6
      );
      this.missionManager.evaluateAll();
      this.saveCurrentState();
    }
  }

  _handleDamage(rawAmount) {
    const stats = computeShipStats(this.progress);
    const dmg = rawAmount * stats.damageReduction;
    this.flightController.hull = Math.max(0, this.flightController.hull - dmg);
    this.cameraManager.addShake(0.95);
    this.audio.playCollision();

    if (this.flightController.hull <= 0) {
      // Emergency warp rescue to Aegis Hub
      this.uiManager.flashTransition(() => {
        this.flightController.hull = stats.maxHull * 0.75;
        this.flightController.fuel = Math.max(this.flightController.fuel, stats.maxFuel * 0.5);
        this.flightController.velocity.set(0, 0, 0);
        this.spaceship.group.position.set(115, 22, 485);
        this.uiManager.showNotification('EMERGENCY RESCUE WARP', 'Hull critical! Towed safely to Aegis Orbital Hub.', 'danger', 5.0);
        this.saveCurrentState();
      });
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // Universe background always animates smoothly
    this.starfield.update(dt, this.spaceship.group.position);
    this.nebula.update(dt);
    this.planetManager.update(dt, this.elapsed);
    this.stationManager.update(dt, this.elapsed);
    this.spaceObjects.update(dt, this.elapsed);
    this.asteroidField.update(dt, this.spaceship.group.position);
    this.sceneManager.updateLightingForShip(this.spaceship.group.position);

    if (this.state === 'menu') {
      const idleState = { throttleVisual: 0.28, isBoosting: false, bankAngle: Math.sin(this.elapsed * 0.7) * 0.08, pitchVisual: 0 };
      this.spaceship.updateVisuals(dt, this.elapsed, idleState);
      this.engineEffects.update(dt, this.spaceship, { speed: 25, maxSpeed: 135, isAccelerating: true, isBoosting: false }, true);
      this.cameraManager.updateMenuCamera(dt, this.spaceship.group);
      this.audio.updateEngine(0, false, false);
    } else if (this.state === 'playing') {
      const flightState = this.flightController.update(dt);

      if (flightState.isBoosting && !this.wasBoosting) {
        this.audio.playBoostStart();
      }
      this.wasBoosting = flightState.isBoosting;

      this.spaceship.updateVisuals(dt, this.elapsed, flightState);
      this.engineEffects.update(dt, this.spaceship, flightState, this.settings.motionEffects);
      this.cameraManager.update(dt, this.spaceship, flightState);

      const speedRatio = flightState.speed / Math.max(1, flightState.maxSpeed);
      this.audio.updateEngine(speedRatio, flightState.isBoosting, true);

      // Interactions & Collisions
      const stats = computeShipStats(this.progress);
      const shipPos = this.spaceship.group.position;

      const { nearestPlanet } = this.planetManager.checkShipInteractions(
        shipPos,
        this.flightController.velocity,
        stats.scanRangeBonus,
        this.progress.discoveredIds,
        (body) => this._handleDiscovery(body),
        (dmg) => this._handleDamage(dmg)
      );

      const hazardLevel = this.asteroidField.checkCollisions(
        shipPos,
        this.flightController.velocity,
        (dmg) => this._handleDamage(dmg)
      );
      if (hazardLevel > 0.45) {
        this.audio.playWarning();
      }

      this.spaceObjects.checkInteractions(
        shipPos,
        stats.scanRangeBonus,
        this.progress.discoveredIds,
        this.progress.collectedObjects,
        (anomaly) => this._handleDiscovery(anomaly),
        (sat) => {
          this.progress.collectedObjects.push(sat.id);
          this.progress.resources.quantumData = (this.progress.resources.quantumData || 0) + 1;
          this.progress.credits += 180;
          this.audio.playDiscovery();
          this.uiManager.showNotification(`SATELLITE SCANNED: ${sat.name}`, '+180 CR & +1 Telemetry Core', 'discovery', 4.0);
          this.missionManager.evaluateAll();
          this.saveCurrentState();
        },
        (item) => {
          this.progress.collectedObjects.push(item.id);
          this.progress.resources[item.resource] = (this.progress.resources[item.resource] || 0) + item.amount;
          this.audio.playCollect();
          this.uiManager.showNotification(`COLLECTED: ${item.name}`, `+${item.amount} stored in cargo bay`, 'discovery', 3.5);
          this.missionManager.evaluateAll();
          this.saveCurrentState();
        }
      );

      const checkpointPos = this.missionManager.checkCheckpoints(shipPos, (step, total) => {
        this.audio.playCheckpoint();
        this.uiManager.showNotification('CHECKPOINT CLEARED', `Navigation Gate ${step} / ${total}`, 'info', 2.2);
      });

      this.currentDockCandidate = this.stationManager.getDockingCandidate(
        shipPos,
        stats.scanRangeBonus,
        this.progress.discoveredIds,
        (stData) => this._handleDiscovery(stData)
      );

      // Determine HUD target (active checkpoint overrides map target during slalom!)
      let navTarget = null;
      if (checkpointPos) {
        navTarget = { name: 'Mission Checkpoint', positionVec: checkpointPos };
      } else if (this.progress.selectedTargetId) {
        navTarget = findLocationById(this.progress.selectedTargetId);
      }

      const activeMission = this.missionManager.getActiveMission();
      const missionStatus = activeMission ? this.missionManager.getMissionStatus(activeMission) : null;

      this.hud.update({
        flightState,
        shipPos,
        camera: this.cameraManager.camera,
        cameraMode: this.cameraManager.mode,
        nearestPlanet,
        navTarget,
        credits: this.progress.credits,
        activeMission,
        missionStatus,
        dockCandidate: this.currentDockCandidate,
        hazardLevel,
        gearDeployed: this.spaceship.gearDeployed
      });

      this.progress.playTimeSeconds += dt;
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 8) {
        this.autoSaveTimer = 0;
        this.saveCurrentState();
      }
    } else {
      // Paused or Docked
      this.audio.updateEngine(0, false, false);
      this.spaceship.updateVisuals(dt, this.elapsed, { throttleVisual: 0.1, isBoosting: false, bankAngle: 0, pitchVisual: 0 });
    }

    this.renderer.render();
  }
}
