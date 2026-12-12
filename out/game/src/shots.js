// shots.js — deterministic screenshot states via ?shot= queries.
// One clear job: put the run into a fixed, photogenic state for each screenshot.
import { newRun, SCREENS } from './state.js';
import { buildEncounter } from './enemies.js';
import { startCombatState } from './state.js';
import { rollAllIntents } from './combat.js';

// Deterministic-ish: fixed seed so the map and hands look the same every run.
export function applyShot(run, params) {
  const shot = params.get('shot') || 'cover';
  const seed = Number(params.get('seed') || '7');
  // Seed Math.random deterministically for the shot states.
  let s = seed * 9301 + 49297;
  Math.random = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  run.seed = seed;

  if (shot === 'map') {
    run.screen = SCREENS.MAP;
    return;
  }
  if (shot === 'reward') {
    run.screen = SCREENS.REWARD;
    run.rewardGold = 32;
    run.rewardCards = ['wildfire', 'ember-heart', 'triple-ember'];
    run.hero.hp = 54;
    run.hero.gold = 132;
    return;
  }
  if (shot === 'boss') {
    run.floor = 11;
    const node = { id: '11-1', floor: 11, col: 1, kind: 'boss' };
    run.mapNode = node;
    const enemies = buildEncounter(11, 'boss');
    startCombatState(run, enemies);
    // Boss mid-fight: some damage already dealt, hero hurt, a strong hand.
    run.combat.enemies[0].hp = 61;
    run.combat.enemies[0].block = 6;
    run.hero.hp = 41;
    run.hero.block = 8;
    run.hero.strength = 2;
    run.hand = [
      { id: 'wildfire', up: 0 }, { id: 'ember-slash', up: 1 },
      { id: 'stone-wall', up: 0 }, { id: 'cinder-burst', up: 0 },
      { id: 'kindle', up: 0 },
    ];
    run.drawPile = [{ id: 'spark-strike', up: 0 }, { id: 'guard-stance', up: 0 }];
    run.combat.turn = 3;
    run.combat.enemies[0].intent = 'attack';
    run.combat.enemies[0].intentValue = 14;
    run.combat.enemies[0].intentHits = 1;
    run.combat.enemies[0].vulnerable = 1;
    run.combat.enemies[0].burn = 2;
    return;
  }
  // Default: cover — combat mid-turn on floor 1 with a full hand and clear intents.
  const node = { id: '0-1', floor: 0, col: 1, kind: 'combat' };
  run.mapNode = node;
  const enemies = buildEncounter(0, 'combat');
  startCombatState(run, enemies);
  rollAllIntents(run);
  run.combat.enemies[0].hp = Math.max(6, run.combat.enemies[0].hp - 4);
  run.hero.hp = 66;
  run.hand = [
    { id: 'spark-strike', up: 0 }, { id: 'ember-slash', up: 0 },
    { id: 'guard-stance', up: 0 }, { id: 'twin-sparks', up: 0 },
    { id: 'lantern-glow', up: 0 },
  ];
  run.drawPile = [{ id: 'spark-strike', up: 0 }, { id: 'guard-stance', up: 0 }];
  run.combat.turn = 2;
  run.combat.selectedCard = 1;
}
