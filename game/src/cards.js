// cards.js — every card in Emberdeep Delve: definitions, starter deck, rewards.
// One clear job: the card pool. Combat logic lives in combat.js, drawing in render.js.

// Card shape: { id, name, type: 'attack'|'skill'|'power', cost, text, upgraded }
// Effects are resolved in combat.js by id; `apply` here is data only.
export const CARDS = {
  'spark-strike':   { id: 'spark-strike',   name: 'Spark Strike',   type: 'attack', cost: 1, dmg: 6,  text: 'Deal 6 damage.' },
  'ember-slash':    { id: 'ember-slash',    name: 'Ember Slash',    type: 'attack', cost: 2, dmg: 11, text: 'Deal 11 damage.' },
  'twin-sparks':    { id: 'twin-sparks',    name: 'Twin Sparks',    type: 'attack', cost: 1, dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  'lantern-swing':  { id: 'lantern-swing',  name: 'Lantern Swing',  type: 'attack', cost: 2, dmg: 14, text: 'Deal 14 damage.' },
  'cinder-burst':   { id: 'cinder-burst',   name: 'Cinder Burst',   type: 'attack', cost: 1, dmg: 5, burn: 3, text: 'Deal 5 damage. Apply 3 Burn.' },
  'flame-lash':     { id: 'flame-lash',     name: 'Flame Lash',     type: 'attack', cost: 2, dmg: 8, vuln: 2, text: 'Deal 8 damage. Apply 2 Vulnerable.' },
  'wildfire':       { id: 'wildfire',       name: 'Wildfire',       type: 'attack', cost: 3, dmg: 16, all: true, text: 'Deal 16 damage to ALL enemies.' },
  'quick-jab':      { id: 'quick-jab',      name: 'Quick Jab',      type: 'attack', cost: 0, dmg: 3, text: 'Deal 3 damage.' },
  'oil-splash':     { id: 'oil-splash',     name: 'Oil Splash',     type: 'attack', cost: 1, dmg: 3, vuln: 3, text: 'Deal 3 damage. Apply 3 Vulnerable.' },
  'gleam-pierce':   { id: 'gleam-pierce',   name: 'Gleam Pierce',   type: 'attack', cost: 1, dmg: 7, pierce: true, text: 'Deal 7 damage. Ignores Block.' },
  'triple-ember':   { id: 'triple-ember',   name: 'Triple Ember',   type: 'attack', cost: 2, dmg: 5, hits: 3, text: 'Deal 5 damage three times.' },
  'coal-toss':      { id: 'coal-toss',      name: 'Coal Toss',      type: 'attack', cost: 1, dmg: 9, draw: 1, text: 'Deal 9 damage. Draw 1 card.' },
  'guard-stance':   { id: 'guard-stance',   name: 'Guard Stance',   type: 'skill', cost: 1, block: 5, text: 'Gain 5 Block.' },
  'stone-wall':     { id: 'stone-wall',     name: 'Stone Wall',     type: 'skill', cost: 2, block: 11, text: 'Gain 11 Block.' },
  'lantern-glow':   { id: 'lantern-glow',   name: 'Lantern Glow',   type: 'skill', cost: 1, block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.' },
  'dodge-roll':     { id: 'dodge-roll',     name: 'Dodge Roll',     type: 'skill', cost: 1, block: 6, draw: 1, text: 'Gain 6 Block. Draw 1 card.' },
  'focus-flame':    { id: 'focus-flame',    name: 'Focus Flame',    type: 'skill', cost: 1, draw: 2, text: 'Draw 2 cards.' },
  'kindle':         { id: 'kindle',         name: 'Kindle',         type: 'skill', cost: 0, energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  'mend-wounds':    { id: 'mend-wounds',    name: 'Mend Wounds',    type: 'skill', cost: 1, heal: 5, text: 'Heal 5 HP.' },
  'smoke-veil':     { id: 'smoke-veil',     name: 'Smoke Veil',     type: 'skill', cost: 1, weak: 2, all: true, text: 'Apply 2 Weak to ALL enemies.' },
  'ember-heart':    { id: 'ember-heart',    name: 'Ember Heart',    type: 'power', cost: 2, strength: 2, text: 'Gain 2 Strength.' },
  'iron-lantern':   { id: 'iron-lantern',   name: 'Iron Lantern',   type: 'power', cost: 2, turnBlock: 5, text: 'At turn start, gain 5 Block.' },
  'sharp-wick':     { id: 'sharp-wick',     name: 'Sharp Wick',     type: 'power', cost: 1, strength: 1, text: 'Gain 1 Strength.' },
  'coal-ward':      { id: 'coal-ward',      name: 'Coal Ward',      type: 'power', cost: 1, turnBlock: 3, text: 'At turn start, gain 3 Block.' },
};

export const CARD_IDS = Object.keys(CARDS);

export function cardDef(id) {
  return CARDS[id];
}

// Deck entries are per-instance objects {id, up} so an upgrade buffs one copy only.
// effectiveDef returns the card's numbers with its upgrade bonus applied.
export function effectiveDef(entry) {
  const base = CARDS[entry.id];
  if (!base) return null;
  if (!entry.up) return base;
  const def = { ...base };
  if (def.dmg) def.dmg += 3 * entry.up;
  if (def.block) def.block += 3 * entry.up;
  if (def.strength) def.strength += entry.up;
  if (def.heal) def.heal += 2 * entry.up;
  def.name = base.name + '+'.repeat(entry.up);
  // Keep the card text honest about the upgraded numbers.
  if (def.dmg !== base.dmg) def.text = def.text.replace(`Deal ${base.dmg}`, `Deal ${def.dmg}`);
  if (def.block !== base.block) def.text = def.text.replace(`Gain ${base.block} Block`, `Gain ${def.block} Block`);
  if (def.heal !== base.heal) def.text = def.text.replace(`Heal ${base.heal}`, `Heal ${def.heal}`);
  return def;
}

// Starter deck: 5 attacks, 4 skills, 1 power — enough to fight, weak enough to grow.
export function buildStarterDeck() {
  return [
    'spark-strike', 'spark-strike', 'spark-strike', 'spark-strike',
    'ember-slash', 'ember-slash',
    'guard-stance', 'guard-stance', 'guard-stance', 'guard-stance',
    'lantern-glow',
  ].map((id) => ({ id, up: 0 }));
}

// Three random reward cards, weighted away from powers so rewards feel fair.
export function rollRewardCards() {
  const pool = CARD_IDS.filter((id) => !buildStarterDeck().includes(id) || Math.random() < 0.5);
  const picks = [];
  const bag = [...pool];
  while (picks.length < 3 && bag.length > 0) {
    const i = (Math.random() * bag.length) | 0;
    picks.push(bag.splice(i, 1)[0]);
  }
  return picks;
}

// Shop stock: 3 cards with prices by rarity (power costs most).
export function rollShopCards() {
  const bag = [...CARD_IDS];
  const stock = [];
  for (let i = 0; i < 3; i++) {
    const j = (Math.random() * bag.length) | 0;
    const id = bag.splice(j, 1)[0];
    const def = CARDS[id];
    const price = def.type === 'power' ? 75 : def.cost >= 2 ? 60 : 45;
    stock.push({ id, price, sold: false });
  }
  return stock;
}

export const RELICS = {
  'lantern-charm': { id: 'lantern-charm', name: 'Lantern Charm', text: 'First turn of combat: +1 Energy.', price: 0 },
  'stone-charm':   { id: 'stone-charm',   name: 'Stone Charm',   text: 'Max HP +8. Heal 8 HP.', price: 90 },
  'lucky-coal':    { id: 'lucky-coal',    name: 'Lucky Coal',    text: 'Start each combat with 6 Block.', price: 80 },
  'ember-shard':   { id: 'ember-shard',   name: 'Ember Shard',   text: 'First attack each combat deals +4 damage.', price: 85 },
};

export function rollShopRelic(owned) {
  const ids = Object.keys(RELICS).filter((id) => !owned.includes(id));
  if (ids.length === 0) return null;
  const id = ids[(Math.random() * ids.length) | 0];
  return { ...RELICS[id] };
}
