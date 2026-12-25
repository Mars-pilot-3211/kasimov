import './styles/main.css';
import { Game } from './core/Game.js';

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('game-container');
  const fallback = document.getElementById('webgl-fallback');

  if (!isWebGLAvailable()) {
    if (fallback) fallback.classList.remove('hidden');
    return;
  }

  window.__SPACE_EXPLORER__ = new Game(container);
});
