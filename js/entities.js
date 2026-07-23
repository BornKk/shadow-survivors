/* ══════════════════════════════════════════
   entities.js — Player, Enemy, Projectile,
   XPGem, MagnetItem, Chest, Particle,
   DamageNumber, Effect
   ══════════════════════════════════════════ */

import { CONFIG } from './config.js';
import { clamp, lerp, angleTo, dist, rnd, rndInt } from './utils.js';

// ═══════════════════════════════════════════
//  PLAYER
// ═══════════════════════════════════════════
export class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.radius  = CONFIG.PLAYER.RADIUS;
    this.hp      = CONFIG.PLAYER.MAX_HP;
    this.maxHp   = CONFIG.PLAYER.MAX_HP;
    this.speed   = CONFIG.PLAYER.SPEED;
    this.pickupR = CONFIG.PLAYER.PICKUP_RADIUS;
    this.alive   = true;

    // Progress
    this.level        = 1;
    this.xp           = 0;
    this.xpToNext     = 10;
    this.kills        = 0;

    // Stat multipliers (modified by upgrades)
    this.dmgMult      = 1.0;
    this.spdMult      = 1.0;
    this.atkSpdMult   = 1.0;

    // Weapons: { id → current level (1-based) }
    this.weapons      = { ORB: 1 };

    // Invincibility frames
    this.invTimer     = 0;

    // Visual
    this.animT        = 0;
    this.facing       = 1;
    this.walkT        = 0;
    this.hitFlash     = 0;
  }

  /* ── Damage ── */
  takeDamage(amount) {
    if (this.invTimer > 0) return false;
    this.hp       = Math.max(0, this.hp - amount);
    this.invTimer = CONFIG.PLAYER.INVINCIBLE_DUR;
    this.hitFlash = 0.2;
    if (this.hp <= 0) this.alive = false;
    return true;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  /* ── XP / Level ── */
  gainXP(amount) {
    this.xp += amount;
    if (this.xp >= this.xpToNext) {
      this.xp      -= this.xpToNext;
      this.xpToNext = Math.floor(this.xpToNext * 1.45 + 8);
      this.level++;
      return true; // leveled up
    }
    return false;
  }

  xpPercent() { return Math.min(1, this.xp / this.xpToNext); }

  /* ── Update ── */
  update(dt, input) {
    this.invTimer  = Math.max(0, this.invTimer - dt);
    this.hitFlash  = Math.max(0, this.hitFlash - dt);
    this.animT    += dt;

    let dx = 0, dy = 0;
    if (input.left)  dx -= 1;
    if (input.right) dx += 1;
    if (input.up)    dy -= 1;
    if (input.down)  dy += 1;

    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
    if (dx !== 0) this.facing = dx > 0 ? 1 : -1;

    const spd = this.speed * this.spdMult;
    this.x = clamp(this.x + dx * spd * dt, this.radius, CONFIG.WORLD.WIDTH  - this.radius);
    this.y = clamp(this.y + dy * spd * dt, this.radius, CONFIG.WORLD.HEIGHT - this.radius);

    if (dx !== 0 || dy !== 0) this.walkT += dt;
  }

  /* ── Draw ── */
  draw(ctx) {
    const t   = this.animT;
    const r   = this.radius;
    const bob = Math.sin(t * 4) * 1.5;

    ctx.save();
    ctx.translate(this.x, this.y + bob);

    // Outer glow ring
    ctx.shadowColor = this.hitFlash > 0 ? '#FF6B6B' : '#A78BFA';
    ctx.shadowBlur  = this.hitFlash > 0 ? 35 : 22;

    // Body gradient
    const pulse = 1 + Math.sin(t * 2.5) * 0.05;
    const grad  = ctx.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r * pulse);
    if (this.hitFlash > 0) {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.5, '#FF9999');
      grad.addColorStop(1, '#CC3333');
    } else {
      grad.addColorStop(0, '#E0D7FF');
      grad.addColorStop(0.5, '#9D7FEA');
      grad.addColorStop(1, '#5B21B6');
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Cloak / cape lines
    ctx.strokeStyle = 'rgba(76,29,149,0.7)';
    ctx.lineWidth   = 1;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 0.6) + i * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
      ctx.stroke();
    }

    // Eyes (two small glowing dots)
    const eyeOff = 4;
    ctx.fillStyle   = '#FACC15';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur  = 8;
    ctx.beginPath(); ctx.arc(-eyeOff * this.facing * -1, -3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc( eyeOff * this.facing * -1, -3, 2.5, 0, Math.PI * 2); ctx.fill();

    // Invincibility flash overlay
    if (this.invTimer > 0 && Math.floor(this.invTimer * 12) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  ENEMY
// ═══════════════════════════════════════════
export class Enemy {
  constructor(x, y, def) {
    this.x      = x; this.y = y;
    this.def    = def;
    this.radius = def.radius;
    this.hp     = def.hp;
    this.maxHp  = def.hp;
    this.speed  = def.speed;
    this.dps    = def.dps;
    this.xp     = def.xp;
    this.color  = def.color;
    this.glow   = def.glow;
    this.isBoss = def.isBoss || false;
    this.shape  = def.shape || 'circle';
    this.alive  = true;

    this.animT  = Math.random() * Math.PI * 2;
    this.hitT   = 0;
    this.kbx    = 0; this.kby = 0;
  }

  takeDamage(amount) {
    this.hp  -= amount;
    this.hitT = 0.18;
    if (this.hp <= 0) { this.alive = false; return true; }
    return false;
  }

  applyKnockback(dx, dy, force) {
    this.kbx += dx * force;
    this.kby += dy * force;
  }

  update(dt, player) {
    this.animT += dt;
    this.hitT   = Math.max(0, this.hitT - dt);

    // Knockback decay
    const decay = Math.pow(0.01, dt);
    this.kbx   *= decay;
    this.kby   *= decay;

    // Move toward player
    const ang = angleTo(this, player);
    this.x += (Math.cos(ang) * this.speed + this.kbx) * dt;
    this.y += (Math.sin(ang) * this.speed + this.kby) * dt;
  }

  draw(ctx) {
    const r     = this.radius;
    const pulse = 1 + Math.sin(this.animT * (this.isBoss ? 1.5 : 2.5)) * 0.07;
    const isHit = this.hitT > 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.shadowColor = isHit ? '#FFFFFF' : this.glow;
    ctx.shadowBlur  = isHit ? 35 : (this.isBoss ? 45 : 18);

    const grad = ctx.createRadialGradient(0, -r * 0.25, r * 0.1, 0, 0, r * pulse);
    if (isHit) {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(1, this.color);
    } else {
      grad.addColorStop(0, this.color);
      grad.addColorStop(0.7, this.color);
      grad.addColorStop(1, this.glow);
    }
    ctx.fillStyle = grad;

    this._drawShape(ctx, r * pulse);

    // HP bar (for bosses or high-hp enemies)
    if (this.isBoss || this.maxHp > 60) {
      const bw  = r * 2.8, bh = this.isBoss ? 6 : 4;
      const by  = -(r * pulse + 10);
      const pct = this.hp / this.maxHp;
      ctx.shadowBlur = 0;
      ctx.fillStyle  = 'rgba(0,0,0,0.65)';
      ctx.fillRect(-bw / 2, by, bw, bh);
      ctx.fillStyle = pct > 0.5 ? '#22C55E' : pct > 0.25 ? '#EAB308' : '#EF4444';
      ctx.fillRect(-bw / 2, by, bw * pct, bh);
    }

    ctx.restore();
  }

  _drawShape(ctx, r) {
    switch (this.shape) {
      case 'diamond': {
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.2);
        ctx.lineTo(r * 0.8, 0);
        ctx.lineTo(0, r * 1.2);
        ctx.lineTo(-r * 0.8, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'square': {
        const hr = r * 0.85;
        ctx.beginPath();
        ctx.rect(-hr, -hr, hr * 2, hr * 2);
        ctx.fill();
        break;
      }
      case 'triangle': {
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.2);
        ctx.lineTo(r * 1.05, r * 0.7);
        ctx.lineTo(-r * 1.05, r * 0.7);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'star': {
        // Boss spiky star
        const spikes = 8;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
          const ang  = (i * Math.PI) / spikes - Math.PI / 2 + this.animT * 0.5;
          const rr   = i % 2 === 0 ? r : r * 0.55;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else         ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
      default: {
        // circle
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ═══════════════════════════════════════════
//  PROJECTILE
// ═══════════════════════════════════════════
export class Projectile {
  constructor(x, y, vx, vy, opts) {
    this.x       = x; this.y = y;
    this.vx      = vx; this.vy = vy;
    this.damage  = opts.damage;
    this.color   = opts.color;
    this.radius  = opts.radius || 6;
    this.pierce  = opts.pierce || 1;
    this.range   = opts.range  || 400;
    this.alive   = true;
    this.traveled = 0;
    this.hitSet  = new Set();
    this.animT   = 0;
    this.trail   = [];
  }

  update(dt) {
    this.animT += dt;
    // Save trail point
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();

    this.x        += this.vx * dt;
    this.y        += this.vy * dt;
    this.traveled += Math.sqrt(this.vx ** 2 + this.vy ** 2) * dt;
    if (this.traveled >= this.range) this.alive = false;
  }

  draw(ctx) {
    // Trail
    for (let i = 0; i < this.trail.length; i++) {
      const alpha = (i / this.trail.length) * 0.35;
      const r     = this.radius * (i / this.trail.length) * 0.7;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle   = this.color;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main orb
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.shadowColor = this.color;
    ctx.shadowBlur  = 18;

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.4, this.color);
    grad.addColorStop(1, this.color + '33');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  XP GEM
// ═══════════════════════════════════════════
export class XPGem {
  constructor(x, y, value, type = 'small') {
    this.x         = x; this.y = y;
    this.value     = value;
    this.type      = type;
    this.radius    = type === 'large' ? 10 : 6;
    this.color     = type === 'large' ? '#F59E0B' : '#38BDF8';
    this.glow      = type === 'large' ? '#D97706' : '#0284C7';
    this.alive     = true;
    this.animT     = Math.random() * Math.PI * 2;
    this.attracting = false;
  }

  update(dt, player, magnetPull = false) {
    this.animT += dt;
    const d     = dist(this, player);

    if (magnetPull) {
      // Gradual pull from magnet — accelerate toward player
      const ang = angleTo(this, player);
      const spd = 300 + (1 - Math.min(d, 1200) / 1200) * 400;
      this.x += Math.cos(ang) * spd * dt;
      this.y += Math.sin(ang) * spd * dt;
      this.attracting = true;
    } else if (d < player.pickupR || this.attracting) {
      this.attracting = true;
      const ang  = angleTo(this, player);
      const spd  = 420 + (1 - d / player.pickupR) * 220;
      this.x += Math.cos(ang) * spd * dt;
      this.y += Math.sin(ang) * spd * dt;
    }

    if (d < this.radius + player.radius + 4) {
      this.alive = false;
      return true; // collected
    }
    return false;
  }

  draw(ctx) {
    const float = Math.sin(this.animT * 3) * 2;
    const sz    = this.radius;

    ctx.save();
    ctx.translate(this.x, this.y + float);
    ctx.shadowColor = this.glow;
    ctx.shadowBlur  = this.type === 'large' ? 16 : 10;

    // Diamond gem shape
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(0, -sz);
    ctx.lineTo(sz * 0.7, 0);
    ctx.lineTo(0, sz);
    ctx.lineTo(-sz * 0.7, 0);
    ctx.closePath();
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.8);
    ctx.lineTo(sz * 0.3, -sz * 0.2);
    ctx.lineTo(0, 0);
    ctx.lineTo(-sz * 0.3, -sz * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  CHEST (RƯƠNG KHO BÁU)
// ═══════════════════════════════════════════
export class Chest {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.radius = 16;
    this.alive  = true;
    this.animT  = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    this.animT += dt;
    if (dist(this, player) < this.radius + player.radius + 4) {
      this.alive = false;
      return true; // collected!
    }
    return false;
  }

  draw(ctx) {
    const float = Math.sin(this.animT * 3.5) * 3;
    ctx.save();
    ctx.translate(this.x, this.y + float);
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur  = 22 + Math.sin(this.animT * 5) * 8;
    const w = 24, h = 18;
    ctx.fillStyle   = '#78350F'; ctx.fillRect(-w/2, -h/2, w, h);
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2; ctx.strokeRect(-w/2, -h/2, w, h);
    ctx.fillStyle   = '#D97706'; ctx.fillRect(-w/2, -h/2, w, 6);
    ctx.fillStyle   = '#FEF08A'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.font        = 'bold 11px Rajdhani, Arial'; ctx.fillStyle = '#FDE047'; ctx.textAlign = 'center';
    ctx.fillText('🎁 RƯƠNG', 0, -h/2 - 6);
    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  MAGNET ITEM
// ═══════════════════════════════════════════
export class MagnetItem {
  constructor(x, y) {
    this.x      = x;
    this.y      = y;
    this.radius = 12;
    this.alive  = true;
    this.animT  = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    this.animT += dt;
    if (dist(this, player) < this.radius + player.radius + 4) {
      this.alive = false;
      return true; // collected
    }
    return false;
  }

  draw(ctx) {
    const float = Math.sin(this.animT * 4) * 3;
    ctx.save();
    ctx.translate(this.x, this.y + float);

    // Outer pulse ring
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur  = 20 + Math.sin(this.animT * 6) * 8;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Magnet body (U-shape drawn as two arcs + rect)
    ctx.shadowColor = '#0EA5E9';
    ctx.shadowBlur  = 14;
    ctx.fillStyle   = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI, 0); // top arc
    ctx.lineTo(10, 8);
    ctx.lineTo(6, 8);
    ctx.arc(0, 0, 6, 0, Math.PI);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();

    // Poles (red/blue tips)
    ctx.fillStyle = '#EF4444'; ctx.fillRect(-12, 5, 5, 5);
    ctx.fillStyle = '#3B82F6'; ctx.fillRect( 7,  5, 5, 5);

    // Label
    ctx.font        = 'bold 9px Rajdhani, Arial';
    ctx.fillStyle   = '#BAE6FD';
    ctx.textAlign   = 'center';
    ctx.shadowBlur  = 0;
    ctx.fillText('MAGNET', 0, -22);

    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  PARTICLE
// ═══════════════════════════════════════════
export class Particle {
  constructor(x, y, opts = {}) {
    this.x     = x; this.y = y;
    this.vx    = opts.vx ?? rnd(-100, 100);
    this.vy    = opts.vy ?? rnd(-130, -20);
    this.life  = opts.life  ?? rnd(0.3, 0.7);
    this.maxL  = this.life;
    this.color = opts.color ?? '#FFFFFF';
    this.r     = opts.r     ?? rnd(1.5, 4);
    this.grav  = opts.grav  ?? 60;
    this.alive = true;
  }

  update(dt) {
    this.x   += this.vx * dt;
    this.y   += this.vy * dt;
    this.vx  *= Math.pow(0.4, dt);
    this.vy  += this.grav * dt;
    this.life -= dt;
    if (this.life <= 0) this.alive = false;
  }

  draw(ctx) {
    const a = clamp(this.life / this.maxL, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = this.color;
    ctx.shadowBlur  = 6;
    ctx.fillStyle   = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  DAMAGE NUMBER
// ═══════════════════════════════════════════
export class DamageNumber {
  constructor(x, y, amount, color = '#FACC15', isCrit = false) {
    this.x      = x + rnd(-15, 15);
    this.y      = y;
    this.amount = amount;
    this.color  = color;
    this.isCrit = isCrit;
    this.vy     = -90;
    this.life   = isCrit ? 1.0 : 0.75;
    this.maxL   = this.life;
    this.alive  = true;
    this.scale  = isCrit ? 1.4 : 1;
  }

  update(dt) {
    this.y    += this.vy * dt;
    this.vy   += 40 * dt;
    this.life -= dt;
    if (this.life <= 0) this.alive = false;
  }

  draw(ctx) {
    const a    = clamp(this.life / this.maxL * 1.5, 0, 1);
    const size = (this.isCrit ? 16 : 12) * this.scale;
    ctx.save();
    ctx.globalAlpha   = a;
    ctx.fillStyle     = this.color;
    ctx.shadowColor   = this.color;
    ctx.shadowBlur    = this.isCrit ? 14 : 8;
    ctx.font          = `bold ${size}px Rajdhani, Arial`;
    ctx.textAlign     = 'center';
    ctx.textBaseline  = 'middle';
    if (this.isCrit) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth   = 2;
      ctx.strokeText('CRIT! ' + this.amount, this.x, this.y);
    }
    ctx.fillText(this.isCrit ? 'CRIT! ' + this.amount : this.amount, this.x, this.y);
    ctx.restore();
  }
}

// ═══════════════════════════════════════════
//  VISUAL EFFECT (Lightning, Whip, Nova, etc.)
// ═══════════════════════════════════════════
export class Effect {
  constructor(type, data, duration) {
    this.type     = type;
    this.data     = data;
    this.life     = duration;
    this.maxLife  = duration;
    this.alive    = true;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) this.alive = false;
  }

  draw(ctx) {
    const t = this.life / this.maxLife; // 1 → 0

    switch (this.type) {
      case 'lightning': this._drawLightning(ctx, t); break;
      case 'whip':      this._drawWhip(ctx, t);      break;
      case 'nova':      this._drawNova(ctx, t);       break;
      case 'xpwave':    this._drawXPWave(ctx, t);     break;
    }
  }

  _drawLightning(ctx, t) {
    const { sx, sy, tx, ty, color } = this.data;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = color || '#FDE047';
    ctx.shadowColor = color || '#FDE047';
    ctx.shadowBlur  = 20 + (1 - t) * 15;
    ctx.lineWidth   = 2 + t * 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    // Zigzag lightning
    const steps = 8;
    for (let i = 1; i < steps; i++) {
      const lx = lerp(sx, tx, i / steps) + rnd(-18, 18);
      const ly = lerp(sy, ty, i / steps) + rnd(-18, 18);
      ctx.lineTo(lx, ly);
    }
    ctx.lineTo(tx, ty);
    ctx.stroke();
    // Impact flash
    ctx.fillStyle   = (color || '#FDE047') + '88';
    ctx.shadowBlur  = 30;
    ctx.beginPath();
    ctx.arc(tx, ty, 12 * t + this.data.aoe * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWhip(ctx, t) {
    const { px, py, angle, range, color } = this.data;
    ctx.save();
    ctx.translate(px, py);
    ctx.globalAlpha = t * 0.9;
    ctx.fillStyle   = color || '#F472B6';
    ctx.shadowColor = color || '#F472B6';
    ctx.shadowBlur  = 25;
    ctx.beginPath();
    const sweep = Math.PI * 1.3;
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, angle - sweep / 2, angle + sweep / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawNova(ctx, t) {
    const { px, py, aoe, color } = this.data;
    const r = aoe * (1 - t) + aoe * 0.1;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = color || '#818CF8';
    ctx.shadowColor = color || '#818CF8';
    ctx.shadowBlur  = 40;
    ctx.lineWidth   = 4 + t * 6;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle   = (color || '#818CF8') + '22';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawXPWave(ctx, t) {
    const { px, py } = this.data;
    const r = (1 - t) * 80;
    ctx.save();
    ctx.globalAlpha = t * 0.7;
    ctx.strokeStyle = '#10B981';
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur  = 20;
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
