/**
 * Animated Main Menu overlaid over the live 3D space scene.
 */
export class MainMenu {
  constructor(container, audio, handlers) {
    this.container = container;
    this.audio = audio;
    this.handlers = handlers;
    this._render();
  }

  _render() {
    this.container.innerHTML = `
      <div class="main-menu-overlay">
        <div class="menu-scanlines"></div>
        <div class="menu-content">
          <div class="menu-brand">
            <div class="menu-eyebrow">HELIOS SECTOR · DEEP SPACE FLIGHT SIMULATOR</div>
            <h1 class="menu-logo">SPACE <span>EXPLORER</span></h1>
            <p class="menu-tagline">Chart uncharted worlds, pilot custom starcraft, and uncover orbital anomalies across the Helios frontier.</p>
          </div>

          <nav class="menu-nav">
            <button class="menu-btn primary" id="btn-continue">
              <span class="btn-title">CONTINUE EXPEDITION</span>
              <span class="btn-sub" id="continue-summary">Resume saved flight telemetry</span>
            </button>
            <button class="menu-btn" id="btn-new-game">
              <span class="btn-title">NEW GAME</span>
              <span class="btn-sub">Launch fresh exploration campaign</span>
            </button>
            <button class="menu-btn" id="btn-menu-settings">
              <span class="btn-title">SETTINGS & CONTROLS</span>
              <span class="btn-sub">Graphics, audio, flight assist & keybinds</span>
            </button>
            <button class="menu-btn" id="btn-menu-credits">
              <span class="btn-title">CREDITS</span>
              <span class="btn-sub">Architecture & simulation systems</span>
            </button>
          </nav>

          <footer class="menu-footer">
            <span>W/S Thrust · A/D Yaw · Q/E Roll · Arrows Pitch · SPACE Boost · C Camera · M Map</span>
          </footer>
        </div>
      </div>
    `;

    this.continueBtn = this.container.querySelector('#btn-continue');
    this.continueSummary = this.container.querySelector('#continue-summary');

    this.continueBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.handlers.onContinue();
    });

    this.container.querySelector('#btn-new-game').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.handlers.onNewGame();
    });

    this.container.querySelector('#btn-menu-settings').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.handlers.onSettings();
    });

    this.container.querySelector('#btn-menu-credits').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.handlers.onCredits();
    });
  }

  show(hasSave, savedProgress) {
    this.container.classList.remove('hidden');
    this.container.classList.add('active');

    if (hasSave && savedProgress) {
      this.continueBtn.disabled = false;
      this.continueBtn.classList.remove('disabled');
      this.continueSummary.textContent = `${savedProgress.credits} CR · ${savedProgress.discoveredIds?.length || 0} Locations Charted`;
    } else {
      this.continueBtn.disabled = true;
      this.continueBtn.classList.add('disabled');
      this.continueSummary.textContent = 'No saved expedition found';
    }
  }

  hide() {
    this.container.classList.remove('active');
    this.container.classList.add('hidden');
  }
}
