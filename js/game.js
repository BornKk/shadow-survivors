/* ══════════════════════════════════════════
   game.js — Main Game Engine
   ══════════════════════════════════════════ */

import { CONFIG, ENEMY_TYPES, BOSS_DEF, WEAPON_DEFS, ALL_WEAPON_IDS, FUSION_RECIPES, PASSIVE_FUSION_RECIPES } from './config.js';
import { Player, Enemy, XPGem, Chest, MagnetItem, Particle, DamageNumber, Effect } from './entities.js';
import { fireWeapon, getWeaponStats } from './weapons.js';
import { getUpgradeOptions, applyUpgrade } from './upgrades.js';
import { updateHUD, showScreen, showLevelUpCards, showFinalStats } from './ui.js';
import { dist, rnd, rndInt, weightedPick, formatTime } from './utils.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');

    // State
    this.state  = 'menu';  // 'menu' | 'playing' | 'paused' | 'levelup' | 'gameover' | 'win'
    this.paused = false;

    // Entities
    this.player      = null;
    this.enemies     = [];
    this.projectiles = [];
    this.xpGems      = [];
    this.chests      = [];
    this.magnets     = [];   // MagnetItem pickups
    this.particles   = [];
    this.dmgNumbers  = [];
    this.effects     = [];

    // Game metrics
    this.time        = 0;
    this.kills       = 0;
    this.wave        = 1;
    this.bossTimer   = 0;

    // Spawning
    this.spawnTimer  = 0;
    this.spawnInterval = CONFIG.SPAWN.BASE_INTERVAL;

    // Weapon cooldown timers { weaponId: secondsUntilNextFire }
    this.wCooldowns  = {};

    // Camera
    this.cam = { x: 0, y: 0, tx: 0, ty: 0 };

    // Screen shake
    this.shake     = 0;
    this.shakeX    = 0;
    this.shakeY    = 0;

    // Input
    this.input = { left: false, right: false, up: false, down: false };

    // Background decorations (static random blobs)
    this.bgBlobs = this._genBgBlobs();

    // Pending level-up options (stored while levelup screen is shown)
    this._pendingUpgrades = [];

    // Magnet pull state
    this.magnetActive   = false;
    this.magnetTimer    = 0;
    this.MAGNET_DURATION = 3.0; // seconds of gradual pull

    // Track applied passives for passive fusion
    this.appliedPassives = [];

    this.resize();
  }

  // ──────────────────────────────────────────
  //  SETUP
  // ──────────────────────────────────────────
  resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  startGame() {
    this.state         = 'playing';
    this.time          = 0;
    this.kills         = 0;
    this.wave          = 1;
    this.bossTimer     = 0;
    this.spawnTimer    = 0;
    this.spawnInterval = CONFIG.SPAWN.BASE_INTERVAL;

    this.enemies     = [];
    this.projectiles = [];
    this.xpGems      = [];
    this.chests      = [];
    this.magnets     = [];
    this.particles   = [];
    this.dmgNumbers  = [];
    this.effects     = [];

    this.magnetActive = false;
    this.magnetTimer  = 0;
    this.appliedPassives = [];

    const cx = CONFIG.WORLD.WIDTH  / 2;
    const cy = CONFIG.WORLD.HEIGHT / 2;
    this.player = new Player(cx, cy);

    // Init weapon cooldowns
    this.wCooldowns = {};
    for (const wid of Object.keys(this.player.weapons)) {
      this.wCooldowns[wid] = 0;
    }

    // Snap camera
    this.cam.x  = cx - this.canvas.width  / 2;
    this.cam.y  = cy - this.canvas.height / 2;
    this.cam.tx = this.cam.x;
    this.cam.ty = this.cam.y;
  }

  _genBgBlobs() {
    const blobs = [];
    for (let i = 0; i < 80; i++) {
      blobs.push({
        x:    rnd(0, CONFIG.WORLD.WIDTH),
        y:    rnd(0, CONFIG.WORLD.HEIGHT),
        r:    rnd(20, 90),
        col:  `rgba(${rndInt(30,80)},${rndInt(10,40)},${rndInt(60,120)},${rnd(0.03, 0.12)})`,
        phase: rnd(0, Math.PI * 2),
      });
    }
    return blobs;
  }

  // ──────────────────────────────────────────
  //  MAIN LOOP
  // ──────────────────────────────────────────
  update(dt) {
    if (this.state !== 'playing') return;
    dt = Math.min(dt, 0.05); // cap delta to avoid spiral of death

    this.time     += dt;
    this.bossTimer += dt;

    // ── Player update ──
    this.player.update(dt, this.input);

    // ── Weapons ──
    this._updateWeapons(dt);

    // ── Enemy spawning ──
    this._updateSpawning(dt);

    // ── Enemy update + contact damage ──
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.update(dt, this.player);

      // Contact damage
      const d = dist(this.player, e);
      if (d < this.player.radius + e.radius) {
        if (this.player.takeDamage(e.dps * dt)) {
          this.shake = 0.2;
        }
      }
    }

    // ── Projectile update + collision ──
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.update(dt);
      this._checkProjectileHits(p);
    }

    // ── Magnet timer ──
    if (this.magnetActive) {
      this.magnetTimer -= dt;
      if (this.magnetTimer <= 0) {
        this.magnetActive = false;
      }
    }

    // ── XP Gem update ──
    for (const gem of this.xpGems) {
      if (!gem.alive) continue;
      const collected = gem.update(dt, this.player, this.magnetActive);
      if (collected) {
        const leveled = this.player.gainXP(gem.value);
        this._spawnXPEffect(this.player.x, this.player.y);
        if (leveled) {
          this._triggerLevelUp();
          return; // pause update until upgrade selected
        }
      }
    }

    // ── Chest update ──
    for (const chest of this.chests) {
      if (!chest.alive) continue;
      const collected = chest.update(dt, this.player);
      if (collected) {
        this._spawnXPEffect(this.player.x, this.player.y);
        this._triggerChestOpen();
        return;
      }
    }

    // ── Magnet pickup update ──
    for (const mag of this.magnets) {
      if (!mag.alive) continue;
      const collected = mag.update(dt, this.player);
      if (collected) {
        this._activateMagnet();
      }
    }

    // ── Particles / Effects / DmgNumbers ──
    for (const p of this.particles)  p.update(dt);
    for (const e of this.effects)    e.update(dt);
    for (const d of this.dmgNumbers) d.update(dt);

    // ── Screen shake decay ──
    this.shake = Math.max(0, this.shake - dt * 3.5);
    if (this.shake > 0) {
      const mag = this.shake * 12;
      this.shakeX = (Math.random() - 0.5) * mag;
      this.shakeY = (Math.random() - 0.5) * mag;
    } else {
      this.shakeX = 0; this.shakeY = 0;
    }

    // ── Camera smooth follow ──
    this.cam.tx = this.player.x - this.canvas.width  / 2;
    this.cam.ty = this.player.y - this.canvas.height / 2;
    this.cam.x += (this.cam.tx - this.cam.x) * Math.min(1, dt * 9);
    this.cam.y += (this.cam.ty - this.cam.y) * Math.min(1, dt * 9);

    // ── Wave progression ──
    this.wave = Math.floor(this.time / 60) + 1;

    // ── Cleanup ──
    this.enemies     = this.enemies.filter(e => e.alive);
    this.projectiles = this.projectiles.filter(p => p.alive);
    this.xpGems      = this.xpGems.filter(g => g.alive);
    this.chests      = this.chests.filter(c => c.alive);
    this.magnets     = this.magnets.filter(m => m.alive);
    this.particles   = this.particles.filter(p => p.alive);
    this.effects     = this.effects.filter(e => e.alive);
    this.dmgNumbers  = this.dmgNumbers.filter(d => d.alive);

    // ── HUD ──
    updateHUD(this.player, this.time, this.kills, this.wave);

    // ── Win / Loss ──
    if (!this.player.alive) {
      this._gameOver();
    } else if (this.time >= CONFIG.WIN_TIME) {
      this._win();
    }
  }

  render() {
    const ctx = this.ctx;
    const cw  = this.canvas.width;
    const ch  = this.canvas.height;

    ctx.clearRect(0, 0, cw, ch);

    if (this.state !== 'playing' && this.state !== 'levelup') return;

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);
    ctx.translate(-this.cam.x, -this.cam.y);

    // ── Background ──
    this._drawBackground(ctx);

    // ── XP Gems, Chests, Magnets (below enemies) ──
    for (const g of this.xpGems) g.draw(ctx);
    for (const c of this.chests) c.draw(ctx);
    for (const m of this.magnets) m.draw(ctx);

    // ── Magnet pull beam visual ──
    if (this.magnetActive) {
      this._drawMagnetEffect(ctx);
    }

    // ── Effects (below enemies) ──
    for (const e of this.effects) {
      if (e.type === 'whip' || e.type === 'nova') e.draw(ctx);
    }

    // ── Enemies ──
    for (const e of this.enemies) e.draw(ctx);

    // ── Player ──
    this.player.draw(ctx);

    // ── Projectiles ──
    for (const p of this.projectiles) p.draw(ctx);

    // ── Effects (above entities) ──
    for (const e of this.effects) {
      if (e.type === 'lightning') e.draw(ctx);
    }

    // ── Particles ──
    for (const p of this.particles) p.draw(ctx);

    // ── Damage Numbers ──
    for (const d of this.dmgNumbers) d.draw(ctx);

    ctx.restore();

    // ── Vignette overlay ──
    this._drawVignette(ctx, cw, ch);

    // ── Magnet active HUD indicator ──
    if (this.magnetActive) {
      this._drawMagnetHUD(ctx, cw, ch);
    }

    // ── Boss health bar (screen-space) ──
    this._drawBossHUD(ctx, cw, ch);
  }

  // ──────────────────────────────────────────
  //  WEAPONS
  // ──────────────────────────────────────────
  _updateWeapons(dt) {
    const p = this.player;

    // Sync cooldown timers with player's current weapons
    for (const wid of Object.keys(p.weapons)) {
      if (!(wid in this.wCooldowns)) this.wCooldowns[wid] = 0;
    }

    for (const wid of Object.keys(p.weapons)) {
      this.wCooldowns[wid] = Math.max(0, this.wCooldowns[wid] - dt);
      if (this.wCooldowns[wid] <= 0) {
        const stats  = getWeaponStats(wid, p.weapons[wid]);
        const cd     = stats.cd / p.atkSpdMult;
        this.wCooldowns[wid] = cd;

        const result = fireWeapon(wid, p, this.enemies);

        for (const proj of result.projectiles) this.projectiles.push(proj);
        for (const eff  of result.effects)     this.effects.push(eff);

        // Instant hits (AoE weapons)
        for (const hit of result.hits) {
          this._applyHit(hit.enemy, hit.damage);
        }
      }
    }
  }

  _applyHit(enemy, damage) {
    const killed = enemy.takeDamage(damage);
    const isCrit = Math.random() < 0.1;
    const color  = isCrit ? '#FACC15' : '#FFFFFF';

    this.dmgNumbers.push(new DamageNumber(
      enemy.x, enemy.y - enemy.radius,
      isCrit ? Math.round(damage * 1.5) : damage,
      color, isCrit,
    ));

    if (killed) {
      this.kills++;
      this.player.kills++;
      this._spawnDeathParticles(enemy);
      this._spawnGems(enemy);
    } else {
      this._spawnHitSparks(enemy);
      // Slight knockback
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const mag = Math.sqrt(dx * dx + dy * dy) || 1;
      enemy.applyKnockback(dx / mag, dy / mag, 60);
    }
  }

  _checkProjectileHits(proj) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (proj.hitSet.has(e)) continue;
      const d = dist(proj, e);
      if (d < proj.radius + e.radius) {
        proj.hitSet.add(e);
        this._applyHit(e, proj.damage);
        if (proj.hitSet.size >= proj.pierce) {
          proj.alive = false;
          return;
        }
      }
    }
  }

  // ──────────────────────────────────────────
  //  SPAWNING
  // ──────────────────────────────────────────
  _updateSpawning(dt) {
    this.spawnTimer += dt;

    // Increase spawn rate over time
    const spawnRate = Math.max(
      CONFIG.SPAWN.MIN_INTERVAL,
      CONFIG.SPAWN.BASE_INTERVAL - (this.time / 600) * (CONFIG.SPAWN.BASE_INTERVAL - CONFIG.SPAWN.MIN_INTERVAL),
    );

    if (this.spawnTimer >= spawnRate && this.enemies.length < CONFIG.SPAWN.MAX_ENEMIES) {
      this.spawnTimer = 0;

      // Spawn 1-4 enemies per interval (more as time goes on)
      const count = 1 + Math.floor(this.time / 120);
      for (let i = 0; i < Math.min(count, 5); i++) {
        this._spawnEnemy();
      }
    }

    // Boss spawn every 5 minutes
    if (this.bossTimer >= CONFIG.BOSS_INTERVAL) {
      this.bossTimer = 0;
      this._spawnBoss();
    }
  }

  _spawnEnemy() {
    // Pick random spawn position outside camera view
    const ang  = Math.random() * Math.PI * 2;
    const d    = rnd(CONFIG.SPAWN.MIN_DIST, CONFIG.SPAWN.MAX_DIST);
    const x    = this.player.x + Math.cos(ang) * d;
    const y    = this.player.y + Math.sin(ang) * d;

    // Filter enemy types available at current time
    const available = ENEMY_TYPES.filter(t => t.minTime <= this.time);
    if (available.length === 0) return;

    const def = weightedPick(available);

    // Scale enemy stats with wave
    const scaledDef = { ...def };
    const scaleMult = 1 + (this.wave - 1) * 0.12;
    scaledDef.hp    = Math.round(def.hp * scaleMult);
    scaledDef.dps   = def.dps * (1 + (this.wave - 1) * 0.08);

    this.enemies.push(new Enemy(x, y, scaledDef));
  }

  _spawnBoss() {
    const ang = Math.random() * Math.PI * 2;
    const d   = CONFIG.SPAWN.MAX_DIST + 80;
    const x   = this.player.x + Math.cos(ang) * d;
    const y   = this.player.y + Math.sin(ang) * d;

    const scaledDef = { ...BOSS_DEF };
    scaledDef.hp    = Math.round(BOSS_DEF.hp * (1 + this.wave * 0.3));

    this.enemies.push(new Enemy(x, y, scaledDef));

    // Flash warning
    this.shake = 0.5;
  }

  // ──────────────────────────────────────────
  //  EFFECTS & PARTICLES
  // ──────────────────────────────────────────
  _spawnDeathParticles(enemy) {
    const count = enemy.isBoss ? 40 : Math.min(20, 8 + Math.floor(enemy.maxHp / 20));
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(enemy.x, enemy.y, {
        vx:    rnd(-120, 120),
        vy:    rnd(-150, -30),
        color: enemy.color,
        r:     rnd(2, enemy.isBoss ? 7 : 4),
        life:  rnd(0.4, 0.9),
        grav:  80,
      }));
    }
    if (enemy.isBoss) this.shake = 0.6;
  }

  _spawnHitSparks(enemy) {
    const count = 4;
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(enemy.x, enemy.y, {
        vx:   rnd(-60, 60),
        vy:   rnd(-80, -10),
        color: '#FFFFFF',
        r:    rnd(1, 2.5),
        life: rnd(0.1, 0.25),
        grav: 40,
      }));
    }
  }

  _spawnGems(enemy) {
    if (enemy.isBoss) {
      for (let i = 0; i < 3; i++) {
        this.xpGems.push(new XPGem(enemy.x + rnd(-15, 15), enemy.y + rnd(-15, 15), 45, 'large'));
      }
      this.chests.push(new Chest(enemy.x, enemy.y));
    } else {
      const isLarge = Math.random() < 0.15;
      const val  = isLarge ? Math.max(10, enemy.xp * 4) : enemy.xp;
      const type = isLarge ? 'large' : 'small';
      this.xpGems.push(new XPGem(enemy.x + rnd(-5, 5), enemy.y + rnd(-5, 5), val, type));

      // Chest drop: 0.1% chance
      if (Math.random() < 0.001) {
        this.chests.push(new Chest(enemy.x, enemy.y));
      }

      // Magnet drop: 0.05% chance
      if (Math.random() < 0.0005) {
        this.magnets.push(new MagnetItem(enemy.x, enemy.y));
      }
    }
  }

  _spawnXPEffect(x, y) {
    this.effects.push(new Effect('xpwave', { px: x, py: y }, 0.4));
  }

  // ──────────────────────────────────────────
  //  MAGNET
  // ──────────────────────────────────────────
  _activateMagnet() {
    this.magnetActive = true;
    this.magnetTimer  = this.MAGNET_DURATION;

    // Spawn pull particles
    for (let i = 0; i < 12; i++) {
      this.particles.push(new Particle(this.player.x, this.player.y, {
        vx:    rnd(-80, 80),
        vy:    rnd(-80, 80),
        color: '#38BDF8',
        r:     rnd(2, 5),
        life:  rnd(0.3, 0.6),
        grav:  -20,
      }));
    }

    // Visual ring effect
    this.effects.push(new Effect('nova', {
      px: this.player.x,
      py: this.player.y,
      aoe: 600,
      color: '#38BDF8',
    }, 0.6));
  }

  _drawMagnetEffect(ctx) {
    // Draw subtle lines from gems toward player (just a few for perf)
    const gems = this.xpGems.filter(g => g.alive);
    const step = Math.max(1, Math.floor(gems.length / 30)); // max 30 lines
    ctx.save();
    ctx.globalAlpha = 0.15 * (this.magnetTimer / this.MAGNET_DURATION);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth   = 1;
    for (let i = 0; i < gems.length; i += step) {
      const g = gems[i];
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(this.player.x, this.player.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawMagnetHUD(ctx, w, h) {
    const pct = this.magnetTimer / this.MAGNET_DURATION;
    const bw  = 140;
    const bx  = w / 2 - bw / 2;
    const by  = h - 60;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx - 4, by - 20, bw + 8, 32);

    ctx.font      = 'bold 11px Rajdhani, Arial';
    ctx.fillStyle = '#38BDF8';
    ctx.textAlign = 'center';
    ctx.fillText('🧲 MAGNET ACTIVE', w / 2, by - 4);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(bx, by + 4, bw, 6);
    ctx.fillStyle = '#38BDF8';
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur  = 6;
    ctx.fillRect(bx, by + 4, bw * pct, 6);
    ctx.restore();
  }

  // ──────────────────────────────────────────
  //  LEVEL UP, CHEST OPEN & FUSION
  // ──────────────────────────────────────────
  _triggerLevelUp() {
    this.state = 'levelup';
    const titleEl = document.querySelector('.levelup-title');
    const subEl   = document.querySelector('.levelup-sub');
    if (titleEl) titleEl.innerHTML = 'LEVEL UP!';
    if (subEl)   subEl.textContent = 'Chọn 1 nâng cấp:';

    // Check if any fusion is available
    const fusionOpt = this._getFusionOption();
    if (fusionOpt) {
      // Offer fusion + 2 regular upgrades
      const regular = getUpgradeOptions(this.player, 2);
      this._pendingUpgrades = [fusionOpt, ...regular];
    } else {
      this._pendingUpgrades = getUpgradeOptions(this.player, 3);
    }

    showScreen('levelup');
    showLevelUpCards(this._pendingUpgrades, (opt) => this._onUpgradeSelected(opt));
  }

  _triggerChestOpen() {
    this.state = 'levelup';
    const titleEl = document.querySelector('.levelup-title');
    const subEl   = document.querySelector('.levelup-sub');
    if (titleEl) titleEl.innerHTML = '🎁 RƯƠNG KHO BÁU!';
    if (subEl)   subEl.textContent = 'Chúc mừng! Chọn 1 nâng cấp từ rương:';

    const fusionOpt = this._getFusionOption();
    if (fusionOpt) {
      const regular = getUpgradeOptions(this.player, 2);
      this._pendingUpgrades = [fusionOpt, ...regular];
    } else {
      this._pendingUpgrades = getUpgradeOptions(this.player, 3);
    }

    showScreen('levelup');
    showLevelUpCards(this._pendingUpgrades, (opt) => {
      this._onUpgradeSelected(opt);
      if (titleEl) titleEl.innerHTML = 'LEVEL UP!';
      if (subEl)   subEl.textContent = 'Chọn 1 nâng cấp:';
    });
  }

  // Returns a fusion upgrade option if the player qualifies, otherwise null
  _getFusionOption() {
    const ownedWeapons = Object.keys(this.player.weapons);

    // Weapon fusion check
    for (const recipe of FUSION_RECIPES) {
      const [a, b] = recipe.requires;
      const alreadyHasFusion = ownedWeapons.includes(recipe.result);
      if (alreadyHasFusion) continue;

      // Both source weapons must be at max level (level 5)
      const aOwned = this.player.weapons[a];
      const bOwned = this.player.weapons[b];
      if (!aOwned || !bOwned) continue;

      const aDef = WEAPON_DEFS[a];
      const bDef = WEAPON_DEFS[b];
      const aMaxLvl = aDef?.levels?.length || 5;
      const bMaxLvl = bDef?.levels?.length || 5;

      if (aOwned >= aMaxLvl && bOwned >= bMaxLvl) {
        const fusionDef = WEAPON_DEFS[recipe.result];
        return {
          id:       `fusion_${recipe.result}`,
          name:     fusionDef.name,
          icon:     fusionDef.icon,
          tag:      'fusion',
          desc:     fusionDef.desc,
          weaponId: recipe.result,
          newLvl:   1,
          apply: (p) => {
            // Remove source weapons and add fusion weapon
            delete p.weapons[a];
            delete p.weapons[b];
            delete this.wCooldowns[a];
            delete this.wCooldowns[b];
            p.weapons[recipe.result] = 1;
          },
        };
      }
    }

    // Passive fusion check
    for (const recipe of PASSIVE_FUSION_RECIPES) {
      const [pa, pb] = recipe.requires;
      if (this.appliedPassives.includes(recipe.id)) continue;
      if (this.appliedPassives.includes(pa) && this.appliedPassives.includes(pb)) {
        return {
          id:   `passive_fusion_${recipe.id}`,
          name: recipe.name,
          icon: recipe.icon,
          tag:  'fusion',
          desc: recipe.desc,
          apply: (p) => {
            recipe.apply(p);
            this.appliedPassives.push(recipe.id);
          },
        };
      }
    }

    return null;
  }

  _onUpgradeSelected(opt) {
    applyUpgrade(this.player, opt);

    // Track passive for fusion purposes
    if (opt.tag === 'stat' && opt.id) {
      if (!this.appliedPassives.includes(opt.id)) {
        this.appliedPassives.push(opt.id);
      }
    }

    // If new weapon was unlocked, init its cooldown
    if (opt.weaponId && this.player.weapons[opt.weaponId]) {
      if (!(opt.weaponId in this.wCooldowns)) {
        this.wCooldowns[opt.weaponId] = 0;
      }
    }

    this.state = 'playing';
    showScreen('game');
  }

  // ──────────────────────────────────────────
  //  GAME OVER / WIN
  // ──────────────────────────────────────────
  _gameOver() {
    this.state = 'gameover';
    showScreen('gameover');
    showFinalStats('final-stats', this.player, this.time, this.kills);
  }

  _win() {
    this.state = 'win';
    showScreen('win');
    showFinalStats('win-stats', this.player, this.time, this.kills);
  }

  // ──────────────────────────────────────────
  //  RENDERING HELPERS
  // ──────────────────────────────────────────
  _drawBackground(ctx) {
    const { WIDTH: W, HEIGHT: H } = CONFIG.WORLD;

    // Deep background
    const bgGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W * 0.7);
    bgGrad.addColorStop(0, '#0F1627');
    bgGrad.addColorStop(1, '#080B14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Glowing blobs (atmosphere)
    const t = this.time;
    for (const b of this.bgBlobs) {
      const pulse = 1 + Math.sin(t * 0.5 + b.phase) * 0.15;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = b.col;
      ctx.fill();
    }

    // Grid lines
    ctx.strokeStyle = 'rgba(80, 50, 120, 0.06)';
    ctx.lineWidth   = 1;
    const gs = 100;
    // Only draw grid cells within extended viewport for performance
    const camX = Math.floor(this.cam.x / gs) * gs;
    const camY = Math.floor(this.cam.y / gs) * gs;
    const vpW  = this.canvas.width  + gs * 2;
    const vpH  = this.canvas.height + gs * 2;

    for (let x = camX; x < camX + vpW; x += gs) {
      if (x < 0 || x > W) continue;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = camY; y < camY + vpH; y += gs) {
      if (y < 0 || y > H) continue;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // World border glow
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.35)';
    ctx.lineWidth   = 5;
    ctx.shadowColor = '#7C3AED';
    ctx.shadowBlur  = 20;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.shadowBlur  = 0;
  }

  _drawVignette(ctx, w, h) {
    const grad = ctx.createRadialGradient(w/2, h/2, h * 0.35, w/2, h/2, h * 0.9);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  _drawBossHUD(ctx, w, h) {
    const boss = this.enemies.find(e => e.alive && e.isBoss);
    if (!boss) return;

    const bw = Math.min(w * 0.6, 500);
    const bh = 18;
    const bx = (w - bw) / 2;
    const by = 70;
    const pct = boss.hp / boss.maxHp;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx - 4, by - 24, bw + 8, bh + 30);

    ctx.font      = 'bold 13px Rajdhani, Arial';
    ctx.fillStyle = '#EF4444';
    ctx.textAlign = 'center';
    ctx.fillText(`☠ ${boss.def.name} — ${Math.ceil(boss.hp)} / ${boss.maxHp}`, bx + bw / 2, by - 6);

    // BG
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(bx, by, bw, bh);

    // Fill
    ctx.fillStyle = pct > 0.5 ? '#DC2626' : pct > 0.25 ? '#F97316' : '#FACC15';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur  = 10;
    ctx.fillRect(bx, by, bw * pct, bh);

    ctx.restore();
  }
}
