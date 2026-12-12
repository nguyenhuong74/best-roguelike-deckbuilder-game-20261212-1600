// combat.js — turn-based combat: playing cards, enemy intents, damage, rewards.
// One clear job: combat rules. Rendering lives in render.js, state in state.js.
import { cardDef, effectiveDef, rollRewardCards, rollShopCards, rollShopRelic } from './cards.js';
import { buildEncounter, rollIntent } from './enemies.js';
import { drawCards, discardHand, startCombatState, SCREENS } from './state.js';
import { advanceMap } from './map.js';
import { sfx } from './audio.js';

export function enterNode(run, node) {
  run.mapNode = node;
  if (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss') {
    const enemies = buildEncounter(node.floor, node.kind);
    startCombatState(run, enemies);
    beginPlayerTurn(run, true);
  } else if (node.kind === 'rest') {
    run.screen = SCREENS.REST;
  } else if (node.kind === 'shop') {
    run.shopStock = { cards: rollShopCards(), relic: rollShopRelic(run.relics) };
    run.screen = SCREENS.SHOP;
  }
}

export function beginPlayerTurn(run, firstTurn = false) {
  const c = run.combat;
  c.enemyTurn = false;
  run.hero.block = 0;
  run.hero.energy = run.hero.energyMax;
  // Burn on the hero ticks at the start of the hero's turn, ignoring block.
  if ((c.heroBurn || 0) > 0) {
    run.hero.hp -= c.heroBurn;
    addFloater(run, null, `Burn -${c.heroBurn}`, '#ff8c42');
    c.heroBurn = Math.max(0, c.heroBurn - 1);
    if (run.hero.hp <= 0) { run.hero.hp = 0; run.screen = SCREENS.DEFEAT; return; }
  }
  if (firstTurn && run.relics.includes('lantern-charm')) run.hero.energy += 1;
  if (run.relics.includes('lucky-coal')) run.hero.block += 6;
  // Powers that grant block at turn start.
  for (const id of run.combat.powers || []) {
    const def = cardDef(id);
    if (def && def.turnBlock) run.hero.block += def.turnBlock;
  }
  if (!run.combat.powers) run.combat.powers = [];
  drawCards(run, 5);
  rollAllIntents(run);
  if (firstTurn) sfx('fight');
}

// Roll fresh intents for every living enemy.
export function rollAllIntents(run) {
  for (const e of run.combat.enemies) {
    if (!e.alive) continue;
    const intent = rollIntent(e);
    e.intent = intent.kind;
    e.intentValue = intent.value || 0;
    e.intentHits = intent.hits || 1;
    e.intentBurn = intent.burn || 0;
    e.intentWeak = !!intent.weak;
    e.intentVuln = !!intent.vuln;
  }
}

function dealDamageToEnemy(run, enemy, raw, pierce = false) {
  let dmg = raw + run.hero.strength;
  if (enemy.vulnerable > 0) dmg = Math.ceil(dmg * 1.5);
  if (dmg < 0) dmg = 0;
  let blocked = 0;
  if (!pierce && enemy.block > 0) {
    blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
  }
  enemy.hp -= dmg;
  addFloater(run, enemy, `-${dmg}`, '#ffd166');
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    run.kills += 1;
    addFloater(run, enemy, 'DEFEATED', '#ff6b6b');
    sfx('kill');
  }
  return dmg;
}

function damageHero(run, raw) {
  let dmg = raw;
  if (run.combat.heroWeak > 0) dmg = Math.ceil(dmg * 0.75);
  if (run.combat.heroVuln > 0) dmg = Math.ceil(dmg * 1.5);
  if (dmg < 0) dmg = 0;
  let blocked = 0;
  if (run.hero.block > 0) {
    blocked = Math.min(run.hero.block, dmg);
    run.hero.block -= blocked;
    dmg -= blocked;
  }
  run.hero.hp -= dmg;
  addFloater(run, null, `-${dmg}`, '#ff6b6b');
  return dmg;
}

function addFloater(run, enemy, text, color) {
  run.combat.floaters.push({ enemy, text, color, life: 1.0 });
}

export function playCard(run, handIndex, targetIndex = 0) {
  const c = run.combat;
  if (!c || c.enemyTurn) return false;
  const entry = run.hand[handIndex];
  if (entry === undefined) return false;
  const def = effectiveDef(entry);
  if (!def) return false;
  if (def.cost > run.hero.energy) {
    run.message = 'Not enough energy!';
    sfx('error');
    return false;
  }
  const target = c.enemies[targetIndex] && c.enemies[targetIndex].alive
    ? c.enemies[targetIndex]
    : c.enemies.find((e) => e.alive);
  run.hero.energy -= def.cost;
  run.hand.splice(handIndex, 1);
  c.cardsPlayed += 1;
  if (def.type === 'power') {
    if (!c.powers) c.powers = [];
    c.powers.push(entry.id);
    if (def.strength) run.hero.strength += def.strength;
    if (def.turnBlock) run.hero.block += def.turnBlock;
    run.exhaustPile.push(entry);
    sfx('power');
  } else {
    if (def.dmg) {
      const hits = def.hits || 1;
      const targets = def.all ? c.enemies.filter((e) => e.alive) : [target];
      // Ember Shard relic: the first attack of a combat deals +4 damage.
      let bonus = 0;
      if (run.relics.includes('ember-shard') && !c.shardUsed) { bonus = 4; c.shardUsed = true; }
      for (const t of targets) {
        for (let h = 0; h < hits; h++) dealDamageToEnemy(run, t, def.dmg + bonus, def.pierce);
        if (def.burn) { t.burn += def.burn; addFloater(run, t, `Burn ${def.burn}`, '#ff8c42'); }
        if (def.vuln) { t.vulnerable += def.vuln; addFloater(run, t, `Vuln ${def.vuln}`, '#c77dff'); }
      }
      sfx('hit');
    }
    if (def.block) { run.hero.block += def.block; sfx('block'); }
    if (def.draw) drawCards(run, def.draw);
    if (def.energy) run.hero.energy += def.energy;
    if (def.heal) run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + def.heal);
    if (def.weak) {
      for (const t of (def.all ? c.enemies.filter((e) => e.alive) : [target])) t.weak += def.weak;
    }
    if (def.exhaust) run.exhaustPile.push(entry);
    else run.discardPile.push(entry);
  }
  c.selectedCard = -1;
  if (c.enemies.every((e) => !e.alive)) {
    winFight(run);
  }
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.enemyTurn) return;
  c.enemyTurn = true;
  c.selectedCard = -1;
  discardHand(run);
  // Burn ticks on enemies, then each living enemy acts on its shown intent.
  for (const e of c.enemies) {
    if (!e.alive) continue;
    if (e.burn > 0) {
      e.hp -= e.burn;
      addFloater(run, e, `Burn -${e.burn}`, '#ff8c42');
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.hp = 0; e.alive = false; run.kills += 1; }
    }
  }
  if (c.enemies.every((e) => !e.alive)) { winFight(run); return; }
  for (const e of c.enemies) {
    if (!e.alive) continue;
    actIntent(run, e);
    if (run.hero.hp <= 0) { run.hero.hp = 0; run.screen = SCREENS.DEFEAT; return; }
  }
  // Debuffs tick down at end of the enemy turn.
  for (const e of c.enemies) {
    e.vulnerable = Math.max(0, e.vulnerable - 1);
    e.weak = Math.max(0, e.weak - 1);
  }
  c.heroWeak = Math.max(0, (c.heroWeak || 0) - 1);
  c.turn += 1;
  beginPlayerTurn(run);
}

function actIntent(run, e) {
  const hits = e.intentHits || 1;
  switch (e.intent) {
    case 'attack': {
      let dmg = e.intentValue + (e.strength || 0);
      if (e.weak > 0) dmg = Math.ceil(dmg * 0.75);
      for (let i = 0; i < hits; i++) damageHero(run, dmg);
      sfx('hurt');
      break;
    }
    case 'burn': {
      let dmg = e.intentValue + (e.strength || 0);
      for (let i = 0; i < hits; i++) damageHero(run, dmg);
      run.combat.heroBurn = (run.combat.heroBurn || 0) + e.intentBurn;
      addFloater(run, null, `Burn ${e.intentBurn}`, '#ff8c42');
      break;
    }
    case 'block':
      e.block += e.intentValue;
      addFloater(run, e, `+${e.intentValue} Block`, '#7bd8ff');
      break;
    case 'buff':
      e.strength = (e.strength || 0) + e.intentValue;
      addFloater(run, e, `+${e.intentValue} Str`, '#ffd166');
      break;
    case 'debuff':
      if (e.intentWeak) { run.combat.heroWeak = (run.combat.heroWeak || 0) + 2; addFloater(run, null, 'Weak!', '#c77dff'); }
      if (e.intentVuln) { run.combat.heroVuln = (run.combat.heroVuln || 0) + 2; addFloater(run, null, 'Vulnerable!', '#c77dff'); }
      break;
    case 'sleep':
      addFloater(run, e, 'zzz', '#a8a8a8');
      break;
  }
}

function winFight(run) {
  const node = run.mapNode;
  const isBoss = node && node.kind === 'boss';
  const gold = isBoss ? 0 : 15 + ((Math.random() * 20) | 0) + (node && node.kind === 'elite' ? 25 : 0);
  run.hero.gold += gold;
  run.rewardGold = gold;
  run.rewardCards = isBoss ? [] : rollRewardCards();
  advanceMap(run.map, node.id);
  if (isBoss) {
    run.bossBeaten = true;
    run.screen = SCREENS.VICTORY;
    sfx('victory');
  } else {
    run.screen = SCREENS.REWARD;
    sfx('reward');
  }
  run.combat = null;
}

export function chooseRewardCard(run, cardId) {
  if (cardId) run.deck.push({ id: cardId, up: 0 });
  run.rewardCards = [];
  run.screen = SCREENS.MAP;
}
