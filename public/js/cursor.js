// ═══════════════════════════════════════════════════════════════════════════
// Custom Cursor Animation System
// ═══════════════════════════════════════════════════════════════════════════

(function() {
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');

  if (!dot || !ring) return;

  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;
  let particleTimer = 0;

  // Element colors for cursor particles
  const ELEMENT_COLORS = {
    Aero: '#56d9a0',
    Electro: '#b48ee0',
    Fusion: '#f97316',
    Glacio: '#38bdf8',
    Havoc: '#e64980',
    Spectro: '#facc15'
  };

  // Track mouse position
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';

    // Spawn particle trail occasionally
    particleTimer++;
    if (particleTimer % 3 === 0) {
      spawnParticle(mouseX, mouseY);
    }
  });

  // Smooth ring follow
  function animateRing() {
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    ring.style.left = ringX + 'px';
    ring.style.top = ringY + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Hover state for interactive elements
  const hoverTargets = 'a, button, .char-card, .poll-option, .filter-btn, .btn';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) {
      ring.classList.add('hover');
      dot.style.transform = 'translate(-50%, -50%) scale(1.5)';

      // Check if hovering a character card for element-colored cursor
      const card = e.target.closest('.char-card');
      if (card) {
        const element = card.getAttribute('data-element');
        if (element && ELEMENT_COLORS[element]) {
          dot.style.background = ELEMENT_COLORS[element];
          ring.style.borderColor = ELEMENT_COLORS[element];
          ring.style.background = ELEMENT_COLORS[element].replace(')', ', 0.08)').replace('rgb', 'rgba');
        }
      }
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) {
      ring.classList.remove('hover');
      dot.style.transform = 'translate(-50%, -50%) scale(1)';
      dot.style.background = '#fff';
      ring.style.borderColor = 'rgba(255, 255, 255, 0.5)';
      ring.style.background = 'transparent';
    }
  });

  // Click animation
  document.addEventListener('mousedown', () => {
    ring.classList.add('click');
    dot.style.transform = 'translate(-50%, -50%) scale(0.7)';
  });

  document.addEventListener('mouseup', () => {
    ring.classList.remove('click');
    dot.style.transform = 'translate(-50%, -50%) scale(1)';
  });

  // Particle trail
  function spawnParticle(x, y) {
    const particle = document.createElement('div');
    particle.className = 'cursor-particle';
    particle.style.left = (x + (Math.random() - 0.5) * 10) + 'px';
    particle.style.top = (y + (Math.random() - 0.5) * 10) + 'px';

    // Random color from element palette
    const colors = Object.values(ELEMENT_COLORS);
    particle.style.background = colors[Math.floor(Math.random() * colors.length)];

    document.body.appendChild(particle);

    // Remove after animation
    setTimeout(() => particle.remove(), 600);
  }

  // Hide cursor when leaving window
  document.addEventListener('mouseleave', () => {
    dot.style.opacity = '0';
    ring.style.opacity = '0';
  });

  document.addEventListener('mouseenter', () => {
    dot.style.opacity = '1';
    ring.style.opacity = '1';
  });
})();
