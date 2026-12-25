/**
 * Full Settings Menu covering Graphics Quality, Resolution Scale, Shadows, Bloom,
 * Motion Effects, Audio Volumes, Flight & Camera Sensitivity, Fullscreen, and Controls.
 */
export class SettingsUI {
  constructor(container, audio, settings, onChange, onClose) {
    this.container = container;
    this.audio = audio;
    this.settings = { ...settings };
    this.onChange = onChange;
    this.onClose = onClose;
    this.isOpen = false;
  }

  open(currentSettings) {
    this.settings = { ...currentSettings };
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
    const s = this.settings;
    this.container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel wide">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">SIMULATION CONFIGURATION</span>
              <h2>SETTINGS & CONTROLS</h2>
            </div>
            <button class="btn-icon" id="settings-close-btn">✕</button>
          </header>

          <div class="settings-layout">
            <div class="settings-col">
              <h3>GRAPHICS & VISUALS</h3>

              <label class="setting-row">
                <span>Graphics Preset</span>
                <select id="set-quality">
                  <option value="low" ${s.graphicsQuality === 'low' ? 'selected' : ''}>Low</option>
                  <option value="medium" ${s.graphicsQuality === 'medium' ? 'selected' : ''}>Medium</option>
                  <option value="high" ${s.graphicsQuality === 'high' ? 'selected' : ''}>High</option>
                  <option value="ultra" ${s.graphicsQuality === 'ultra' ? 'selected' : ''}>Ultra</option>
                </select>
              </label>

              <label class="setting-row">
                <span>Resolution Scale (<b id="val-res">${Math.round(s.resolutionScale * 100)}%</b>)</span>
                <input type="range" id="set-res" min="0.6" max="1.25" step="0.05" value="${s.resolutionScale}" />
              </label>

              <label class="setting-row">
                <span>Shadow Quality</span>
                <select id="set-shadows">
                  <option value="off" ${s.shadowQuality === 'off' ? 'selected' : ''}>Off</option>
                  <option value="low" ${s.shadowQuality === 'low' ? 'selected' : ''}>Low</option>
                  <option value="medium" ${s.shadowQuality === 'medium' ? 'selected' : ''}>Medium</option>
                  <option value="high" ${s.shadowQuality === 'high' ? 'selected' : ''}>High</option>
                </select>
              </label>

              <label class="setting-row toggle">
                <span>Post-Processing Bloom</span>
                <input type="checkbox" id="set-bloom" ${s.bloomEnabled ? 'checked' : ''} />
              </label>

              <label class="setting-row toggle">
                <span>Speed FOV & Motion Effects</span>
                <input type="checkbox" id="set-motion" ${s.motionEffects ? 'checked' : ''} />
              </label>

              <div class="setting-row">
                <span>Display Mode</span>
                <button class="btn-small" id="btn-fullscreen">${document.fullscreenElement ? 'EXIT FULLSCREEN' : 'ENTER FULLSCREEN'}</button>
              </div>

              <h3 class="mt-2">AUDIO</h3>
              <label class="setting-row">
                <span>Sound Effects (<b id="val-sfx">${Math.round(s.soundVolume * 100)}%</b>)</span>
                <input type="range" id="set-sfx" min="0" max="1" step="0.05" value="${s.soundVolume}" />
              </label>
              <label class="setting-row">
                <span>Ambient Music (<b id="val-music">${Math.round(s.musicVolume * 100)}%</b>)</span>
                <input type="range" id="set-music" min="0" max="1" step="0.05" value="${s.musicVolume}" />
              </label>
            </div>

            <div class="settings-col">
              <h3>FLIGHT & CAMERA</h3>

              <label class="setting-row toggle">
                <span>Assisted Flight Stabilization</span>
                <input type="checkbox" id="set-assist" ${s.assistedFlight ? 'checked' : ''} />
              </label>

              <label class="setting-row toggle">
                <span>Mouse Flight Steering</span>
                <input type="checkbox" id="set-mouse-flight" ${s.mouseFlight ? 'checked' : ''} />
              </label>

              <label class="setting-row toggle">
                <span>Invert Mouse Pitch</span>
                <input type="checkbox" id="set-invert" ${s.invertMouse ? 'checked' : ''} />
              </label>

              <label class="setting-row">
                <span>Mouse Sensitivity (<b id="val-msens">${s.mouseSensitivity.toFixed(1)}x</b>)</span>
                <input type="range" id="set-msens" min="0.4" max="2.5" step="0.1" value="${s.mouseSensitivity}" />
              </label>

              <label class="setting-row">
                <span>Camera Orbit Sensitivity (<b id="val-csens">${s.cameraSensitivity.toFixed(1)}x</b>)</span>
                <input type="range" id="set-csens" min="0.4" max="2.5" step="0.1" value="${s.cameraSensitivity}" />
              </label>

              <h3 class="mt-2">FLIGHT CONTROLS</h3>
              <div class="controls-grid">
                <div><kbd>W / S</kbd><span>Accelerate / Reverse</span></div>
                <div><kbd>A / D</kbd><span>Turn Left / Right</span></div>
                <div><kbd>↑ / ↓</kbd><span>Pitch Up / Down</span></div>
                <div><kbd>Q / E</kbd><span>Roll Left / Right</span></div>
                <div><kbd>SPACE</kbd><span>Plasma Boost</span></div>
                <div><kbd>SHIFT</kbd><span>Precision Brake</span></div>
                <div><kbd>C</kbd><span>Cycle Camera Mode</span></div>
                <div><kbd>F</kbd><span>Dock at Station</span></div>
                <div><kbd>G</kbd><span>Landing Gear</span></div>
                <div><kbd>M</kbd><span>Galaxy Map</span></div>
                <div><kbd>TAB</kbd><span>Mission Control</span></div>
                <div><kbd>ESC</kbd><span>Pause Menu</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const commit = () => {
      this.onChange({ ...this.settings });
    };

    const q = (id) => this.container.querySelector(id);
    q('#settings-close-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.onClose();
    });

    q('#set-quality').addEventListener('change', (e) => {
      this.settings.graphicsQuality = e.target.value;
      commit();
    });
    q('#set-res').addEventListener('input', (e) => {
      this.settings.resolutionScale = parseFloat(e.target.value);
      q('#val-res').textContent = `${Math.round(this.settings.resolutionScale * 100)}%`;
      commit();
    });
    q('#set-shadows').addEventListener('change', (e) => {
      this.settings.shadowQuality = e.target.value;
      commit();
    });
    q('#set-bloom').addEventListener('change', (e) => {
      this.settings.bloomEnabled = e.target.checked;
      commit();
    });
    q('#set-motion').addEventListener('change', (e) => {
      this.settings.motionEffects = e.target.checked;
      commit();
    });
    q('#set-sfx').addEventListener('input', (e) => {
      this.settings.soundVolume = parseFloat(e.target.value);
      q('#val-sfx').textContent = `${Math.round(this.settings.soundVolume * 100)}%`;
      commit();
    });
    q('#set-music').addEventListener('input', (e) => {
      this.settings.musicVolume = parseFloat(e.target.value);
      q('#val-music').textContent = `${Math.round(this.settings.musicVolume * 100)}%`;
      commit();
    });
    q('#set-assist').addEventListener('change', (e) => {
      this.settings.assistedFlight = e.target.checked;
      commit();
    });
    q('#set-mouse-flight').addEventListener('change', (e) => {
      this.settings.mouseFlight = e.target.checked;
      commit();
    });
    q('#set-invert').addEventListener('change', (e) => {
      this.settings.invertMouse = e.target.checked;
      commit();
    });
    q('#set-msens').addEventListener('input', (e) => {
      this.settings.mouseSensitivity = parseFloat(e.target.value);
      q('#val-msens').textContent = `${this.settings.mouseSensitivity.toFixed(1)}x`;
      commit();
    });
    q('#set-csens').addEventListener('input', (e) => {
      this.settings.cameraSensitivity = parseFloat(e.target.value);
      q('#val-csens').textContent = `${this.settings.cameraSensitivity.toFixed(1)}x`;
      commit();
    });
    q('#btn-fullscreen').addEventListener('click', () => {
      this.audio.playClick();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
      setTimeout(() => {
        const btn = q('#btn-fullscreen');
        if (btn) btn.textContent = document.fullscreenElement ? 'EXIT FULLSCREEN' : 'ENTER FULLSCREEN';
      }, 150);
    });
  }
}
