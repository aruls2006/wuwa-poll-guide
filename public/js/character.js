// ── Element color mapping ───────────────────────────────────────────────────
const ELEMENT_ICONS = {
  Aero: '🌿', Electro: '⚡', Fusion: '🔥',
  Glacio: '❄️', Havoc: '💀', Spectro: '✨'
};

const ELEMENT_BAR_BG = {
  Aero: 'rgba(86, 217, 160, 0.12)',
  Electro: 'rgba(180, 142, 224, 0.12)',
  Fusion: 'rgba(249, 115, 22, 0.12)',
  Glacio: 'rgba(56, 189, 248, 0.12)',
  Havoc: 'rgba(230, 73, 128, 0.12)',
  Spectro: 'rgba(250, 204, 21, 0.12)'
};

// ── State ───────────────────────────────────────────────────────────────────
let currentCharacter = null;
let selectedOptions = {};
let votedPolls = new Set();

// ── Utility ─────────────────────────────────────────────────────────────────
function getCharId() {
  return new URLSearchParams(window.location.search).get('id');
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `${type === 'success' ? '✅' : '❌'} ${message}`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Load Character Detail ───────────────────────────────────────────────────
async function loadCharacter() {
  const id = getCharId();
  if (!id) { window.location.href = '/'; return; }

  try {
    const res = await fetch(`/api/characters/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    currentCharacter = json.data;
    renderCharacter(currentCharacter);
    document.title = `${currentCharacter.name} — AG-Guides`;
    await loadPolls(currentCharacter.name);
  } catch (err) {
    document.getElementById('guide-content').innerHTML = `
      <div style="text-align:center;padding:60px;color:var(--text-muted);">
        <p style="font-size:1.2rem;">Character not found</p>
        <a href="/" class="btn btn-ghost" style="margin-top:16px;">← Back to Gallery</a>
      </div>
    `;
  }
}

function renderCharacter(char) {
  const elementIcon = ELEMENT_ICONS[char.element] || '🔮';
  const detail = document.getElementById('character-detail');

  const portraitHtml = char.portrait_url
    ? `<img src="/api/portrait/${char.id}" alt="${char.name}" style="height:420px;object-fit:cover;object-position:top center;width:100%;"
           onerror="this.outerHTML='<div class=\\'portrait-placeholder\\' style=\\'height:420px;\\'><span style=\\'font-size:6rem;\\'>${elementIcon}</span></div>'">`
    : `<div class="portrait-placeholder" style="height:420px;">
         <span style="font-size:6rem;">${elementIcon}</span>
       </div>`;

  detail.innerHTML = `
    <aside class="char-detail__sidebar fade-in">
      <div class="char-detail__portrait-wrap">
        ${portraitHtml}
        <div class="char-detail__meta">
          <h1 class="char-detail__name">${char.name}</h1>
          <div class="char-detail__tags">
            <span class="char-detail__tag element-${char.element}">${elementIcon} ${char.element}</span>
            <span class="char-detail__tag" style="background:rgba(255,255,255,0.06);border:1px solid var(--border-glass);color:var(--text-secondary);">
              ${char.weapon}
            </span>
            <span class="char-detail__tag" style="background:rgba(250,204,21,0.1);border:1px solid rgba(250,204,21,0.2);color:#facc15;">
              ${'★'.repeat(char.rarity)}
            </span>
          </div>
          <p class="char-detail__desc">${char.description}</p>
        </div>
      </div>
    </aside>

    <div id="guide-content">
      <div class="guide-section fade-in stagger-1">
        <div class="guide-section__header">
          <div class="guide-section__icon guide-icon-echo">🎵</div>
          <h2 class="guide-section__title">Best Echoes</h2>
        </div>
        <div class="guide-section__content">${char.best_echoes}</div>
      </div>

      <div class="guide-section fade-in stagger-2">
        <div class="guide-section__header">
          <div class="guide-section__icon guide-icon-skill">⚡</div>
          <h2 class="guide-section__title">Skill Priority</h2>
        </div>
        <div class="guide-section__content">${char.skill_priority}</div>
      </div>

      <div class="guide-section fade-in stagger-3">
        <div class="guide-section__header">
          <div class="guide-section__icon guide-icon-build">🛡️</div>
          <h2 class="guide-section__title">Recommended Build</h2>
        </div>
        <div class="guide-section__content">${char.recommended_build}</div>
      </div>
    </div>
  `;
}

// ── Load & Render Polls ─────────────────────────────────────────────────────
async function loadPolls(characterName) {
  try {
    const res = await fetch(`/api/polls/${encodeURIComponent(characterName)}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    if (json.data.length === 0) return;

    const section = document.getElementById('polls-section');
    section.style.display = 'block';

    const container = document.getElementById('polls-container');
    container.innerHTML = '';
    json.data.forEach((poll, i) => container.appendChild(createPollCard(poll, i)));
  } catch (err) {
    console.error('Failed to load polls:', err);
  }
}

function createPollCard(poll, index) {
  const card = document.createElement('div');
  card.className = `poll-card fade-in stagger-${index + 1}`;
  card.id = `poll-${poll.id}`;

  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

  card.innerHTML = `
    <h3 class="poll-card__question">${poll.question_text}</h3>
    <div class="poll-card__options">
      ${poll.options.map(opt => {
        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
        const barColor = currentCharacter ? ELEMENT_BAR_BG[currentCharacter.element] : 'rgba(99,102,241,0.12)';
        return `
          <div class="poll-option" id="option-${opt.id}" data-option-id="${opt.id}" data-poll-id="${poll.id}"
               onclick="selectOption(${poll.id}, ${opt.id})">
            <div class="poll-option__bar" style="width:0%;background:${barColor};"></div>
            <div class="poll-option__content">
              <div class="poll-option__radio">
                <div class="poll-option__radio-dot"></div>
                ${opt.option_text}
              </div>
              <div style="display:flex;align-items:center;gap:12px;">
                <span class="poll-option__votes">${opt.votes} votes</span>
                <span class="poll-option__percentage">${pct}%</span>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="poll-card__footer">
      <span class="poll-card__total">${totalVotes} total votes</span>
      <button class="btn btn-primary" id="vote-btn-${poll.id}" disabled onclick="castVote(${poll.id})">Vote</button>
    </div>
  `;

  return card;
}

// ── Poll Interaction ────────────────────────────────────────────────────────
function selectOption(pollId, optionId) {
  if (votedPolls.has(pollId)) return;
  selectedOptions[pollId] = optionId;

  const pollCard = document.getElementById(`poll-${pollId}`);
  pollCard.querySelectorAll('.poll-option').forEach(el => el.classList.remove('selected'));
  document.getElementById(`option-${optionId}`).classList.add('selected');
  document.getElementById(`vote-btn-${pollId}`).disabled = false;
}

async function castVote(pollId) {
  const optionId = selectedOptions[pollId];
  if (!optionId) return;

  const btn = document.getElementById(`vote-btn-${pollId}`);
  btn.disabled = true;
  btn.textContent = 'Voting...';

  try {
    const res = await fetch('/api/polls/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId })
    });

    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    votedPolls.add(pollId);
    updatePollResults(pollId, json.data);

    const card = document.getElementById(`poll-${pollId}`);
    card.classList.add('vote-success');
    setTimeout(() => card.classList.remove('vote-success'), 500);

    showToast('Vote recorded!');
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Vote';
    showToast(err.message, 'error');
  }
}

function updatePollResults(pollId, pollData) {
  const totalVotes = pollData.options.reduce((sum, opt) => sum + opt.votes, 0);
  const card = document.getElementById(`poll-${pollId}`);

  pollData.options.forEach(opt => {
    const el = document.getElementById(`option-${opt.id}`);
    if (!el) return;

    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
    const bar = el.querySelector('.poll-option__bar');
    const votesSpan = el.querySelector('.poll-option__votes');
    const pctSpan = el.querySelector('.poll-option__percentage');

    requestAnimationFrame(() => { bar.style.width = `${pct}%`; });

    votesSpan.textContent = `${opt.votes} votes`;
    pctSpan.textContent = `${pct}%`;
    el.classList.add('voted');
    el.style.cursor = 'default';
    el.onclick = null;
  });

  card.querySelector('.poll-card__total').textContent = `${totalVotes} total votes`;

  const btn = document.getElementById(`vote-btn-${pollId}`);
  btn.textContent = '✓ Voted';
  btn.disabled = true;
  btn.style.background = '#22c55e';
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

  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      toggle.classList.remove('active');
      links.classList.remove('open');
    });
  });
}

// ── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadCharacter();
  initMobileNav();
});
