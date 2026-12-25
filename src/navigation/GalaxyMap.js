import { getAllNavigableLocations, findLocationById } from '../universe/UniverseData.js';

/**
 * Interactive 3D-projected Galaxy Map with zoom, 3D orbit rotation,
 * celestial selection, telemetry inspection, target locking, and hyperdrive warp.
 */
export class GalaxyMap {
  constructor(container, audio, onSetTarget, onWarpTo, onClose) {
    this.container = container;
    this.audio = audio;
    this.onSetTarget = onSetTarget;
    this.onWarpTo = onWarpTo;
    this.onClose = onClose;

    this.isOpen = false;
    this.yaw = 0.55;
    this.pitch = 0.52;
    this.zoom = 0.19;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;

    this.selectedId = null;
    this.projectedNodes = [];
    this.progress = null;
    this.shipPos = { x: 0, y: 0, z: 0 };
    this.animFrame = null;

    this._renderShell();
    this._bindEvents();
  }

  _renderShell() {
    this.container.innerHTML = `
      <div class="modal-backdrop galaxy-backdrop">
        <div class="galaxy-shell">
          <header class="modal-header">
            <div class="header-title-group">
              <span class="badge-tag">SECTOR CARTOGRAPHY</span>
              <h2>HELIOS GALAXY MAP</h2>
            </div>
            <div class="header-actions">
              <span class="map-hint">Drag to Rotate · Scroll to Zoom · Click Body to Inspect</span>
              <button class="btn-icon" id="galaxy-close-btn" title="Close Map (M / ESC)">✕</button>
            </div>
          </header>

          <div class="galaxy-body">
            <div class="galaxy-canvas-wrap">
              <canvas id="galaxy-canvas"></canvas>
              <div class="galaxy-legend">
                <span><i class="dot star"></i> Star</span>
                <span><i class="dot planet"></i> Planet</span>
                <span><i class="dot station"></i> Space Station</span>
                <span><i class="dot anomaly"></i> Anomaly</span>
                <span><i class="dot ship"></i> Your Ship</span>
              </div>
            </div>

            <aside class="galaxy-inspector" id="galaxy-inspector">
              <div class="inspector-empty">Select a celestial object on the map to inspect telemetry and engage navigation.</div>
            </aside>
          </div>
        </div>
      </div>
    `;

    this.canvas = this.container.querySelector('#galaxy-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.inspector = this.container.querySelector('#galaxy-inspector');
  }

  _bindEvents() {
    this.container.querySelector('#galaxy-close-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.onClose();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isOpen || !this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;
      this.yaw += dx * 0.007;
      this.pitch = Math.max(0.12, Math.min(1.45, this.pitch + dy * 0.007));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      this.zoom = Math.max(0.08, Math.min(0.65, this.zoom * factor));
    }, { passive: false });

    this.canvas.addEventListener('click', (e) => {
      if (this.dragMoved) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      let best = null;
      let bestDist = 26;
      for (const node of this.projectedNodes) {
        const d = Math.hypot(node.sx - mx, node.sy - my);
        if (d < bestDist) {
          bestDist = d;
          best = node.loc;
        }
      }
      if (best) {
        this.audio.playClick();
        this.selectedId = best.id;
        this._renderInspector(best);
      }
    });
  }

  open(progress, shipPos) {
    this.isOpen = true;
    this.progress = progress;
    this.shipPos = shipPos;
    this.selectedId = progress.selectedTargetId || 'terra_nova';
    this.container.classList.remove('hidden');
    this.container.classList.add('active');

    this._resizeCanvas();
    const sel = findLocationById(this.selectedId);
    if (sel) this._renderInspector(sel);
    this._loop();
  }

  close() {
    this.isOpen = false;
    if (this.animFrame) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
    this.container.classList.remove('active');
    this.container.classList.add('hidden');
  }

  _resizeCanvas() {
    const wrap = this.canvas.parentElement;
    const w = wrap.clientWidth || 720;
    const h = wrap.clientHeight || 520;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;
  }

  _project(wx, wy, wz) {
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    // Rotate Y
    const x1 = wx * cosY - wz * sinY;
    const z1 = wx * sinY + wz * cosY;
    // Rotate X (tilt)
    const y2 = wy * cosP - z1 * sinP;
    const z2 = wy * sinP + z1 * cosP;

    const scale = this.zoom * (1600 / (1600 + z2 * 0.25));
    return {
      sx: this.viewW / 2 + x1 * scale,
      sy: this.viewH / 2 - y2 * scale,
      depth: z2,
      scale
    };
  }

  _loop() {
    if (!this.isOpen) return;
    this._draw();
    this.animFrame = requestAnimationFrame(() => this._loop());
  }

  _draw() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const t = performance.now() * 0.001;

    ctx.clearRect(0, 0, w, h);

    // Radial sector grid rings
    const rings = [400, 900, 1500, 2200];
    ctx.lineWidth = 1;
    for (const r of rings) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      const segs = 72;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = this._project(Math.cos(a) * r, 0, Math.sin(a) * r);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }

    // Crosshairs axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    const xA = this._project(-2400, 0, 0);
    const xB = this._project(2400, 0, 0);
    const zA = this._project(0, 0, -2400);
    const zB = this._project(0, 0, 2400);
    ctx.beginPath();
    ctx.moveTo(xA.sx, xA.sy); ctx.lineTo(xB.sx, xB.sy);
    ctx.moveTo(zA.sx, zA.sy); ctx.lineTo(zB.sx, zB.sy);
    ctx.stroke();

    const locations = getAllNavigableLocations();
    const discovered = this.progress ? this.progress.discoveredIds : [];
    const targetId = this.progress ? this.progress.selectedTargetId : null;

    this.projectedNodes = locations.map((loc) => {
      const proj = this._project(...loc.position);
      const planeProj = this._project(loc.position[0], 0, loc.position[2]);
      return { loc, ...proj, px: planeProj.sx, py: planeProj.sy };
    }).sort((a, b) => b.depth - a.depth);

    // Route line from ship to active navigation target
    const shipP = this._project(this.shipPos.x, this.shipPos.y, this.shipPos.z);
    const targetNode = this.projectedNodes.find((n) => n.loc.id === targetId);
    if (targetNode) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(shipP.sx, shipP.sy);
      ctx.lineTo(targetNode.sx, targetNode.sy);
      ctx.stroke();
      ctx.restore();
    }

    // Draw nodes
    for (const node of this.projectedNodes) {
      const { loc, sx, sy, px, py } = node;
      const isDiscovered = discovered.includes(loc.id);
      const isSelected = this.selectedId === loc.id;
      const isTarget = targetId === loc.id;

      // Vertical stem to ecliptic plane
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      let r = loc.kind === 'star' ? 13 : loc.kind === 'planet' ? 7.5 : loc.kind === 'station' ? 6 : 5.5;
      if (loc.id === 'aurelia') r = 10.5;

      const color = loc.kind === 'star' ? '#fbbf24'
        : loc.kind === 'station' ? '#34d399'
        : loc.kind === 'anomaly' ? '#e879f9'
        : (isDiscovered ? loc.color : '#64748b');

      // Glow halo
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 2.5);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Core shape
      ctx.fillStyle = color;
      ctx.beginPath();
      if (loc.kind === 'station') {
        ctx.rect(sx - r, sy - r, r * 2, r * 2);
      } else {
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
      }
      ctx.fill();

      // Selection or active target ring
      if (isSelected || isTarget) {
        ctx.strokeStyle = isTarget ? '#22d3ee' : '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 6 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Label
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillStyle = isDiscovered || isSelected ? '#e2e8f0' : '#94a3b8';
      ctx.fillText(isDiscovered ? loc.name : `${loc.name} (Uncharted)`, sx + r + 8, sy + 4);
    }

    // Draw player ship marker
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(shipP.sx, shipP.sy - 8);
    ctx.lineTo(shipP.sx + 6, shipP.sy + 6);
    ctx.lineTo(shipP.sx, shipP.sy + 3);
    ctx.lineTo(shipP.sx - 6, shipP.sy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  _renderInspector(loc) {
    const discovered = this.progress && this.progress.discoveredIds.includes(loc.id);
    const isCurrentTarget = this.progress && this.progress.selectedTargetId === loc.id;
    const dist = Math.round(Math.hypot(
      loc.position[0] - this.shipPos.x,
      loc.position[1] - this.shipPos.y,
      loc.position[2] - this.shipPos.z
    ));

    this.inspector.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-badge ${discovered ? 'discovered' : 'uncharted'}">
          ${discovered ? 'CHARTED TELEMETRY' : 'UNCHARTED SIGNAL'}
        </div>
        <h3>${loc.name}</h3>
        <div class="inspector-class">${loc.classification || loc.kind.toUpperCase()}</div>
        <p class="inspector-desc">${loc.description}</p>

        <div class="inspector-stats">
          <div><span>DISTANCE</span><strong>${dist.toLocaleString()} u</strong></div>
          <div><span>SECTOR COORDS</span><strong>${loc.position.join(', ')}</strong></div>
          ${loc.moons ? `<div><span>MOONS</span><strong>${loc.moons.length}</strong></div>` : ''}
        </div>

        <div class="inspector-actions">
          <button class="btn-primary" id="map-set-target">
            ${isCurrentTarget ? '✓ NAVIGATION LOCKED' : 'SET NAVIGATION TARGET'}
          </button>
          <button class="btn-accent" id="map-warp-btn">
            ENGAGE HYPERDRIVE WARP
          </button>
        </div>
      </div>
    `;

    this.inspector.querySelector('#map-set-target').addEventListener('click', () => {
      this.audio.playClick();
      this.onSetTarget(loc.id);
      this._renderInspector(loc);
    });

    this.inspector.querySelector('#map-warp-btn').addEventListener('click', () => {
      this.audio.playWarp();
      this.onWarpTo(loc);
    });
  }
}
