/* ══════════════════════════════════════════
   config.js — Game Constants & Definitions
   ══════════════════════════════════════════ */

export const CONFIG = {
  WORLD: { WIDTH: 6000, HEIGHT: 6000 },
  PLAYER: {
    SPEED:             165,
    MAX_HP:            100,
    RADIUS:            14,
    PICKUP_RADIUS:     75,
    INVINCIBLE_DUR:    0.6,
    CONTACT_DPS:       5,    // damage per second from touching enemies
  },
  SPAWN: {
    BASE_INTERVAL:  1.2,    // seconds between enemy spawns at start
    MIN_INTERVAL:   0.28,   // fastest possible spawn rate
    MIN_DIST:       480,    // minimum spawn distance from player
    MAX_DIST:       620,
    MAX_ENEMIES:    350,
  },
  BOSS_INTERVAL:  300,      // spawn boss every 5 minutes (seconds)
  WIN_TIME:       1200,     // 20 minutes to win
};

// ─── Enemy Type Definitions ───
export const ENEMY_TYPES = [
  {
    id:       'zombie',
    name:     'Zombie',
    color:    '#6EE08A',
    glow:     '#16A34A',
    hp:       35, speed: 55, dps: 5, xp: 1, radius: 13,
    minTime:  0, weight: 10,
    shape:    'circle',
  },
  {
    id:       'bat',
    name:     'Bat',
    color:    '#C084FC',
    glow:     '#7E22CE',
    hp:       18, speed: 130, dps: 4, xp: 2, radius: 9,
    minTime:  60, weight: 8,
    shape:    'diamond',
  },
  {
    id:       'skeleton',
    name:     'Skeleton',
    color:    '#E2E8F0',
    glow:     '#94A3B8',
    hp:       90, speed: 68, dps: 12, xp: 5, radius: 15,
    minTime:  180, weight: 5,
    shape:    'square',
  },
  {
    id:       'ghost',
    name:     'Ghost',
    color:    '#67E8F9',
    glow:     '#0E7490',
    hp:       55, speed: 88, dps: 8, xp: 3, radius: 12,
    minTime:  300, weight: 6,
    shape:    'circle',
  },
  {
    id:       'demon',
    name:     'Demon',
    color:    '#F87171',
    glow:     '#B91C1C',
    hp:       220, speed: 72, dps: 20, xp: 15, radius: 20,
    minTime:  420, weight: 3,
    shape:    'triangle',
  },
];

export const BOSS_DEF = {
  id:     'boss',
  name:   'DARK LORD',
  color:  '#FF2020',
  glow:   '#7F0000',
  hp:     1400, speed: 48, dps: 40, xp: 120, radius: 40,
  minTime: 300,
  isBoss: true,
  shape:  'star',
};

// ─── Weapon Definitions ───
export const WEAPON_DEFS = {
  ORB: {
    id: 'ORB', name: 'Magic Orb', icon: '🔮',
    desc: 'Bắn đạn phép vào kẻ thù gần nhất',
    color: '#A78BFA',
    type: 'projectile',
    cd: 1.0, dmg: 22, count: 1, pierce: 1, spd: 300, range: 420, radius: 7,
    levels: [
      {},
      { dmg: 30, cd: 0.9 },
      { dmg: 40, count: 2, cd: 0.8 },
      { dmg: 55, pierce: 2, cd: 0.75 },
      { dmg: 70, count: 3, pierce: 2, cd: 0.65 },
    ],
  },
  LIGHTNING: {
    id: 'LIGHTNING', name: 'Thunder Strike', icon: '⚡',
    desc: 'Sét đánh kẻ thù gần nhất (AoE)',
    color: '#FDE047',
    type: 'aoe',
    cd: 2.2, dmg: 50, aoe: 85,
    levels: [
      {},
      { dmg: 70, cd: 2.0 },
      { dmg: 90, aoe: 110, cd: 1.8 },
      { dmg: 120, aoe: 140, cd: 1.5 },
      { dmg: 160, aoe: 180, cd: 1.2 },
    ],
  },
  WHIP: {
    id: 'WHIP', name: 'Shadow Whip', icon: '🌀',
    desc: 'Quét vùng rộng xung quanh người chơi',
    color: '#F472B6',
    type: 'whip',
    cd: 1.3, dmg: 28, range: 130,
    levels: [
      {},
      { dmg: 40, range: 150 },
      { dmg: 55, range: 165, cd: 1.1 },
      { dmg: 75, range: 185, cd: 1.0 },
      { dmg: 100, range: 210, cd: 0.85 },
    ],
  },
  SHARD: {
    id: 'SHARD', name: 'Crystal Shard', icon: '💎',
    desc: 'Bắn 4 mảnh pha lê theo 4 hướng',
    color: '#67E8F9',
    type: 'projectile',
    cd: 1.6, dmg: 18, count: 4, pierce: 2, spd: 240, range: 480, radius: 5,
    levels: [
      {},
      { dmg: 25, count: 6 },
      { dmg: 32, pierce: 3, cd: 1.4 },
      { dmg: 42, count: 8, cd: 1.2 },
      { dmg: 58, count: 8, pierce: 4, cd: 1.0 },
    ],
  },
  NOVA: {
    id: 'NOVA', name: 'Void Nova', icon: '🌑',
    desc: 'Nổ năng lượng vùng quanh người chơi',
    color: '#818CF8',
    type: 'nova',
    cd: 4.5, dmg: 75, aoe: 165,
    levels: [
      {},
      { dmg: 100, aoe: 195 },
      { dmg: 135, aoe: 225, cd: 4.0 },
      { dmg: 180, aoe: 260, cd: 3.5 },
      { dmg: 240, aoe: 300, cd: 3.0 },
    ],
  },

  // ─── NEW WEAPON: Death Axe ───
  AXE: {
    id: 'AXE', name: 'Death Axe', icon: '🪓',
    desc: 'Ném rìu theo vòng cung quét tất cả kẻ thù quanh người chơi',
    color: '#FB923C',
    type: 'axe',
    cd: 1.8, dmg: 55, range: 200, aoe: 60,
    levels: [
      {},
      { dmg: 72, cd: 1.6 },
      { dmg: 92, range: 230, cd: 1.4 },
      { dmg: 120, aoe: 80, cd: 1.2 },
      { dmg: 155, range: 260, aoe: 95, cd: 1.0 },
    ],
  },

  // ─── NEW WEAPON: Phantom Blade (nhiều viên dao) ───
  DAGGER: {
    id: 'DAGGER', name: 'Phantom Blade', icon: '🗡️',
    desc: 'Phóng nhiều dao găm về phía trước với tốc độ cực cao',
    color: '#34D399',
    type: 'dagger',
    cd: 0.6, dmg: 14, count: 3, pierce: 1, spd: 580, range: 320, radius: 4,
    levels: [
      {},
      { dmg: 19, count: 4, cd: 0.55 },
      { dmg: 25, count: 5, pierce: 2, cd: 0.5 },
      { dmg: 33, count: 6, cd: 0.45 },
      { dmg: 44, count: 8, pierce: 2, cd: 0.38 },
    ],
  },

  // ─── FUSION WEAPONS (cannot be obtained normally) ───
  STORMBLADE: {
    id: 'STORMBLADE', name: '⚡ Storm Blade', icon: '🌩️',
    desc: '[FUSION] Lưỡi sét bão — kết hợp Thunder Strike + Shadow Whip. Quét sét khổng lồ xung quanh',
    color: '#FBBF24',
    type: 'fusion_storm',
    cd: 1.0, dmg: 180, range: 220, aoe: 200,
    isFusion: true,
    fusionOf: ['LIGHTNING', 'WHIP'],
    levels: [
      {},
    ],
  },

  PHANTOM_STORM: {
    id: 'PHANTOM_STORM', name: '🌀 Phantom Storm', icon: '🌪️',
    desc: '[FUSION] Bão dao ảo — kết hợp Phantom Blade + Magic Orb. Bắn xoáy lốc đạn ma',
    color: '#6EE7B7',
    type: 'fusion_phantom',
    cd: 0.4, dmg: 120, count: 12, pierce: 3, spd: 520, range: 500, radius: 5,
    isFusion: true,
    fusionOf: ['DAGGER', 'ORB'],
    levels: [
      {},
    ],
  },

  DEATH_NOVA: {
    id: 'DEATH_NOVA', name: '💀 Death Nova', icon: '☠️',
    desc: '[FUSION] Siêu nổ tử thần — kết hợp Void Nova + Death Axe. Nổ + quét rìu đồng thời',
    color: '#C084FC',
    type: 'fusion_death_nova',
    cd: 2.5, dmg: 280, aoe: 350, range: 280,
    isFusion: true,
    fusionOf: ['NOVA', 'AXE'],
    levels: [
      {},
    ],
  },
};

export const ALL_WEAPON_IDS = Object.keys(WEAPON_DEFS).filter(id => !WEAPON_DEFS[id].isFusion);

// ─── Fusion Recipes ───
// [ [weaponA, weaponB] => resultWeaponId ]
export const FUSION_RECIPES = [
  { requires: ['LIGHTNING', 'WHIP'],  result: 'STORMBLADE' },
  { requires: ['DAGGER',    'ORB'],   result: 'PHANTOM_STORM' },
  { requires: ['NOVA',      'AXE'],   result: 'DEATH_NOVA' },
];

// ─── Passive Fusion Definitions ───
// Fusing two specific stats -> a new combined passive
export const PASSIVE_FUSION_RECIPES = [
  {
    requires: ['dmg_up', 'atk_spd'],
    id: 'berserker',
    name: 'Berserker Mode',
    icon: '😤',
    desc: '[PASSIVE FUSION] Sát thương +40% & tốc độ tấn công +40%',
    apply(player) {
      player.dmgMult   += 0.40;
      player.atkSpdMult += 0.40;
    },
  },
  {
    requires: ['spd_up', 'pickup_up'],
    id: 'wind_spirit',
    name: 'Wind Spirit',
    icon: '🌬️',
    desc: '[PASSIVE FUSION] Tốc độ di chuyển +30% & hút XP phạm vi +80',
    apply(player) {
      player.spdMult += 0.30;
      player.pickupR += 80;
    },
  },
  {
    requires: ['hp_up', 'heal'],
    id: 'undying',
    name: 'Undying Will',
    icon: '🧬',
    desc: '[PASSIVE FUSION] HP tối đa +60 & hồi phục 80% HP hiện tại',
    apply(player) {
      player.maxHp += 60;
      player.heal(Math.floor(player.maxHp * 0.8));
    },
  },
];
