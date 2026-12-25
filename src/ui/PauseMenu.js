/**
 * Pause Menu (ESC) and Credits modal.
 */
export class PauseMenu {
  constructor(pauseContainer, creditsContainer, audio, handlers) {
    this.pauseContainer = pauseContainer;
    this.creditsContainer = creditsContainer;
    this.audio = audio;
    this.handlers = handlers;
    this.isPaused = false;
    this.isCreditsOpen = false;
    this._renderPause();
    this._renderCredits();
  }

  _renderPause() {
    this.pauseContainer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel narrow">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">SIMULATION PAUSED</span>
              <h2>FLIGHT DECK</h2>
            </div>
          </header>
          <div class="pause-actions">
            <button class="menu-btn primary" id="pause-resume"><span class="btn-title">RESUME FLIGHT</span></button>
            <button class="menu-btn" id="pause-map"><span class="btn-title">GALAXY MAP</span></button>
            <button class="menu-btn" id="pause-missions"><span class="btn-title">MISSIONS</span></button>
            <button class="menu-btn" id="pause-settings"><span class="btn-title">SETTINGS & CONTROLS</span></button>
            <button class="menu-btn" id="pause-exit"><span class="btn-title">SAVE & EXIT TO MAIN MENU</span></button>
          </div>
        </div>
      </div>
    `;

    this.pauseContainer.querySelector('#pause-resume').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onResume();
    });
    this.pauseContainer.querySelector('#pause-map').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onOpenMap();
    });
    this.pauseContainer.querySelector('#pause-missions').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onOpenMissions();
    });
    this.pauseContainer.querySelector('#pause-settings').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onOpenSettings();
    });
    this.pauseContainer.querySelector('#pause-exit').addEventListener('click', () => {
      this.audio.playClick();
      this.handlers.onExitToMenu();
    });
  }

  _renderCredits() {
    this.creditsContainer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel narrow">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">PROJECT ARCHITECTURE</span>
              <h2>SPACE EXPLORER</h2>
            </div>
            <button class="btn-icon" id="credits-close">✕</button>
          </header>
          <div class="credits-body">
            <p><strong>SPACE EXPLORER</strong> is a modular 3D Space Exploration & Flight Simulator engineered for high-FPS browser play.</p>
            <ul>
              <li><strong>3D Rendering:</strong> Three.js WebGL + ACES Filmic Tone Mapping + Unreal Bloom</li>
              <li><strong>Planetary Shaders:</strong> Custom GLSL Fresnel atmospheres, animated Helios solar plasma, & procedural PBR maps</li>
              <li><strong>Motion & UI:</strong> GSAP cinematic transitions + glassmorphic spacecraft telemetry HUD</li>
              <li><strong>Sound Design:</strong> Procedural Web Audio API dynamic engine & cosmic ambient synthesis</li>
              <li><strong>Persistence:</strong> LocalStorage save/load & automatic settings retention</li>
            </ul>
          </div>
        </div>
      </div>
    `;

    this.creditsContainer.querySelector('#credits-close').addEventListener('click', () => {
      this.audio.playClick();
      this.closeCredits();
    });
  }

  openPause() {
    this.isPaused = true;
    this.pauseContainer.classList.remove('hidden');
    this.pauseContainer.classList.add('active');
  }

  closePause() {
    this.isPaused = false;
    this.pauseContainer.classList.remove('active');
    this.pauseContainer.classList.add('hidden');
  }

  openCredits() {
    this.isCreditsOpen = true;
    this.creditsContainer.classList.remove('hidden');
    this.creditsContainer.classList.add('active');
  }

  closeCredits() {
    this.isCreditsOpen = false;
    this.creditsContainer.classList.remove('active');
    this.creditsContainer.classList.add('hidden');
  }
}
