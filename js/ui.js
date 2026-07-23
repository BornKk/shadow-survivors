/* ══════════════════════════════════════════
   ui.js — HUD, Screens, Upgrade Cards
   ══════════════════════════════════════════ */

import { WEAPON_DEFS } from './config.js';
import { formatTime } from './utils.js';

// ─── Screen Management ───
export function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(`screen-${id}`);
  if (el) el.classList.add('active');
}

// ─── HUD: update all HUD elements ───
export function updateHUD(player, time, kills, wave) {
  const hpPct = player.hp / player.maxHp;

  // HP bar
  const hpBar     = document.getElementById('hp-bar');
  const hpAnim    = document.getElementById('hp-bar-anim');
  const hpText    = document.getElementById('hp-text');
  if (hpBar)  hpBar.style.width  = `${hpPct * 100}%`;
  if (hpAnim) {
    // Animate the ghost bar lagging behind
    const curW = parseFloat(hpAnim.style.width) || 100;
    const tgtW = hpPct * 100;
    hpAnim.style.width = `${curW + (tgtW - curW) * 0.05}%`;
  }
  if (hpText) hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;

  // XP bar
  const xpBar = document.getElementById('xp-bar');
  if (xpBar) xpBar.style.width = `${player.xpPercent() * 100}%`;

  // Level
  const lvlEl = document.getElementById('level-num');
  if (lvlEl) lvlEl.textContent = player.level;

  // Timer
  const timerEl = document.getElementById('hud-timer');
  if (timerEl) timerEl.textContent = formatTime(time);

  // Wave
  const waveEl = document.getElementById('hud-wave');
  if (waveEl) waveEl.textContent = `🌊 Wave ${wave}`;

  // Kills
  const killEl = document.getElementById('kill-count');
  if (killEl) killEl.textContent = kills;

  // Weapons
  updateWeaponBadges(player);
}

function updateWeaponBadges(player) {
  const container = document.getElementById('hud-weapons');
  if (!container) return;
  container.innerHTML = '';
  for (const [wid, lvl] of Object.entries(player.weapons)) {
    const def  = WEAPON_DEFS[wid];
    if (!def) continue;
    const badge         = document.createElement('div');
    badge.className     = 'weapon-badge';
    badge.title         = `${def.name} Lv.${lvl}`;
    badge.textContent   = def.icon;
    container.appendChild(badge);
  }
}

// ─── Level-Up Cards ───
export function showLevelUpCards(options, onSelect) {
  const container = document.getElementById('upgrade-cards');
  if (!container) return;
  container.innerHTML = '';

  options.forEach((opt, i) => {
    const card    = document.createElement('div');
    card.className = 'upgrade-card';
    card.style.animationDelay = `${i * 0.08}s`;

    let tagLabel = 'STAT';
    if (opt.tag === 'new-weapon') tagLabel = 'NEW WEAPON';
    if (opt.tag === 'upgrade')    tagLabel = `Lv.${opt.currentLvl} → ${opt.newLvl}`;
    if (opt.tag === 'fusion')     tagLabel = '⚗️ FUSION';

    card.innerHTML = `
      <div class="card-icon">${opt.icon}</div>
      <div class="card-tag ${opt.tag}">${tagLabel}</div>
      <div class="card-name">${opt.name}</div>
      <div class="card-desc">${opt.desc}</div>
    `;

    card.addEventListener('click', () => {
      // Flash selected card
      card.style.transform = 'scale(0.96)';
      setTimeout(() => onSelect(opt), 120);
    });
    card.addEventListener('mouseenter', () => {
      // Subtle hover glow matching tag color
    });

    container.appendChild(card);
  });
}

// ─── Final Stats Screen ───
export function showFinalStats(elementId, player, time, kills) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  const weaponNames = Object.entries(player.weapons)
    .map(([id, lvl]) => `${WEAPON_DEFS[id]?.icon || ''} Lv.${lvl}`)
    .join(', ');

  el.innerHTML = `
    <div class="stat-row">
      <span class="stat-label">⏱ Thời gian sống</span>
      <span class="stat-val">${minutes}m ${seconds}s</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">💀 Kẻ thù đã hạ</span>
      <span class="stat-val">${kills.toLocaleString()}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">⬆️ Cấp độ đạt được</span>
      <span class="stat-val">Lv. ${player.level}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">⚔️ Vũ khí</span>
      <span class="stat-val">${weaponNames}</span>
    </div>
  `;
}

// ─── Menu Particle FX ───
export function initMenuParticles() {
  const container = document.getElementById('menuParticles');
  if (!container) return;
  container.innerHTML = '';

  const colors = ['#A78BFA', '#818CF8', '#E879F9', '#6EE7B7', '#F472B6'];
  for (let i = 0; i < 35; i++) {
    const p      = document.createElement('div');
    p.className  = 'menu-particle';
    const size   = Math.random() * 5 + 2;
    const left   = Math.random() * 100;
    const delay  = Math.random() * 8;
    const dur    = Math.random() * 8 + 6;
    const color  = colors[Math.floor(Math.random() * colors.length)];
    p.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${left}%;
      bottom: ${Math.random() * 20}%;
      background: ${color};
      box-shadow: 0 0 ${size * 2}px ${color};
      animation-duration: ${dur}s;
      animation-delay: -${delay}s;
    `;
    container.appendChild(p);
  }
}
