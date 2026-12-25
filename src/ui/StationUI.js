import {
  COLOR_PRESETS,
  SHIP_MODELS,
  UPGRADE_DEFS,
  computeShipStats,
  getUpgradeCost
} from '../spaceship/ShipCustomization.js';
import { MISSIONS_CATALOG } from '../missions/MissionManager.js';
import { getAllNavigableLocations } from '../universe/UniverseData.js';

/**
 * Space Station Terminal UI: Upgrades, Hangar/Ship Customization,
 * Missions, Fuel & Resource Trading, and Exploration Codex.
 */
export class StationUI {
  constructor(container, audio, handlers) {
    this.container = container;
    this.audio = audio;
    this.handlers = handlers;

    this.isOpen = false;
    this.activeTab = 'upgrades';
    this.stationData = null;
    this.progress = null;
    this.flightState = null;
    this.missionManager = null;
  }

  open(stationData, progress, flightState, missionManager) {
    this.stationData = stationData;
    this.progress = progress;
    this.flightState = flightState;
    this.missionManager = missionManager;
    this.isOpen = true;
    this.render();
    this.container.classList.remove('hidden');
    this.container.classList.add('active');
  }

  close() {
    this.isOpen = false;
    this.container.classList.remove('active');
    this.container.classList.add('hidden');
  }

  render() {
    if (!this.isOpen || !this.stationData) return;
    const stats = computeShipStats(this.progress);

    this.container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel station-panel">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">DOCKED AT ORBITAL TERMINAL</span>
              <h2>${this.stationData.name.toUpperCase()}</h2>
            </div>
            <div class="header-actions">
              <div class="credit-pill">${this.progress.credits.toLocaleString()} CR</div>
              <button class="btn-accent" id="btn-undock">UNDOCK & LAUNCH</button>
            </div>
          </header>

          <nav class="station-tabs">
            <button class="tab-btn ${this.activeTab === 'upgrades' ? 'active' : ''}" data-tab="upgrades">SHIP UPGRADES</button>
            <button class="tab-btn ${this.activeTab === 'hangar' ? 'active' : ''}" data-tab="hangar">HANGAR & PAINT</button>
            <button class="tab-btn ${this.activeTab === 'services' ? 'active' : ''}" data-tab="services">FUEL & RESOURCES</button>
            <button class="tab-btn ${this.activeTab === 'missions' ? 'active' : ''}" data-tab="missions">MISSIONS</button>
            <button class="tab-btn ${this.activeTab === 'codex' ? 'active' : ''}" data-tab="codex">EXPLORATION CODEX</button>
          </nav>

          <div class="station-content" id="station-tab-body">
            ${this._renderTabBody(stats)}
          </div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderTabBody(stats) {
    if (this.activeTab === 'upgrades') {
      return `
        <div class="upgrades-grid">
          ${UPGRADE_DEFS.map((u) => {
            const lvl = this.progress.upgrades[u.id] || 1;
            const maxed = lvl >= u.maxLevel;
            const cost = getUpgradeCost(u, lvl);
            const canAfford = this.progress.credits >= cost;
            const pips = Array.from({ length: u.maxLevel }, (_, i) =>
              `<span class="pip ${i < lvl ? 'filled' : ''}"></span>`
            ).join('');

            return `
              <div class="upgrade-card">
                <div class="upgrade-head">
                  <h4>${u.name}</h4>
                  <span class="lvl-tag">LVL ${lvl}/${u.maxLevel}</span>
                </div>
                <p>${u.description}</p>
                <div class="upgrade-bonus">${u.perLevelText}</div>
                <div class="pips-row">${pips}</div>
                <button class="btn-small upgrade-buy-btn" data-id="${u.id}" ${maxed || !canAfford ? 'disabled' : ''}>
                  ${maxed ? 'MAXED OUT' : `UPGRADE · ${cost} CR`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'hangar') {
      const colorGroups = [
        { key: 'hull', label: 'Primary Hull' },
        { key: 'accent', label: 'Trim & Stripes' },
        { key: 'engine', label: 'Engine Plasma' },
        { key: 'light', label: 'Nav & Floodlights' }
      ];

      return `
        <div class="hangar-layout">
          <div class="ships-list">
            <h3>STARSHIPS</h3>
            ${SHIP_MODELS.map((ship) => {
              const owned = this.progress.unlockedShips.includes(ship.id);
              const active = this.progress.currentShipId === ship.id;
              const canAfford = this.progress.credits >= ship.cost;
              return `
                <div class="ship-card ${active ? 'selected' : ''}">
                  <div class="ship-card-head">
                    <div>
                      <h4>${ship.name}</h4>
                      <span class="ship-role">${ship.role}</span>
                    </div>
                    <span class="ship-price">${owned ? (active ? 'EQUIPPED' : 'OWNED') : `${ship.cost} CR`}</span>
                  </div>
                  <p>${ship.description}</p>
                  <div class="ship-actions">
                    ${active
                      ? '<span class="status-pill active">ACTIVE VESSEL</span>'
                      : owned
                        ? `<button class="btn-small ship-select-btn" data-id="${ship.id}">SELECT VESSEL</button>`
                        : `<button class="btn-small ship-buy-btn" data-id="${ship.id}" ${!canAfford ? 'disabled' : ''}>PURCHASE · ${ship.cost} CR</button>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="paint-shop">
            <h3>CUSTOM LIVERY & LIGHTING</h3>
            ${colorGroups.map((cg) => `
              <div class="color-group">
                <span>${cg.label}</span>
                <div class="swatch-row">
                  ${COLOR_PRESETS[cg.key].map((hex) => `
                    <button class="swatch ${this.progress.shipColors[cg.key] === hex ? 'active' : ''}"
                      data-part="${cg.key}" data-color="${hex}"
                      style="background:${hex}"></button>
                  `).join('')}
                </div>
              </div>
            `).join('')}

            <div class="ship-telemetry-summary">
              <h4>CURRENT PERFORMANCE</h4>
              <div><span>Max Cruise Speed</span><strong>${stats.maxSpeed} m/s</strong></div>
              <div><span>Boost Velocity</span><strong>${stats.boostSpeed} m/s</strong></div>
              <div><span>Max Fuel Capacity</span><strong>${stats.maxFuel} units</strong></div>
              <div><span>Hull Integrity</span><strong>${stats.maxHull} HP</strong></div>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeTab === 'services') {
      const hullMissing = Math.max(0, Math.ceil(stats.maxHull - this.flightState.hull));
      const fuelMissing = Math.max(0, Math.ceil(stats.maxFuel - this.flightState.fuel));
      const repairCost = hullMissing * 2;
      const fuelCost = Math.ceil(fuelMissing * 0.8);
      const res = this.progress.resources;

      const resourceDefs = [
        { key: 'titanium', name: 'Refined Titanium', unitPrice: 12 },
        { key: 'plasmaCore', name: 'Plasma Energy Cores', unitPrice: 95 },
        { key: 'darkCrystal', name: 'Quantum Dark Crystals', unitPrice: 240 },
        { key: 'quantumData', name: 'Telemetry Data Cores', unitPrice: 160 }
      ];

      return `
        <div class="services-layout">
          <div class="service-box">
            <h3>SHIP MAINTENANCE</h3>
            <div class="maint-row">
              <div>
                <strong>Hull Integrity: ${Math.round(this.flightState.hull)} / ${stats.maxHull}</strong>
                <span>Repair structural damage at 2 CR/HP</span>
              </div>
              <button class="btn-small" id="btn-repair-hull" ${hullMissing === 0 || this.progress.credits < repairCost ? 'disabled' : ''}>
                ${hullMissing === 0 ? 'FULL HULL' : `REPAIR · ${repairCost} CR`}
              </button>
            </div>

            <div class="maint-row">
              <div>
                <strong>Deuterium Fuel: ${Math.round(this.flightState.fuel)} / ${stats.maxFuel}</strong>
                <span>Top up fuel reserves</span>
              </div>
              <button class="btn-small" id="btn-refuel" ${fuelMissing === 0 || this.progress.credits < fuelCost ? 'disabled' : ''}>
                ${fuelMissing === 0 ? 'TANK FULL' : `REFUEL · ${fuelCost} CR`}
              </button>
            </div>
          </div>

          <div class="service-box">
            <h3>CARGO BAY & RESOURCE EXCHANGE</h3>
            ${resourceDefs.map((r) => {
              const qty = res[r.key] || 0;
              const total = qty * r.unitPrice;
              return `
                <div class="maint-row">
                  <div>
                    <strong>${r.name} (${qty})</strong>
                    <span>Market value: ${r.unitPrice} CR each</span>
                  </div>
                  <button class="btn-small sell-res-btn" data-key="${r.key}" data-price="${r.unitPrice}" ${qty <= 0 ? 'disabled' : ''}>
                    SELL ALL · +${total} CR
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (this.activeTab === 'missions') {
      return `
        <div class="mission-grid">
          ${MISSIONS_CATALOG.map((m) => {
            const st = this.missionManager.getMissionStatus(m);
            const pct = Math.min(100, (st.current / st.required) * 100);
            return `
              <div class="mission-card ${st.completed ? 'completed' : ''} ${st.isActive ? 'tracked' : ''}">
                <div class="mission-top">
                  <span class="mission-type ${m.type.toLowerCase()}">${m.type}</span>
                  <span class="mission-reward">+${m.rewardCredits} CR</span>
                </div>
                <h4>${m.title}</h4>
                <p>${m.description}</p>
                <div class="mission-progress-row"><span>${m.objectiveText}</span><strong>${st.current}/${st.required}</strong></div>
                <div class="gauge-track"><div class="gauge-fill boost" style="width:${pct}%"></div></div>
                <div class="mission-footer">
                  ${st.completed
                    ? '<span class="status-pill done">✓ COMPLETED</span>'
                    : st.isActive
                      ? '<span class="status-pill active">● ACTIVE</span>'
                      : `<button class="btn-small station-track-btn" data-id="${m.id}">TRACK CONTRACT</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Exploration Codex
    const locs = getAllNavigableLocations();
    const disc = this.progress.discoveredIds;
    return `
      <div class="codex-grid">
        ${locs.map((l) => {
          const found = disc.includes(l.id);
          return `
            <div class="codex-card ${found ? 'discovered' : 'uncharted'}">
              <div class="codex-head">
                <span class="badge-tag">${l.kind.toUpperCase()}</span>
                <span>${found ? '✓ CHARTED' : 'UNCHARTED'}</span>
              </div>
              <h4>${l.name}</h4>
              <p>${found ? l.description : 'Long-range telemetry incomplete. Fly within scanner range to map this celestial body.'}</p>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  _bindEvents() {
    this.container.querySelector('#btn-undock').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onUndock();
    });

    this.container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.activeTab = btn.dataset.tab;
        this.render();
      });
    });

    this.container.querySelectorAll('.upgrade-buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onBuyUpgrade(btn.dataset.id);
        this.render();
      });
    });

    this.container.querySelectorAll('.ship-buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onBuyShip(btn.dataset.id);
        this.render();
      });
    });

    this.container.querySelectorAll('.ship-select-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onSelectShip(btn.dataset.id);
        this.render();
      });
    });

    this.container.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onChangeColor(btn.dataset.part, btn.dataset.color);
        this.render();
      });
    });

    const repairBtn = this.container.querySelector('#btn-repair-hull');
    if (repairBtn) {
      repairBtn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onRepairHull();
        this.render();
      });
    }

    const refuelBtn = this.container.querySelector('#btn-refuel');
    if (refuelBtn) {
      refuelBtn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onRefuel();
        this.render();
      });
    }

    this.container.querySelectorAll('.sell-res-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onSellResource(btn.dataset.key, parseInt(btn.dataset.price, 10));
        this.render();
      });
    });

    this.container.querySelectorAll('.station-track-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.handlers.onSelectMission(btn.dataset.id);
        this.render();
      });
    });
  }
}
