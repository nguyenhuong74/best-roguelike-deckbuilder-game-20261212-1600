// state.js — the run's state: hero, deck, gold, relics, map progress, screen.
// One clear job: hold and mutate the run state, nothing about drawing or input.
import { buildStarterDeck } from './cards.js';
import { generateMap } from './map.js';

export const SCREENS = {
  TITLE: 'title',
  MAP: 'map',
  COMBAT: 'combat',
  REWARD: 'reward',
  REST: 'rest',
  SHOP: 'shop',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
  DECK: 'deck',
};

export function newRun() {
  return {
    screen: SCREENS.TITLE,
    floor: 0,
    maxFloor: 11,
    hero: {
      name: 'Wren, Lantern Keeper',
      maxHp: 72,
      hp: 72,
      gold: 45,
      block: 0,
      strength: 0,
      energy: 3,
      energyMax: 3,
    },
    deck: buildStarterDeck(),
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    hand: [],
    relics: ['lantern-charm'],
    map: generateMap(),
    mapNode: null,
    combat: null,
    rewardCards: [],
    rewardGold: 0,
    shopStock: null,
    bossBeaten: false,
    kills: 0,
    seed: (Math.random() * 1e9) | 0,
    muted: false,
    returnScreen: SCREENS.MAP,
    message: '',
  };
}

// Reset per-combat hero fields at the start of a fight.
export function startCombatState(run, enemies) {
  run.hero.block = 0;
  run.hero.strength = 0;
  run.hero.energy = run.hero.energyMax;
  run.drawPile = shuffle([...run.deck]);
  run.discardPile = [];
  run.exhaustPile = [];
  run.hand = [];
  run.combat = {
    enemies: enemies.map((e) => ({
      ...e,
      hp: e.hp,
      block: 0,
      vulnerable: 0,
      weak: 0,
      burn: 0,
      intent: null,
      intentValue: 0,
      alive: true,
    })),
    turn: 1,
    cardsPlayed: 0,
    log: [],
    floaters: [],
    selectedCard: -1,
    enemyTurn: false,
  };
  run.screen = SCREENS.COMBAT;
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawCards(run, n) {
  for (let i = 0; i < n; i++) {
    if (run.drawPile.length === 0) {
      if (run.discardPile.length === 0) break;
      run.drawPile = shuffle(run.discardPile);
      run.discardPile = [];
    }
    run.hand.push(run.drawPile.pop());
  }
}

export function discardHand(run) {
  run.discardPile.push(...run.hand);
  run.hand = [];
}
