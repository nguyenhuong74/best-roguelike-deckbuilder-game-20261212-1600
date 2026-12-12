// input.js — mouse clicks and keyboard, routed to game actions by hotspot.
// One clear job: translate clicks/keys into run mutations via combat.js and state.
import { hotspots } from './render.js';
import { playCard, endTurn, chooseRewardCard, enterNode } from './combat.js';
import { newRun, SCREENS } from './state.js';
import { advanceMap } from './map.js';
import { cardDef } from './cards.js';
import { sfx, setMuted } from './audio.js';

export function attachInput(canvas, runRef) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handleClick(runRef.run, x, y);
  });
  window.addEventListener('keydown', (ev) => {
    handleKey(runRef, ev);
  });
}

function hit(x, y) {
  for (let i = hotspots.length - 1; i >= 0; i--) {
    const h = hotspots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function handleClick(run, x, y) {
  const h = hit(x, y);
  if (!h) {
    // Clicking an enemy while a card is selected plays that card on it.
    if (run.screen === SCREENS.COMBAT && run.combat && run.combat.selectedCard >= 0) {
      // Enemy hotspots carry the enemy object; fall through to enemy action.
    }
    return;
  }
  const c = run.combat;
  switch (h.action) {
    case 'start':
      run.screen = SCREENS.MAP;
      sfx('click');
      break;
    case 'deck':
      run.returnScreen = run.screen;
      run.screen = SCREENS.DECK;
      sfx('click');
      break;
    case 'close-deck':
      run.screen = run.returnScreen || SCREENS.MAP;
      sfx('click');
      break;
    case 'mute':
      run.muted = !run.muted;
      setMuted(run.muted);
      break;
    case 'node':
      sfx('click');
      enterNode(run, h.data);
      break;
    case 'card': {
      if (!c || c.enemyTurn) break;
      if (c.selectedCard === h.data) {
        // Second click on the same card: play it on the first living enemy.
        const idx = c.enemies.findIndex((e) => e.alive);
        playCard(run, h.data, Math.max(0, idx));
      } else {
        c.selectedCard = h.data;
        sfx('click');
      }
      break;
    }
    case 'enemy': {
      if (!c || c.enemyTurn) break;
      const idx = c.enemies.indexOf(h.data);
      if (c.selectedCard >= 0 && idx >= 0) playCard(run, c.selectedCard, idx);
      break;
    }
    case 'end-turn':
      sfx('endturn');
      endTurn(run);
      break;
    case 'reward':
      chooseRewardCard(run, h.data);
      sfx('coin');
      break;
    case 'rest-heal': {
      const heal = Math.round(run.hero.maxHp * 0.3);
      run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + heal);
      advanceMap(run.map, run.mapNode.id);
      run.screen = SCREENS.MAP;
      sfx('reward');
      break;
    }
    case 'rest-upgrade': {
      // Upgrade one random card instance: +1 upgrade level on that copy only.
      const i = (Math.random() * run.deck.length) | 0;
      run.deck[i].up = (run.deck[i].up || 0) + 1;
      advanceMap(run.map, run.mapNode.id);
      run.screen = SCREENS.MAP;
      sfx('power');
      break;
    }
    case 'buy-card': {
      const item = run.shopStock.cards[h.data];
      if (item && !item.sold && run.hero.gold >= item.price) {
        run.hero.gold -= item.price;
        run.deck.push({ id: item.id, up: 0 });
        item.sold = true;
        sfx('coin');
      } else sfx('error');
      break;
    }
    case 'buy-relic': {
      const r = run.shopStock.relic;
      if (r && run.hero.gold >= r.price) {
        run.hero.gold -= r.price;
        run.relics.push(r.id);
        if (r.id === 'stone-charm') {
          run.hero.maxHp += 8;
          run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + 8);
        }
        run.shopStock.relic = null;
        sfx('coin');
      } else sfx('error');
      break;
    }
    case 'remove-card': {
      if (run.hero.gold >= 60 && run.deck.length > 5) {
        // Remove the cheapest (weakest) card in the deck.
        let worst = 0;
        for (let i = 1; i < run.deck.length; i++) {
          if (cardDef(run.deck[i].id).cost < cardDef(run.deck[worst].id).cost) worst = i;
        }
        run.deck.splice(worst, 1);
        run.hero.gold -= 60;
        sfx('coin');
      } else sfx('error');
      break;
    }
    case 'leave-shop':
      advanceMap(run.map, run.mapNode.id);
      run.screen = SCREENS.MAP;
      sfx('click');
      break;
    case 'restart': {
      const fresh = newRun();
      Object.assign(run, fresh);
      sfx('click');
      break;
    }
  }
}

function handleKey(runRef, ev) {
  const run = runRef.run;
  if (ev.key === 'Escape') {
    if (run.screen === SCREENS.DECK) run.screen = run.returnScreen || SCREENS.MAP;
    else if (run.screen !== SCREENS.TITLE) {
      run.returnScreen = run.screen;
      run.screen = SCREENS.DECK;
    }
    return;
  }
  if (run.screen === SCREENS.TITLE && (ev.key === 'Enter' || ev.key === ' ')) {
    run.screen = SCREENS.MAP;
    return;
  }
  if (run.screen === SCREENS.COMBAT && run.combat && !run.combat.enemyTurn) {
    if (ev.key >= '1' && ev.key <= '7') {
      const i = Number(ev.key) - 1;
      if (i < run.hand.length) {
        if (run.combat.selectedCard === i) {
          const idx = run.combat.enemies.findIndex((e) => e.alive);
          playCard(run, i, Math.max(0, idx));
        } else {
          run.combat.selectedCard = i;
          sfx('click');
        }
      }
    } else if (ev.key === ' ' || ev.key.toLowerCase() === 'e') {
      ev.preventDefault();
      sfx('endturn');
      endTurn(run);
    }
  }
  if ((run.screen === SCREENS.VICTORY || run.screen === SCREENS.DEFEAT) && ev.key === 'Enter') {
    const fresh = newRun();
    Object.assign(run, fresh);
  }
}
