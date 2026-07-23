/* ══════════════════════════════════════════
   upgrades.js — Upgrade Pool & Application
   ══════════════════════════════════════════ */

import { WEAPON_DEFS, ALL_WEAPON_IDS } from './config.js';
import { shuffle } from './utils.js';

// ─── Static (non-weapon) upgrade definitions ───
const STAT_UPGRADES = [
  {
    id:   'hp_up',
    name: 'Life Force',
    icon: '❤️',
    tag:  'stat',
    desc: 'Tăng HP tối đa +25 và hồi phục 20 HP',
    apply(player) {
      player.maxHp += 25;
      player.hp     = Math.min(player.hp + 20, player.maxHp);
    },
  },
  {
    id:   'spd_up',
    name: 'Shadow Step',
    icon: '💨',
    tag:  'stat',
    desc: 'Tốc độ di chuyển +15%',
    apply(player) { player.spdMult += 0.15; },
  },
  {
    id:   'dmg_up',
    name: 'Dark Power',
    icon: '🔥',
    tag:  'stat',
    desc: 'Sát thương tất cả vũ khí +20%',
    apply(player) { player.dmgMult += 0.20; },
  },
  {
    id:   'atk_spd',
    name: 'Haste',
    icon: '⏩',
    tag:  'stat',
    desc: 'Tốc độ tấn công +20%',
    apply(player) { player.atkSpdMult += 0.20; },
  },
  {
    id:   'pickup_up',
    name: 'Magnetism',
    icon: '🧲',
    tag:  'stat',
    desc: 'Tăng phạm vi hút XP gems +30',
    apply(player) { player.pickupR += 30; },
  },
  {
    id:   'heal',
    name: 'Blood Pact',
    icon: '🩸',
    tag:  'stat',
    desc: 'Hồi phục 50% HP hiện tại',
    apply(player) { player.heal(Math.floor(player.maxHp * 0.5)); },
  },
];

// ─── Build upgrade list for level-up screen ───
// Returns array of { id, name, icon, tag, desc, weaponId?, currentLvl?, newLvl? }
export function getUpgradeOptions(player, count = 3) {
  const options = [];

  // 1. Weapon upgrades (existing non-fusion weapons that can level up)
  for (const wid of Object.keys(player.weapons)) {
    const def = WEAPON_DEFS[wid];
    if (!def || def.isFusion) continue;   // skip fusion weapons
    const curLvl = player.weapons[wid];
    if (curLvl >= def.levels.length) continue; // max level
    options.push({
      id:         `weapon_up_${wid}`,
      name:       `${def.icon} ${def.name}`,
      icon:       def.icon,
      tag:        'upgrade',
      desc:       `Nâng cấp lên Lv.${curLvl + 1}: ${def.desc}`,
      weaponId:   wid,
      currentLvl: curLvl,
      newLvl:     curLvl + 1,
      apply(p)    { p.weapons[wid] = curLvl + 1; },
    });
  }

  // 2. New weapon unlocks (normal weapons not yet owned, excludes fusion weapons)
  const ownedWeapons = Object.keys(player.weapons);
  for (const wid of ALL_WEAPON_IDS) {
    if (ownedWeapons.includes(wid)) continue;
    const def = WEAPON_DEFS[wid];
    if (!def || def.isFusion) continue;
    options.push({
      id:       `weapon_new_${wid}`,
      name:     `${def.icon} ${def.name}`,
      icon:     def.icon,
      tag:      'new-weapon',
      desc:     `[VŨ KHÍ MỚI] ${def.desc}`,
      weaponId: wid,
      newLvl:   1,
      apply(p)  {
        p.weapons[wid] = 1;
      },
    });
  }

  // 3. Stat upgrades (always available)
  for (const u of STAT_UPGRADES) {
    options.push({ ...u });
  }

  // Shuffle and pick best variety (prioritize new weapons if few weapons owned)
  const hasNewWeapons     = options.filter(o => o.tag === 'new-weapon');
  const hasUpgrades       = options.filter(o => o.tag === 'upgrade');
  const hasStats          = options.filter(o => o.tag === 'stat');

  const shuffleArr = (a) => shuffle([...a]);

  let pool = [];
  // Guarantee at least 1 new weapon option if available
  if (hasNewWeapons.length > 0 && ownedWeapons.length < 6) {
    pool.push(shuffleArr(hasNewWeapons)[0]);
  }
  // Fill remainder with upgrades + stats
  const rest = shuffleArr([...hasUpgrades, ...hasStats]);
  pool = [...pool, ...rest];

  // Deduplicate and return exactly `count`
  const seen = new Set();
  const result = [];
  for (const opt of pool) {
    if (seen.has(opt.id)) continue;
    seen.add(opt.id);
    result.push(opt);
    if (result.length >= count) break;
  }

  // Pad with random stats if still not enough
  while (result.length < count) {
    const extra = shuffleArr(hasStats).find(s => !seen.has(s.id));
    if (!extra) break;
    seen.add(extra.id);
    result.push(extra);
  }

  return result;
}

// ─── Apply selected upgrade to player ───
export function applyUpgrade(player, option) {
  if (typeof option.apply === 'function') {
    option.apply(player);
  }
}
