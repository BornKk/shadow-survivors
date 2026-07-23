/* ══════════════════════════════════════════
   main.js — Entry Point & Event Handlers
   ══════════════════════════════════════════ */

import { Game } from './game.js';
import { showScreen, initMenuParticles } from './ui.js';

// ─── Init ───
const canvas = document.getElementById('gameCanvas');
const game   = new Game(canvas);

let lastTime   = 0;
let rafHandle  = null;

// ─── Game Loop ───
function loop(ts) {
  const dt = Math.min((ts - lastTime) / 1000, 0.06);
  lastTime = ts;

  game.update(dt);
  game.render();

  rafHandle = requestAnimationFrame(loop);
}

function startLoop() {
  if (rafHandle) cancelAnimationFrame(rafHandle);
  lastTime  = performance.now();
  rafHandle = requestAnimationFrame(loop);
}

// ─── Start Render Loop Immediately (for menu background) ───
startLoop();

// ─── Menu Particles ───
initMenuParticles();

// ─── Button Handlers ───

// PLAY button
document.getElementById('btn-play').addEventListener('click', () => {
  game.startGame();
  showScreen('game');
});

// HOW TO PLAY
document.getElementById('btn-howto').addEventListener('click', () => {
  showScreen('howto');
});
document.getElementById('btn-back-howto').addEventListener('click', () => {
  showScreen('menu');
});

// GAME OVER — Restart
document.getElementById('btn-restart').addEventListener('click', () => {
  game.startGame();
  showScreen('game');
});

// GAME OVER — Menu
document.getElementById('btn-menu-go').addEventListener('click', () => {
  game.state = 'menu';
  showScreen('menu');
});

// WIN — Restart
document.getElementById('btn-restart-win').addEventListener('click', () => {
  game.startGame();
  showScreen('game');
});

// WIN — Menu
document.getElementById('btn-menu-win').addEventListener('click', () => {
  game.state = 'menu';
  showScreen('menu');
});

// Pause
document.getElementById('btn-resume').addEventListener('click', () => {
  togglePause();
});
document.getElementById('btn-quit').addEventListener('click', () => {
  document.getElementById('pause-overlay').classList.add('hidden');
  game.state = 'menu';
  showScreen('menu');
});

function togglePause() {
  if (game.state === 'playing') {
    game.state = 'paused';
    document.getElementById('pause-overlay').classList.remove('hidden');
  } else if (game.state === 'paused') {
    game.state = 'playing';
    document.getElementById('pause-overlay').classList.add('hidden');
    lastTime   = performance.now(); // reset time to avoid big dt jump
  }
}

// ─── Keyboard Input ───
const KEY_MAP = {
  ArrowLeft:  'left',  KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp:    'up',    KeyW: 'up',
  ArrowDown:  'down',  KeyS: 'down',
};

document.addEventListener('keydown', e => {
  const action = KEY_MAP[e.code];
  if (action) {
    game.input[action] = true;
    e.preventDefault();
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'playing' || game.state === 'paused') togglePause();
  }
});

document.addEventListener('keyup', e => {
  const action = KEY_MAP[e.code];
  if (action) game.input[action] = false;
});

// ─── Window Resize ───
window.addEventListener('resize', () => {
  game.resize();
});

// ─── Prevent Right-Click / Context Menu on Canvas ───
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ─── Mobile Touch Controls (Virtual D-Pad) ───
(function setupTouchControls() {
  let touchId    = null;
  let touchSX    = 0;
  let touchSY    = 0;
  const DEADZONE = 15;

  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.changedTouches[0];
    touchId = t.identifier;
    touchSX = t.clientX;
    touchSY = t.clientY;
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== touchId) continue;
      const dx = t.clientX - touchSX;
      const dy = t.clientY - touchSY;
      const d  = Math.sqrt(dx * dx + dy * dy);

      game.input.left  = dx < -DEADZONE;
      game.input.right = dx >  DEADZONE;
      game.input.up    = dy < -DEADZONE;
      game.input.down  = dy >  DEADZONE;

      if (d < DEADZONE) {
        game.input.left = game.input.right = game.input.up = game.input.down = false;
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === touchId) {
        touchId = null;
        game.input.left = game.input.right = game.input.up = game.input.down = false;
      }
    }
  }, { passive: false });
})();
