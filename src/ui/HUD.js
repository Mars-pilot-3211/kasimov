import * as THREE from 'three';
import { CAMERA_LABELS } from '../core/CameraManager.js';

/**
 * Real-time Sci-Fi Flight HUD: telemetry, speed/boost/hull/fuel gauges,
 * 3D projected target waypoint reticle, mission tracker, docking & hazard prompts.
 */
export class HUD {
  constructor(container, handlers) {
    this.container = container;
    this.handlers = handlers;
    this._projVec = new THREE.Vector3();
    this._render();
    this._cacheElements();
    this._bindEvents();
  }

  _render() {
    this.container.innerHTML = `
      <div class="hud-root">
        <!-- 3D Projected Navigation Target Reticle -->
        <div id="hud-target-reticle" class="hud-reticle hidden">
          <div class="reticle-diamond"></div>
          <div class="reticle-label">
            <span id="reticle-name">TARGET</span>
            <strong id="reticle-dist">0 u</strong>
          </div>
        </div>

        <!-- Center Crosshair -->
        <div class="hud-crosshair">
          <span class="ch-arc left"></span>
          <span class="ch-dot"></span>
          <span class="ch-arc right"></span>
        </div>

        <!-- Top Telemetry Bar -->
        <header class="hud-top">
          <div class="hud-panel hud-sector">
            <span class="hud-label">NEAREST BODY</span>
            <strong id="hud-location">Terra Nova</strong>
            <span class="hud-sub" id="hud-coords">X 0 · Y 18 · Z 540</span>
          </div>

          <div class="hud-panel hud-compass-box">
            <span class="hud-label">NAV TARGET</span>
            <strong id="hud-nav-name">Aridia IV</strong>
            <span class="hud-sub" id="hud-nav-dist">1,240 u</span>
          </div>

          <div class="hud-panel hud-credits">
            <span class="hud-label">CREDITS</span>
            <strong id="hud-credits">600 CR</strong>
            <span class="hud-sub" id="hud-camera-label">3RD PERSON CHASE</span>
          </div>
        </header>

        <!-- Active Mission Tracker (Top-Right) -->
        <aside class="hud-mission-box" id="hud-mission-box">
          <div class="hud-mission-head">
            <span>ACTIVE MISSION</span>
            <kbd>TAB</kbd>
          </div>
          <strong id="hud-mission-title">First Horizons</strong>
          <p id="hud-mission-obj">Discover inner planets (1 / 3)</p>
          <div class="hud-mini-bar"><div id="hud-mission-fill"></div></div>
        </aside>

        <!-- Hazard / Autopilot / Docking Prompts -->
        <div class="hud-center-alerts">
          <div id="hud-hazard-alert" class="hud-alert danger hidden">⚠ ASTEROID PROXIMITY WARNING</div>
          <div id="hud-autopilot-banner" class="hud-alert info hidden">
            <span>⚡ HYPERDRIVE AUTOPILOT ENGAGED</span>
            <button id="hud-cancel-autopilot">CANCEL</button>
          </div>
          <button id="hud-dock-prompt" class="hud-dock-btn hidden">
            <span>[F]</span> DOCK AT <strong id="hud-dock-name">STATION</strong>
          </button>
        </div>

        <!-- Bottom Left: Hull & Fuel -->
        <div class="hud-bottom-left hud-panel">
          <div class="gauge-row">
            <div class="gauge-head"><span>HULL INTEGRITY</span><strong id="hud-hull-val">100%</strong></div>
            <div class="gauge-track"><div class="gauge-fill hull" id="hud-hull-bar"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>DEUTERIUM FUEL</span><strong id="hud-fuel-val">100%</strong></div>
            <div class="gauge-track"><div class="gauge-fill fuel" id="hud-fuel-bar"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>BOOST CAPACITOR</span><strong id="hud-boost-val">100%</strong></div>
            <div class="gauge-track"><div class="gauge-fill boost" id="hud-boost-bar"></div></div>
          </div>
        </div>

        <!-- Bottom Center: Quick Controls Bar -->
        <div class="hud-quickbar">
          <button id="hud-btn-map" title="Galaxy Map (M)"><kbd>M</kbd> MAP</button>
          <button id="hud-btn-missions" title="Missions (TAB)"><kbd>TAB</kbd> MISSIONS</button>
          <button id="hud-btn-cam" title="Switch Camera (C)"><kbd>C</kbd> CAM</button>
          <button id="hud-btn-gear" title="Landing Gear (G)"><kbd>G</kbd> GEAR</button>
          <button id="hud-btn-pause" title="Pause Menu (ESC)"><kbd>ESC</kbd> MENU</button>
        </div>

        <!-- Bottom Right: Speedometer -->
        <div class="hud-bottom-right hud-panel">
          <span class="hud-label">VELOCITY</span>
          <div class="speed-readout">
            <strong id="hud-speed">0</strong>
            <span>m/s</span>
          </div>
          <div class="gauge-track"><div class="gauge-fill speed" id="hud-speed-bar"></div></div>
          <div class="hud-speed-meta">
            <span>MAX <b id="hud-max-speed">135</b></span>
            <span id="hud-boost-badge" class="boost-badge">CRUISE</span>
          </div>
        </div>
      </div>
    `;
  }

  _cacheElements() {
    const q = (id) => this.container.querySelector(id);
    this.elLocation = q('#hud-location');
    this.elCoords = q('#hud-coords');
    this.elNavName = q('#hud-nav-name');
    this.elNavDist = q('#hud-nav-dist');
    this.elCredits = q('#hud-credits');
    this.elCamLabel = q('#hud-camera-label');

    this.elMissionBox = q('#hud-mission-box');
    this.elMissionTitle = q('#hud-mission-title');
    this.elMissionObj = q('#hud-mission-obj');
    this.elMissionFill = q('#hud-mission-fill');

    this.elHazard = q('#hud-hazard-alert');
    this.elAutopilot = q('#hud-autopilot-banner');
    this.elDockPrompt = q('#hud-dock-prompt');
    this.elDockName = q('#hud-dock-name');

    this.elHullVal = q('#hud-hull-val');
    this.elHullBar = q('#hud-hull-bar');
    this.elFuelVal = q('#hud-fuel-val');
    this.elFuelBar = q('#hud-fuel-bar');
    this.elBoostVal = q('#hud-boost-val');
    this.elBoostBar = q('#hud-boost-bar');

    this.elSpeed = q('#hud-speed');
    this.elSpeedBar = q('#hud-speed-bar');
    this.elMaxSpeed = q('#hud-max-speed');
    this.elBoostBadge = q('#hud-boost-badge');

    this.elReticle = q('#hud-target-reticle');
    this.elReticleName = q('#reticle-name');
    this.elReticleDist = q('#reticle-dist');
  }

  _bindEvents() {
    this.container.querySelector('#hud-btn-map').addEventListener('click', () => this.handlers.onOpenMap());
    this.container.querySelector('#hud-btn-missions').addEventListener('click', () => this.handlers.onOpenMissions());
    this.container.querySelector('#hud-btn-cam').addEventListener('click', () => this.handlers.onCycleCamera());
    this.container.querySelector('#hud-btn-gear').addEventListener('click', () => this.handlers.onToggleGear());
    this.container.querySelector('#hud-btn-pause').addEventListener('click', () => this.handlers.onOpenPause());
    this.container.querySelector('#hud-dock-prompt').addEventListener('click', () => this.handlers.onDock());
    this.container.querySelector('#hud-cancel-autopilot').addEventListener('click', () => this.handlers.onCancelAutopilot());
  }

  show() {
    this.container.classList.remove('hidden');
    this.container.classList.add('active');
  }

  hide() {
    this.container.classList.remove('active');
    this.container.classList.add('hidden');
  }

  update(data) {
    const {
      flightState,
      shipPos,
      camera,
      cameraMode,
      nearestPlanet,
      navTarget,
      credits,
      activeMission,
      missionStatus,
      dockCandidate,
      hazardLevel,
      gearDeployed
    } = data;

    // Top telemetry
    this.elLocation.textContent = nearestPlanet ? nearestPlanet.name : 'Deep Space';
    this.elCoords.textContent = `X ${Math.round(shipPos.x)} · Y ${Math.round(shipPos.y)} · Z ${Math.round(shipPos.z)}`;
    this.elCredits.textContent = `${credits.toLocaleString()} CR`;
    this.elCamLabel.textContent = `${CAMERA_LABELS[cameraMode] || 'CHASE'}${gearDeployed ? ' · GEAR DOWN' : ''}`;

    // Speed & bars
    const speed = Math.round(flightState.speed);
    this.elSpeed.textContent = speed;
    this.elMaxSpeed.textContent = flightState.maxSpeed;
    const speedPct = Math.min(100, (flightState.speed / Math.max(1, flightState.boostSpeed)) * 100);
    this.elSpeedBar.style.width = `${speedPct}%`;

    this.elBoostBadge.textContent = flightState.isAutopilot ? 'WARP'
      : flightState.isBoosting ? 'BOOST'
      : flightState.isBraking ? 'BRAKE'
      : 'CRUISE';
    this.elBoostBadge.className = `boost-badge ${flightState.isBoosting ? 'active' : ''}`;

    const hullPct = Math.max(0, Math.min(100, (flightState.hull / flightState.maxHull) * 100));
    const fuelPct = Math.max(0, Math.min(100, (flightState.fuel / flightState.maxFuel) * 100));
    const boostPct = Math.max(0, Math.min(100, flightState.boostEnergy));

    this.elHullVal.textContent = `${Math.round(hullPct)}%`;
    this.elHullBar.style.width = `${hullPct}%`;
    this.elHullBar.classList.toggle('low', hullPct < 30);

    this.elFuelVal.textContent = `${Math.round(fuelPct)}%`;
    this.elFuelBar.style.width = `${fuelPct}%`;
    this.elFuelBar.classList.toggle('low', fuelPct < 20);

    this.elBoostVal.textContent = `${Math.round(boostPct)}%`;
    this.elBoostBar.style.width = `${boostPct}%`;

    // Active Mission
    if (activeMission && missionStatus) {
      this.elMissionBox.classList.remove('hidden');
      this.elMissionTitle.textContent = activeMission.title;
      this.elMissionObj.textContent = `${activeMission.objectiveText} (${missionStatus.current} / ${missionStatus.required})`;
      const pct = Math.min(100, (missionStatus.current / missionStatus.required) * 100);
      this.elMissionFill.style.width = `${pct}%`;
    } else {
      this.elMissionTitle.textContent = 'All Sector Missions Complete';
      this.elMissionObj.textContent = 'Free Exploration Mode';
      this.elMissionFill.style.width = '100%';
    }

    // Alerts
    this.elHazard.classList.toggle('hidden', hazardLevel < 0.2);
    this.elAutopilot.classList.toggle('hidden', !flightState.isAutopilot);

    if (dockCandidate) {
      this.elDockPrompt.classList.remove('hidden');
      this.elDockName.textContent = dockCandidate.station.data.name.toUpperCase();
    } else {
      this.elDockPrompt.classList.add('hidden');
    }

    // Navigation target + 3D projected reticle
    if (navTarget && camera) {
      const targetPos = navTarget.positionVec || new THREE.Vector3(...navTarget.position);
      const dist = Math.round(shipPos.distanceTo(targetPos));
      this.elNavName.textContent = navTarget.name;
      this.elNavDist.textContent = `${dist.toLocaleString()} u`;

      this._projVec.copy(targetPos).project(camera);
      const isBehind = this._projVec.z > 1;
      const w = window.innerWidth;
      const h = window.innerHeight;

      let sx = (this._projVec.x * 0.5 + 0.5) * w;
      let sy = (-this._projVec.y * 0.5 + 0.5) * h;

      if (isBehind) {
        sx = w - sx;
        sy = h - sy;
        // Push to screen border when target is behind camera
        const cx = w / 2;
        const cy = h / 2;
        const ang = Math.atan2(sy - cy, sx - cx);
        sx = cx + Math.cos(ang) * (w * 0.44);
        sy = cy + Math.sin(ang) * (h * 0.42);
      }

      const pad = 42;
      sx = Math.max(pad, Math.min(w - pad, sx));
      sy = Math.max(pad, Math.min(h - pad, sy));

      this.elReticle.classList.remove('hidden');
      this.elReticle.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
      this.elReticleName.textContent = navTarget.name;
      this.elReticleDist.textContent = `${dist.toLocaleString()} u`;
    } else {
      this.elNavName.textContent = 'None';
      this.elNavDist.textContent = '—';
      this.elReticle.classList.add('hidden');
    }
  }
}
