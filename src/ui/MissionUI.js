import { MISSIONS_CATALOG } from '../missions/MissionManager.js';

/**
 * Interactive Mission Board modal (TAB) showing Exploration, Navigation, and Collection contracts.
 */
export class MissionUI {
  constructor(container, audio, missionManager, onSelectMission, onClose) {
    this.container = container;
    this.audio = audio;
    this.missionManager = missionManager;
    this.onSelectMission = onSelectMission;
    this.onClose = onClose;
    this.isOpen = false;
  }

  open() {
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
    const cards = MISSIONS_CATALOG.map((m) => {
      const st = this.missionManager.getMissionStatus(m);
      const pct = Math.min(100, (st.current / st.required) * 100);
      return `
        <div class="mission-card ${st.completed ? 'completed' : ''} ${st.isActive ? 'tracked' : ''}">
          <div class="mission-top">
            <span class="mission-type ${m.type.toLowerCase()}">${m.type}</span>
            <span class="mission-reward">+${m.rewardCredits} CR</span>
          </div>
          <h3>${m.title}</h3>
          <p>${m.description}</p>
          <div class="mission-progress-row">
            <span>${m.objectiveText}</span>
            <strong>${st.current} / ${st.required}</strong>
          </div>
          <div class="gauge-track"><div class="gauge-fill boost" style="width:${pct}%"></div></div>
          <div class="mission-footer">
            ${st.completed
              ? '<span class="status-pill done">✓ COMPLETED</span>'
              : st.isActive
                ? '<span class="status-pill active">● CURRENTLY TRACKING</span>'
                : `<button class="btn-small track-btn" data-id="${m.id}">TRACK MISSION</button>`
            }
          </div>
        </div>
      `;
    }).join('');

    this.container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel wide">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">SECTOR CONTRACTS</span>
              <h2>MISSION CONTROL</h2>
            </div>
            <button class="btn-icon" id="mission-close-btn">✕</button>
          </header>
          <div class="mission-grid">${cards}</div>
        </div>
      </div>
    `;

    this.container.querySelector('#mission-close-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.onClose();
    });

    this.container.querySelectorAll('.track-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.onSelectMission(btn.dataset.id);
        this.render();
      });
    });
  }
}
