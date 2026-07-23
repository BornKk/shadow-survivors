/* ══════════════════════════════════════════
   weapons.js — Weapon Firing Logic
   ══════════════════════════════════════════ */

import { WEAPON_DEFS } from './config.js';
import { Projectile, Effect } from './entities.js';
import { angleTo, dist, rnd } from './utils.js';

// ─── Merge base stats with level bonuses ───
export function getWeaponStats(id, lvl) {
  const def   = WEAPON_DEFS[id];
  const bonus = def.levels[Math.min(lvl - 1, def.levels.length - 1)] || {};
  return { ...def, ...bonus, level: lvl };
}

// ─── Main fire dispatcher ───
// Returns { projectiles[], effects[], hits[] }
export function fireWeapon(id, player, enemies) {
  const lvl   = player.weapons[id] || 1;
  const stats = getWeaponStats(id, lvl);
  const dmg   = Math.round(stats.dmg * player.dmgMult);

  switch (stats.type) {
    case 'projectile':
    case 'multi-projectile':
      return fireProjectile(stats, dmg, player, enemies);
    case 'aoe':
      return fireLightning(stats, dmg, player, enemies);
    case 'whip':
      return fireWhip(stats, dmg, player, enemies);
    case 'nova':
      return fireNova(stats, dmg, player, enemies);
    case 'axe':
      return fireAxe(stats, dmg, player, enemies);
    case 'dagger':
      return fireDagger(stats, dmg, player, enemies);
    case 'fusion_storm':
      return fireFusionStorm(stats, dmg, player, enemies);
    case 'fusion_phantom':
      return fireFusionPhantom(stats, dmg, player, enemies);
    case 'fusion_death_nova':
      return fireFusionDeathNova(stats, dmg, player, enemies);
    default:
      return { projectiles: [], effects: [], hits: [] };
  }
}

// ─── Magic Orb / Crystal Shard ───
function fireProjectile(stats, dmg, player, enemies) {
  const projectiles = [];
  const count       = stats.count || 1;
  const isMulti     = count > 1;

  if (isMulti) {
    // Shard: evenly spread around 360 degrees, but aim spread toward closest enemies
    for (let i = 0; i < count; i++) {
      const baseAng = (i / count) * Math.PI * 2;
      const vx = Math.cos(baseAng) * stats.spd;
      const vy = Math.sin(baseAng) * stats.spd;
      projectiles.push(new Projectile(player.x, player.y, vx, vy, {
        damage: dmg,
        color:  stats.color,
        radius: stats.radius || 5,
        pierce: stats.pierce || 1,
        range:  stats.range  || 480,
      }));
    }
  } else {
    // Orb: find nearest enemy
    const target = nearestEnemy(player, enemies);
    const ang    = target ? angleTo(player, target) : Math.random() * Math.PI * 2;
    const vx     = Math.cos(ang) * stats.spd;
    const vy     = Math.sin(ang) * stats.spd;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.18;
      const a      = ang + spread;
      projectiles.push(new Projectile(player.x, player.y,
        Math.cos(a) * stats.spd, Math.sin(a) * stats.spd, {
          damage: dmg,
          color:  stats.color,
          radius: stats.radius || 7,
          pierce: stats.pierce || 1,
          range:  stats.range  || 420,
        }));
    }
  }

  return { projectiles, effects: [], hits: [] };
}

// ─── Thunder Strike ───
function fireLightning(stats, dmg, player, enemies) {
  const effects = [];
  const hits    = [];

  // Hit nearest N enemies (N based on level)
  const targets = closestEnemies(player, enemies, 1 + Math.floor((stats.level - 1) / 2));

  for (const target of targets) {
    // AoE: damage all enemies in radius of target
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = dist(target, e);
      if (d <= stats.aoe) {
        const falloff = 1 - (d / stats.aoe) * 0.5;
        hits.push({ enemy: e, damage: Math.round(dmg * falloff) });
      }
    }
    effects.push(new Effect('lightning', {
      sx: player.x, sy: player.y,
      tx: target.x, ty: target.y,
      aoe: stats.aoe, color: stats.color,
    }, 0.22));
  }

  return { projectiles: [], effects, hits };
}

// ─── Shadow Whip ───
function fireWhip(stats, dmg, player, enemies) {
  const effects = [];
  const hits    = [];

  // Sweep direction: toward nearest enemy, or alternating
  const target  = nearestEnemy(player, enemies);
  const ang     = target ? angleTo(player, target) : Math.random() * Math.PI * 2;
  const sweep   = Math.PI * 1.4;
  const range   = stats.range || 130;

  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist(player, e);
    if (d > range + e.radius) continue;

    let ea     = angleTo(player, e);
    let diff   = ea - ang;
    // Normalize to [-π, π]
    while (diff >  Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (Math.abs(diff) <= sweep / 2) {
      hits.push({ enemy: e, damage: dmg });
    }
  }

  effects.push(new Effect('whip', {
    px: player.x, py: player.y,
    angle: ang, range, color: stats.color,
  }, 0.28));

  return { projectiles: [], effects, hits };
}

// ─── Void Nova ───
function fireNova(stats, dmg, player, enemies) {
  const effects = [];
  const hits    = [];
  const aoe     = stats.aoe || 165;

  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist(player, e);
    if (d <= aoe + e.radius) {
      const falloff = 1 - (d / aoe) * 0.4;
      hits.push({ enemy: e, damage: Math.round(dmg * falloff) });
    }
  }

  effects.push(new Effect('nova', {
    px: player.x, py: player.y,
    aoe, color: stats.color,
  }, 0.38));

  return { projectiles: [], effects, hits };
}

// ─── Death Axe ───
// Throws axes in a sweeping arc around the player, hitting all enemies in range
function fireAxe(stats, dmg, player, enemies) {
  const hits    = [];
  const effects = [];
  const range   = stats.range || 200;
  const aoe     = stats.aoe   || 60;

  // Aim at nearest enemy; axe flies out and arcs
  const target  = nearestEnemy(player, enemies);
  const ang     = target ? angleTo(player, target) : Math.random() * Math.PI * 2;

  // Hit all enemies within a cone in front + axe arc range
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist(player, e);
    if (d > range + e.radius) continue;

    let ea   = angleTo(player, e);
    let diff = ea - ang;
    while (diff >  Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const halfSweep = (aoe / range) + 0.5; // wider sweep at closer range
    if (Math.abs(diff) <= halfSweep || d < aoe) {
      hits.push({ enemy: e, damage: dmg });
    }
  }

  // Visual: axe arc effect (use whip visually but with orange color)
  effects.push(new Effect('whip', {
    px: player.x, py: player.y,
    angle: ang, range, color: stats.color,
  }, 0.22));

  return { projectiles: [], effects, hits };
}

// ─── Phantom Blade (Dagger fan) ───
// Fires multiple daggers in a fan pattern toward the nearest enemy
function fireDagger(stats, dmg, player, enemies) {
  const projectiles = [];
  const count       = stats.count || 3;

  const target  = nearestEnemy(player, enemies);
  const baseAng = target ? angleTo(player, target) : Math.random() * Math.PI * 2;

  const spreadTotal = (count - 1) * 0.10; // tight fan
  for (let i = 0; i < count; i++) {
    const spread = -spreadTotal / 2 + (i / Math.max(1, count - 1)) * spreadTotal;
    const a      = baseAng + spread;
    projectiles.push(new Projectile(
      player.x, player.y,
      Math.cos(a) * stats.spd,
      Math.sin(a) * stats.spd,
      {
        damage: dmg,
        color:  stats.color,
        radius: stats.radius || 4,
        pierce: stats.pierce || 1,
        range:  stats.range  || 320,
      },
    ));
  }

  return { projectiles, effects: [], hits: [] };
}

// ─── FUSION: Storm Blade (Lightning + Whip) ───
// Massive whip sweep that also shoots lightning at all hit enemies
function fireFusionStorm(stats, dmg, player, enemies) {
  const hits    = [];
  const effects = [];
  const range   = stats.range || 220;
  const aoe     = stats.aoe   || 200;

  // Full 360 sweep
  for (const e of enemies) {
    if (!e.alive) continue;
    if (dist(player, e) <= range + e.radius) {
      hits.push({ enemy: e, damage: dmg });
    }
  }

  // Full ring whip effect
  effects.push(new Effect('nova', {
    px: player.x, py: player.y,
    aoe: range, color: stats.color,
  }, 0.45));

  // Lightning bolts to each enemy hit nearby
  const closest = closestEnemies(player, enemies, 4);
  for (const t of closest) {
    effects.push(new Effect('lightning', {
      sx: player.x, sy: player.y,
      tx: t.x, ty: t.y,
      aoe: 50, color: '#FBBF24',
    }, 0.28));
  }

  return { projectiles: [], effects, hits };
}

// ─── FUSION: Phantom Storm (Dagger + Orb) ───
// Rapidly fires a spiral of glowing projectiles in all directions
function fireFusionPhantom(stats, dmg, player, enemies) {
  const projectiles = [];
  const count       = stats.count || 12;
  const spd         = stats.spd   || 520;
  const offset      = (Date.now() / 1000) * 2; // rotating spiral

  for (let i = 0; i < count; i++) {
    const a  = (i / count) * Math.PI * 2 + offset;
    projectiles.push(new Projectile(
      player.x, player.y,
      Math.cos(a) * spd,
      Math.sin(a) * spd,
      {
        damage: dmg,
        color:  stats.color,
        radius: stats.radius || 5,
        pierce: stats.pierce || 3,
        range:  stats.range  || 500,
      },
    ));
  }

  return { projectiles, effects: [], hits: [] };
}

// ─── FUSION: Death Nova (Nova + Axe) ───
// Massive nova explosion + axe arcs in 8 directions
function fireFusionDeathNova(stats, dmg, player, enemies) {
  const hits    = [];
  const effects = [];
  const aoe     = stats.aoe   || 350;

  // Nova hit
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist(player, e);
    if (d <= aoe + e.radius) {
      const falloff = 1 - (d / aoe) * 0.3;
      hits.push({ enemy: e, damage: Math.round(dmg * falloff) });
    }
  }

  // Nova ring effect
  effects.push(new Effect('nova', {
    px: player.x, py: player.y,
    aoe, color: stats.color,
  }, 0.55));

  // 8 whip arcs in all directions
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    effects.push(new Effect('whip', {
      px: player.x, py: player.y,
      angle: ang, range: stats.range || 280, color: '#C084FC',
    }, 0.35));
  }

  return { projectiles: [], effects, hits };
}

// ─── Helpers ───
function nearestEnemy(player, enemies) {
  let best = null, bestD = Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist(player, e);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

function closestEnemies(player, enemies, n) {
  return enemies
    .filter(e => e.alive)
    .map(e => ({ e, d: dist(player, e) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map(x => x.e);
}
