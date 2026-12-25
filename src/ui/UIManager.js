import gsap from 'gsap';

/**
 * Handles cinematic discovery banners, mission completion toasts, and screen veil transitions.
 */
export class UIManager {
  constructor() {
    this.notifLayer = document.getElementById('notification-layer');
    this.veil = document.getElementById('transition-veil');
  }

  showNotification(title, subtitle = '', variant = 'info', duration = 4.2) {
    const el = document.createElement('div');
    el.className = `toast-banner ${variant}`;
    el.innerHTML = `
      <div class="toast-accent"></div>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        ${subtitle ? `<div class="toast-sub">${subtitle}</div>` : ''}
      </div>
    `;
    this.notifLayer.appendChild(el);

    gsap.fromTo(el, { y: -24, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out' });
    gsap.to(el, {
      y: -16,
      opacity: 0,
      duration: 0.35,
      delay: duration,
      ease: 'power2.in',
      onComplete: () => el.remove()
    });
  }

  flashTransition(midCallback) {
    if (!this.veil) {
      if (midCallback) midCallback();
      return;
    }
    gsap.timeline()
      .to(this.veil, { opacity: 1, duration: 0.28, ease: 'power2.in' })
      .add(() => {
        if (midCallback) midCallback();
      })
      .to(this.veil, { opacity: 0, duration: 0.45, ease: 'power2.out' });
  }
}
