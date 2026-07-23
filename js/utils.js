/* ══════════════════════════════════════════
   utils.js — Utility / Math Helpers
   ══════════════════════════════════════════ */

/** Distance between two points {x, y} */
export function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Squared distance (faster for comparisons) */
export function dist2(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** Angle in radians from a to b */
export function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Linear interpolation */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Clamp value between min and max */
export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Random float in [min, max) */
export function rnd(min, max) {
  return min + Math.random() * (max - min);
}

/** Random integer in [min, max] inclusive */
export function rndInt(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

/** Random item from array */
export function rndItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Pick item from array by 'weight' property (weighted random) */
export function weightedPick(items) {
  const total = items.reduce((s, i) => s + (i.weight || 1), 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= (item.weight || 1);
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/** Format seconds as MM:SS */
export function formatTime(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** Shuffle array in place (Fisher-Yates) */
export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Pick N unique random items from array */
export function sampleN(arr, n) {
  return shuffle([...arr]).slice(0, n);
}

/** Canvas helper: draw glowing circle */
export function glowCircle(ctx, x, y, r, color, glowColor, glowBlur = 20) {
  ctx.save();
  ctx.shadowColor = glowColor || color;
  ctx.shadowBlur  = glowBlur;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Canvas helper: draw gradient circle */
export function gradCircle(ctx, x, y, r, innerColor, outerColor) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
}
