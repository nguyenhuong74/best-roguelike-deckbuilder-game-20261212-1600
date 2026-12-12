// enemies.js — every enemy in Emberdeep Delve: stats, art key, intent tables.
// One clear job: the enemy pool. Intent rolling lives in combat.js.

// Intent kinds: attack (deal damage), block (gain block), buff (strength up),
// debuff (apply weak/vulnerable), burn (attack + apply burn), sleep (do nothing).
export const ENEMIES = {
  'cave-bat': {
    id: 'cave-bat', name: 'Cave Bat', hp: 18, color: '#8a7bd8', shape: 'bat',
    intents: [
      { kind: 'attack', value: 5, weight: 3 },
      { kind: 'attack', value: 4, hits: 2, weight: 2 },
      { kind: 'buff', value: 2, weight: 1 },
    ],
  },
  'pebble-crab': {
    id: 'pebble-crab', name: 'Pebble Crab', hp: 26, color: '#c98a5a', shape: 'crab',
    intents: [
      { kind: 'attack', value: 7, weight: 2 },
      { kind: 'block', value: 9, weight: 2 },
      { kind: 'attack', value: 5, weight: 1 },
    ],
  },
  'ember-imp': {
    id: 'ember-imp', name: 'Ember Imp', hp: 16, color: '#e05a3a', shape: 'imp',
    intents: [
      { kind: 'attack', value: 4, hits: 2, weight: 2 },
      { kind: 'burn', value: 3, burn: 2, weight: 2 },
      { kind: 'buff', value: 2, weight: 1 },
    ],
  },
  'mold-rat': {
    id: 'mold-rat', name: 'Mold Rat', hp: 22, color: '#7ba05b', shape: 'rat',
    intents: [
      { kind: 'attack', value: 6, weight: 2 },
      { kind: 'debuff', value: 2, weak: true, weight: 2 },
      { kind: 'attack', value: 4, weight: 1 },
    ],
  },
  'crystal-spider': {
    id: 'crystal-spider', name: 'Crystal Spider', hp: 28, color: '#5ab8c9', shape: 'spider',
    intents: [
      { kind: 'attack', value: 8, weight: 2 },
      { kind: 'debuff', value: 2, vuln: true, weight: 2 },
      { kind: 'block', value: 7, weight: 1 },
    ],
  },
  'deep-wisp': {
    id: 'deep-wisp', name: 'Deep Wisp', hp: 14, color: '#a8e0d8', shape: 'wisp',
    intents: [
      { kind: 'attack', value: 3, hits: 3, weight: 2 },
      { kind: 'attack', value: 6, weight: 2 },
      { kind: 'sleep', value: 0, weight: 1 },
    ],
  },
  'stone-golem': {
    id: 'stone-golem', name: 'Stone Golem', hp: 50, color: '#9a9a9a', shape: 'golem', elite: true,
    intents: [
      { kind: 'attack', value: 12, weight: 2 },
      { kind: 'block', value: 12, weight: 1 },
      { kind: 'attack', value: 8, weight: 1 },
      { kind: 'buff', value: 3, weight: 1 },
    ],
  },
  'ember-warden': {
    id: 'ember-warden', name: 'Warden of Embers', hp: 56, color: '#e08a2a', shape: 'warden', elite: true,
    intents: [
      { kind: 'burn', value: 9, burn: 3, weight: 2 },
      { kind: 'attack', value: 11, weight: 2 },
      { kind: 'block', value: 10, weight: 1 },
    ],
  },
  'hollow-king': {
    id: 'hollow-king', name: 'The Hollow King', hp: 88, color: '#c94a6a', shape: 'king', boss: true,
    intents: [
      { kind: 'attack', value: 14, weight: 2 },
      { kind: 'burn', value: 10, burn: 3, weight: 2 },
      { kind: 'debuff', value: 2, vuln: true, weight: 1 },
      { kind: 'block', value: 14, weight: 1 },
    ],
  },
};

export const NORMAL_IDS = Object.keys(ENEMIES).filter((id) => !ENEMIES[id].elite && !ENEMIES[id].boss);
export const ELITE_IDS = Object.keys(ENEMIES).filter((id) => ENEMIES[id].elite);
export const BOSS_ID = 'hollow-king';

function pickOne(ids) {
  return ENEMIES[ids[(Math.random() * ids.length) | 0]];
}

// Encounter builder: early floors 1 enemy, later floors 2; elites/boss fixed.
export function buildEncounter(floor, kind) {
  if (kind === 'boss') return [structuredClone(ENEMIES[BOSS_ID])];
  if (kind === 'elite') return [structuredClone(pickOne(ELITE_IDS))];
  const count = floor >= 5 && Math.random() < 0.6 ? 2 : 1;
  const bag = [...NORMAL_IDS];
  const out = [];
  for (let i = 0; i < count; i++) {
    const j = (Math.random() * bag.length) | 0;
    out.push(structuredClone(ENEMIES[bag.splice(j, 1)[0]]));
  }
  return out;
}

// Roll one intent from the enemy's weighted table, avoiding repeats.
export function rollIntent(enemy) {
  const table = enemy.intents;
  let total = 0;
  for (const it of table) total += it.weight;
  let r = Math.random() * total;
  let picked = table[0];
  for (const it of table) {
    r -= it.weight;
    if (r <= 0) { picked = it; break; }
  }
  // Avoid repeating the same intent kind twice in a row when there is a choice.
  if (enemy.lastIntentKind === picked.kind && table.length > 1) {
    const others = table.filter((it) => it.kind !== picked.kind);
    picked = others[(Math.random() * others.length) | 0];
  }
  enemy.lastIntentKind = picked.kind;
  return picked;
}
