// ── Element & Weapon icons ──────────────────────────────────────────────────
const ELEMENT_ICONS = {
  Aero: '🌿', Electro: '⚡', Fusion: '🔥',
  Glacio: '❄️', Havoc: '💀', Spectro: '✨'
};
const WEAPON_ICONS = {
  Broadblade: '⚔️', Sword: '🗡️', Rectifier: '📡',
  Pistols: '🔫', Gauntlets: '🥊'
};

let allCharacters = [];
let activeFilter = 'all';

// ── Fetch and render characters ─────────────────────────────────────────────
async function loadGallery() {
  const gallery = document.getElementById('gallery');

  try {
    const res = await fetch('/api/characters');
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    allCharacters = json.data;
    renderCards(allCharacters);
    setupFilters();
  } catch (err) {
    gallery.innerHTML = `
      <div style="grid-column: 1/-1; text-align:center; padding:60px; color:var(--text-muted);">
        <p style="font-size:1.2rem;">Failed to load characters</p>
        <p style="font-size:0.85rem;margin-top:8px;">${err.message}</p>
        <button class="btn btn-ghost" style="margin-top:16px;" onclick="loadGallery()">Retry</button>
      </div>
    `;
  }
}

function renderCards(characters) {
  const gallery = document.getElementById('gallery');
  gallery.innerHTML = '';

  characters.forEach((char, i) => {
    const card = document.createElement('a');
    card.href = `/character.html?id=${char.id}`;
    card.className = `char-card fade-in stagger-${Math.min(i + 1, 10)}`;
    card.setAttribute('data-element', char.element);
    card.setAttribute('data-rarity', char.rarity);
    card.id = `char-card-${char.id}`;

    const elementIcon = ELEMENT_ICONS[char.element] || '🔮';
    const weaponIcon = WEAPON_ICONS[char.weapon] || '⚔️';
    const stars = '★'.repeat(char.rarity);

    // Use the ID-based server proxy for portraits
    const portraitSrc = `/api/portrait/${char.id}`;
    const portraitHtml = `<img class="char-card__portrait img-loading"
             src="${portraitSrc}"
             alt="${char.name}"
             loading="lazy"
             onload="this.classList.remove('img-loading');this.classList.add('img-loaded');"
             onerror="this.outerHTML='<div class=\\'portrait-placeholder char-card__portrait\\' style=\\'height:260px;\\'><span style=\\'font-size:4rem;\\'>${elementIcon}</span></div>'">`;

    card.innerHTML = `
      ${portraitHtml}
      <div class="char-card__overlay">
        <span class="char-card__element-badge element-${char.element}">${char.element}</span>
        <h3 class="char-card__name">${char.name}</h3>
        <p class="char-card__weapon">${weaponIcon} ${char.weapon}</p>
        <div class="char-card__rarity">${stars.split('').map(s => `<span>${s}</span>`).join('')}</div>
      </div>
    `;

    // 3D tilt effect on mousemove
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;
      card.style.transform = `translateY(-8px) scale(1.02) perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });

    gallery.appendChild(card);
  });

  // Update count badge if present
  const countEl = document.querySelector('.count-badge');
  if (countEl) countEl.textContent = characters.length;
}

// ── Filter System ───────────────────────────────────────────────────────────
function setupFilters() {
  const filterBar = document.getElementById('filter-bar');
  if (!filterBar) return;

  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    const filter = btn.getAttribute('data-filter');
    activeFilter = filter;

    // Update active state
    filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Filter and re-render
    if (filter === 'all') {
      renderCards(allCharacters);
    } else {
      renderCards(allCharacters.filter(c => c.element === filter));
    }
  });
}

// ── Mobile hamburger toggle ─────────────────────────────────────────────────
function initMobileNav() {
  const toggle = document.getElementById('nav-toggle');
  const links = document.querySelector('.navbar__links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    toggle.classList.toggle('active');
    links.classList.toggle('open');
  });

  // Close on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      toggle.classList.remove('active');
      links.classList.remove('open');
    });
  });
}

// ── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadGallery();
  initMobileNav();
});
