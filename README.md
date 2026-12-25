# SPACE EXPLORER — 3D Space Exploration & Flight Simulator

A playable browser-based 3D space exploration and spacecraft flight simulator built with **Three.js**, **GSAP**, **Vite**, **WebGL**, **Web Audio API**, and **LocalStorage**.

## Features

- **6DOF Spacecraft Flight Physics**: Inertia, damping, banking, assisted stabilization, boost energy, fuel management, and landing gear.
- **3 Distinct Starships & Customization**: *Aether Mk-IV Interceptor*, *Valkyrie Deep Explorer*, and *Titan Vanguard Cruiser* with customizable hull, accent, engine plasma, and lighting colors, plus 7 upgradeable ship systems.
- **4 Camera Modes**: 3rd-Person Chase, 1st-Person Cockpit (with illuminated 3D dashboard), Cinematic Orbit, and Free-Look Orbit.
- **Helios Sector Universe**:
  - **Helios Prime** animated plasma star with solar corona.
  - **7 Unique Procedural Worlds**: *Terra Nova* (oceans, continents, clouds, moon), *Aridia IV* (desert canyons), *Glacius IX* (cryogenic ice world + moon), *Ignis Prime* (glowing volcanic magma world), *Aurelia Major* (banded gas giant + 2 moons), *Kronos Halo* (concentric planetary rings), and *Nyx Abyss* (bioluminescent exoplanet).
  - **Space Environment**: Multi-tier starfields, spiral galaxies, layered nebulas, cosmic dust, instanced asteroid fields with proximity warnings & collisions, abandoned satellites, rare crystals, and anomalies.
- **Space Stations & Docking**: Smooth animated docking at *Aegis Orbital Hub*, *Hephaestus Forge*, and *Horizon Deep Relay* with full station terminals.
- **Interactive 3D Galaxy Map**: Rotate, zoom, inspect celestial telemetry, lock navigation targets, and engage hyperdrive warp.
- **Mission System**: Exploration, Navigation (checkpoint slalom & station runs), and Collection contracts.
- **Procedural Sound Design**: Dynamic Web Audio API engine thrusters, boost roar, ambient space music, discovery chimes, and UI/docking SFX.
- **Save & Settings**: LocalStorage save/load for campaign progress and graphics/audio/flight settings.

## Controls

| Key / Input | Action |
| :--- | :--- |
| `W` / `S` | Accelerate / Reverse |
| `A` / `D` | Turn Left / Right (Yaw) |
| `↑` / `↓` (or `I` / `K`) | Pitch Up / Down |
| `Q` / `E` | Roll Left / Right |
| `SPACE` | Plasma Boost |
| `SHIFT` | Precision Brake |
| `C` | Cycle Camera Mode |
| `F` | Dock at Space Station (when in range) |
| `G` | Toggle Landing Gear |
| `M` | Open / Close Galaxy Map |
| `TAB` | Open / Close Mission Control |
| `ESC` | Pause Menu / Close Modal |
| `Mouse Wheel` | Zoom Camera / Map |

## Local Development

```bash
npm install
npm run dev
```

## Production Build & GitHub Pages Deployment

```bash
npm run build
npm run preview
```

This repository includes `.github/workflows/deploy.yml` and `vite.config.js` configured with `base: './'` for automatic GitHub Pages deployment on push to `main`:

1. Open your GitHub repository **Settings → Pages**.
2. Set **Source** to **GitHub Actions**.
3. Push to `main` — the workflow builds `dist/` and deploys automatically.
