// render.js — all canvas drawing: title, map, combat, reward, rest, shop, end screens.
// One clear job: turn run state into pixels. It also publishes `hotspots` for input.js.
import { cardDef, effectiveDef, RELICS } from './cards.js';
import { KIND_ICON, KIND_LABEL } from './map.js';
import { SCREENS } from './state.js';

export const W = 1280;
export const H = 800;
export const hotspots = []; // {x,y,w,h,action,data} rebuilt every frame

const C = {
  bg: '#171310', panel: '#241d18', panel2: '#2e251e', gold: '#ffd166',
  hp: '#e05252', hpBg: '#3a2222', block: '#7bd8ff', text: '#f2e8d8',
  dim: '#b8a88f', cardBg: '#f7ead0', cardInk: '#2a2118', attack: '#c94f3d',
  skill: '#3d7ac9', power: '#8a5fc9', energy: '#4fc3f7', enemy: '#3a2a20',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function wrapText(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
}

export function draw(ctx, run) {
  hotspots.length = 0;
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  drawEmbers(ctx, run);
  switch (run.screen) {
    case SCREENS.TITLE: drawTitle(ctx, run); break;
    case SCREENS.MAP: drawMap(ctx, run); break;
    case SCREENS.COMBAT: drawCombat(ctx, run); break;
    case SCREENS.REWARD: drawReward(ctx, run); break;
    case SCREENS.REST: drawRest(ctx, run); break;
    case SCREENS.SHOP: drawShop(ctx, run); break;
    case SCREENS.VICTORY: drawEnd(ctx, run, true); break;
    case SCREENS.DEFEAT: drawEnd(ctx, run, false); break;
    case SCREENS.DECK: drawDeck(ctx, run); break;
  }
  if (run.screen !== SCREENS.TITLE) drawTopBar(ctx, run);
  if (run.message) {
    text(ctx, run.message, W / 2, 44, 18, '#ff9a7a');
  }
  // Floating damage numbers.
  if (run.combat) {
    for (const f of run.combat.floaters) {
      const pos = floaterPos(run, f);
      ctx.globalAlpha = Math.max(0, f.life);
      text(ctx, f.text, pos.x, pos.y, 22, f.color);
      ctx.globalAlpha = 1;
    }
  }
}

function floaterPos(run, f) {
  if (f.enemy) {
    const idx = run.combat.enemies.indexOf(f.enemy);
    const x = enemyX(run.combat.enemies.length, idx);
    return { x, y: 300 - (1 - f.life) * 60 };
  }
  return { x: 240, y: 560 - (1 - f.life) * 60 };
}

function drawEmbers(ctx, run) {
  // Slow drifting ember dots, seeded by the run so screenshots are stable-ish.
  const n = 26;
  const t = Date.now() / 1000;
  for (let i = 0; i < n; i++) {
    const sx = ((i * 197.3 + run.seed % 1000) % W);
    const sy = (H - ((t * 12 + i * 61.7) % (H + 40))) % H;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t + i);
    ctx.fillStyle = i % 3 === 0 ? '#ff8c42' : '#ffd166';
    ctx.beginPath();
    ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawTopBar(ctx, run) {
  const h = run.hero;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, 64);
  text(ctx, 'EMBERDEEP DELVE', 16, 32, 18, C.gold, 'left');
  // HP bar
  ctx.fillStyle = C.hpBg;
  rr(ctx, 240, 20, 220, 24, 6); ctx.fill();
  ctx.fillStyle = C.hp;
  const w = Math.max(0, 220 * (h.hp / h.maxHp));
  if (w > 0) { rr(ctx, 240, 20, w, 24, 6); ctx.fill(); }
  text(ctx, `${h.hp} / ${h.maxHp} HP`, 350, 32, 15, '#fff');
  if (h.block > 0) text(ctx, `🛡 ${h.block}`, 480, 32, 16, C.block, 'left');
  if (h.strength > 0) text(ctx, `⚔ +${h.strength}`, 540, 32, 16, '#ff9a7a', 'left');
  text(ctx, `🪙 ${h.gold}`, 700, 32, 17, C.gold, 'left');
  text(ctx, `Floor ${run.floor + 1} / 12`, 830, 32, 16, C.dim, 'left');
  text(ctx, `Deck: ${run.deck.length} cards`, 960, 32, 16, C.dim, 'left');
  hotspots.push({ x: 940, y: 8, w: 160, h: 48, action: 'deck' });
  const relicNames = run.relics.map((id) => RELICS[id].name).join(' · ');
  text(ctx, relicNames, 1160, 32, 13, C.dim, 'right');
  hotspots.push({ x: 1210, y: 8, w: 60, h: 48, action: 'mute' });
  text(ctx, run.muted ? '🔇' : '🔊', 1240, 32, 18, C.dim);
}

function drawTitle(ctx, run) {
  text(ctx, 'EMBERDEEP', W / 2, 250, 84, C.gold);
  text(ctx, 'DELVE', W / 2, 340, 84, '#ff8c42');
  text(ctx, 'A roguelike deckbuilder in the lantern-lit deep', W / 2, 420, 22, C.text);
  text(ctx, 'Build a deck. Fight the deep. Slay the Hollow King.', W / 2, 452, 18, C.dim);
  ctx.fillStyle = C.panel2;
  rr(ctx, W / 2 - 160, 510, 320, 64, 12); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 160, 510, 320, 64, 12); ctx.stroke();
  text(ctx, '▶  BEGIN THE DELVE', W / 2, 542, 24, C.gold);
  hotspots.push({ x: W / 2 - 160, y: 510, w: 320, h: 64, action: 'start' });
  text(ctx, 'Mouse + keys 1-7 play cards · Space ends turn · Esc views deck', W / 2, 630, 15, C.dim);
  text(ctx, '72 HP · 3 Energy · 11-card starter deck · 12 floors to the boss', W / 2, 658, 15, C.dim);
}

function enemyX(count, idx) {
  const cx = W / 2;
  if (count === 1) return cx;
  return cx + (idx - 0.5) * 340;
}

function drawCombat(ctx, run) {
  const c = run.combat;
  // Enemies
  c.enemies.forEach((e, i) => {
    if (!e.alive) return;
    const x = enemyX(c.enemies.length, i);
    drawEnemy(ctx, e, x, 240);
  });
  // Hero (bottom left)
  drawHero(ctx, run, 130, 560);
  // Energy orb
  ctx.fillStyle = '#12324a';
  ctx.beginPath(); ctx.arc(120, 700, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.energy; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(120, 700, 42, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${run.hero.energy}`, 120, 700, 30, C.energy);
  text(ctx, 'ENERGY', 120, 752, 12, C.dim);
  // End Turn button
  const et = { x: 1080, y: 680, w: 160, h: 56 };
  ctx.fillStyle = c.enemyTurn ? '#3a3a3a' : '#7a3a1a';
  rr(ctx, et.x, et.y, et.w, et.h, 10); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, et.x, et.y, et.w, et.h, 10); ctx.stroke();
  text(ctx, c.enemyTurn ? 'ENEMY…' : 'END TURN', et.x + 80, et.y + 28, 18, C.text);
  hotspots.push({ ...et, action: 'end-turn' });
  // Piles + turn indicator (right side, clear of the enemy intent bubble).
  text(ctx, `Turn ${c.turn}`, 1080, 596, 15, C.dim, 'left');
  text(ctx, `Draw ${run.drawPile.length}`, 1080, 620, 15, C.dim, 'left');
  text(ctx, `Discard ${run.discardPile.length}`, 1080, 644, 15, C.dim, 'left');
  // Hand
  const n = run.hand.length;
  const cardW = 150, cardH = 196, gap = 10;
  const totalW = n * cardW + (n - 1) * gap;
  const startX = (W - totalW) / 2;
  run.hand.forEach((entry, i) => {
    const x = startX + i * (cardW + gap);
    const y = 588 + (c.selectedCard === i ? -26 : 0);
    drawCard(ctx, entry, x, y, cardW, cardH, c.selectedCard === i);
    hotspots.push({ x, y, w: cardW, h: cardH, action: 'card', data: i });
  });
}

export function drawCard(ctx, entry, x, y, w, h, selected) {
  // Accepts a deck entry {id, up} or a bare card id (reward/shop previews).
  const def = typeof entry === 'string'
    ? cardDef(entry)
    : effectiveDef(entry);
  if (!def) return;
  const typeColor = def.type === 'attack' ? C.attack : def.type === 'skill' ? C.skill : C.power;
  ctx.fillStyle = selected ? '#fff3d0' : C.cardBg;
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = selected ? C.gold : typeColor;
  ctx.lineWidth = selected ? 4 : 2;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  // Cost orb
  ctx.fillStyle = '#12324a';
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.energy; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 17, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${def.cost}`, x + 22, y + 22, 18, '#fff');
  // Name + type
  text(ctx, def.name, x + w / 2, y + 52, 16, C.cardInk);
  ctx.fillStyle = typeColor;
  rr(ctx, x + w / 2 - 34, y + 66, 68, 18, 9); ctx.fill();
  text(ctx, def.type.toUpperCase(), x + w / 2, y + 75, 11, '#fff');
  // Art stripe
  ctx.fillStyle = typeColor;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(x + 10, y + 94, w - 20, 44);
  ctx.globalAlpha = 1;
  text(ctx, def.type === 'attack' ? '⚔' : def.type === 'skill' ? '🛡' : '✦', x + w / 2, y + 116, 26, typeColor);
  wrapText(ctx, def.text, x + w / 2, y + 158, w - 18, 13, C.cardInk, 17);
}

function drawEnemy(ctx, e, x, y) {
  // Intent bubble above the enemy
  const intent = intentLabel(e);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 70, y - 150, 140, 34, 17); ctx.fill();
  ctx.strokeStyle = '#888'; ctx.lineWidth = 1; rr(ctx, x - 70, y - 150, 140, 34, 17); ctx.stroke();
  text(ctx, intent, x, y - 133, 17, '#fff');
  // Body by shape
  ctx.fillStyle = e.color;
  drawShape(ctx, e.shape, x, y, e.boss ? 1.5 : 1);
  // HP bar
  const maxHp = ENEMY_MAX[e.id] || e.hp;
  ctx.fillStyle = '#222';
  rr(ctx, x - 60, y + 78, 120, 14, 7); ctx.fill();
  ctx.fillStyle = C.hp;
  const w = Math.max(0, 120 * (e.hp / maxHp));
  if (w > 0) { rr(ctx, x - 60, y + 78, w, 14, 7); ctx.fill(); }
  text(ctx, `${e.hp} / ${maxHp}`, x, y + 85, 12, '#fff');
  if (e.block > 0) text(ctx, `🛡 ${e.block}`, x, y + 108, 14, C.block);
  // Status
  const statuses = [];
  if (e.vulnerable > 0) statuses.push(`Vuln ${e.vulnerable}`);
  if (e.weak > 0) statuses.push(`Weak ${e.weak}`);
  if (e.burn > 0) statuses.push(`Burn ${e.burn}`);
  if (e.strength > 0) statuses.push(`Str +${e.strength}`);
  if (statuses.length) text(ctx, statuses.join(' · '), x, y + 128, 13, '#ff9a7a');
  text(ctx, e.name, x, y - 168, 18, C.text);
  hotspots.push({ x: x - 70, y: y - 90, w: 140, h: 180, action: 'enemy', data: e });
}

const ENEMY_MAX = {
  'cave-bat': 18, 'pebble-crab': 26, 'ember-imp': 16, 'mold-rat': 22,
  'crystal-spider': 28, 'deep-wisp': 14, 'stone-golem': 50, 'ember-warden': 56,
  'hollow-king': 88,
};

function intentLabel(e) {
  if (!e.intent) return '…';
  const v = e.intentValue;
  const hits = e.intentHits > 1 ? ` ×${e.intentHits}` : '';
  switch (e.intent) {
    case 'attack': return `⚔ Attack ${v}${hits}`;
    case 'burn': return `🔥 Attack ${v} +Burn`;
    case 'block': return `🛡 Block ${v}`;
    case 'buff': return `▲ Strength +${v}`;
    case 'debuff': return e.intentWeak ? '☁ Weak' : '✖ Vulnerable';
    case 'sleep': return '💤 Resting';
    default: return e.intent;
  }
}

function drawShape(ctx, shape, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  switch (shape) {
    case 'bat':
      ctx.moveTo(-46, -10); ctx.quadraticCurveTo(-60, -44, -20, -26);
      ctx.quadraticCurveTo(0, -40, 20, -26); ctx.quadraticCurveTo(60, -44, 46, -10);
      ctx.quadraticCurveTo(30, 26, 0, 34); ctx.quadraticCurveTo(-30, 26, -46, -10);
      break;
    case 'crab':
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.moveTo(-30, -20); ctx.arc(-42, -24, 12, 0, Math.PI * 2);
      ctx.moveTo(30, -20); ctx.arc(42, -24, 12, 0, Math.PI * 2);
      break;
    case 'imp':
      ctx.moveTo(-26, 30); ctx.lineTo(-30, -22); ctx.lineTo(-16, -34); ctx.lineTo(-8, -14);
      ctx.lineTo(8, -14); ctx.lineTo(16, -34); ctx.lineTo(30, -22); ctx.lineTo(26, 30);
      ctx.closePath();
      break;
    case 'rat':
      ctx.ellipse(0, 6, 34, 24, 0, 0, Math.PI * 2);
      ctx.moveTo(-20, -14); ctx.arc(-24, -22, 10, 0, Math.PI * 2);
      ctx.moveTo(20, -14); ctx.arc(24, -22, 10, 0, Math.PI * 2);
      break;
    case 'spider':
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(-18, i * 8); ctx.lineTo(-52, i * 14 - 8);
        ctx.moveTo(18, i * 8); ctx.lineTo(52, i * 14 - 8);
      }
      break;
    case 'wisp':
      ctx.moveTo(0, -44); ctx.quadraticCurveTo(28, -6, 18, 26);
      ctx.quadraticCurveTo(0, 38, -18, 26); ctx.quadraticCurveTo(-28, -6, 0, -44);
      break;
    case 'golem':
      ctx.rect(-30, -34, 60, 68);
      ctx.rect(-40, -20, 14, 40); ctx.rect(26, -20, 14, 40);
      break;
    case 'warden':
      ctx.moveTo(-30, 34); ctx.lineTo(-24, -20); ctx.lineTo(-34, -40); ctx.lineTo(-12, -26);
      ctx.lineTo(0, -44); ctx.lineTo(12, -26); ctx.lineTo(34, -40); ctx.lineTo(24, -20);
      ctx.lineTo(30, 34); ctx.closePath();
      break;
    case 'king':
      ctx.moveTo(-34, 34); ctx.lineTo(-28, -10); ctx.lineTo(-40, -34); ctx.lineTo(-16, -20);
      ctx.lineTo(0, -46); ctx.lineTo(16, -20); ctx.lineTo(40, -34); ctx.lineTo(28, -10);
      ctx.lineTo(34, 34); ctx.closePath();
      break;
    default:
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
  }
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-10, -4, 5, 0, Math.PI * 2); ctx.arc(10, -4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(-10, -4, 2.5, 0, Math.PI * 2); ctx.arc(10, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHero(ctx, run, x, y) {
  const h = run.hero;
  // Lantern keeper: hooded figure with a glowing lantern.
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 40); ctx.lineTo(x - 18, y - 30); ctx.lineTo(x + 18, y - 30); ctx.lineTo(x + 26, y + 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x + 34, y - 6, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff8c42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 34, y - 6, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.arc(x, y - 40, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x - 5, y - 42, 2.5, 0, Math.PI * 2); ctx.arc(x + 5, y - 42, 2.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, h.name, x, y + 62, 15, C.text);
  ctx.fillStyle = C.hpBg;
  rr(ctx, x - 60, y + 76, 120, 14, 7); ctx.fill();
  ctx.fillStyle = C.hp;
  const w = Math.max(0, 120 * (h.hp / h.maxHp));
  if (w > 0) { rr(ctx, x - 60, y + 76, w, 14, 7); ctx.fill(); }
  text(ctx, `${h.hp} / ${h.maxHp}`, x, y + 83, 12, '#fff');
  if (h.block > 0) text(ctx, `🛡 ${h.block}`, x, y + 106, 14, C.block);
}

function drawMap(ctx, run) {
  text(ctx, 'THE DELVE — choose your next room', W / 2, 100, 26, C.gold);
  text(ctx, 'Each floor offers a branching path. The Hollow King waits at the top.', W / 2, 132, 16, C.dim);
  const map = run.map;
  const floors = map.floors;
  const topY = 180, botY = 700;
  const pos = (n) => ({
    x: 300 + n.col * 340,
    y: topY + (botY - topY) * (1 - n.floor / (floors.length - 1)),
  });
  // Links
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 2;
  for (const row of floors) {
    for (const n of row) {
      for (const nextId of n.next || []) {
        const m = findNodeById(map, nextId);
        if (!m) continue;
        const a = pos(n), b = pos(m);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  for (const row of floors) {
    for (const n of row) {
      const p = pos(n);
      const done = n.done;
      const avail = n.available;
      const r = 20;
      ctx.fillStyle = done ? '#4a3a2a' : avail ? '#7a3a1a' : C.panel2;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = avail ? C.gold : done ? '#888' : '#555';
      ctx.lineWidth = avail ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      text(ctx, KIND_ICON[n.kind], p.x, p.y - 1, 16, '#fff');
      // Label sits to the right of the node so rows never collide.
      text(ctx, KIND_LABEL[n.kind], p.x + r + 8, p.y, 12, avail ? C.gold : C.dim, 'left');
      if (avail) hotspots.push({ x: p.x - r - 4, y: p.y - r - 4, w: 2 * r + 8, h: 2 * r + 8, action: 'node', data: n });
    }
  }
}

function findNodeById(map, id) {
  for (const row of map.floors) for (const n of row) if (n.id === id) return n;
  return null;
}

function drawReward(ctx, run) {
  text(ctx, 'VICTORY — choose a card', W / 2, 110, 30, C.gold);
  text(ctx, `+${run.rewardGold} gold  ·  Your deck grows stronger with every fight`, W / 2, 148, 17, C.text);
  const n = run.rewardCards.length;
  const cardW = 170, cardH = 222, gap = 30;
  const totalW = n * cardW + (n - 1) * gap;
  const startX = (W - totalW) / 2;
  run.rewardCards.forEach((id, i) => {
    const x = startX + i * (cardW + gap);
    drawCard(ctx, id, x, 240, cardW, cardH, false);
    hotspots.push({ x, y: 240, w: cardW, h: cardH, action: 'reward', data: id });
  });
  ctx.fillStyle = C.panel2;
  rr(ctx, W / 2 - 110, 540, 220, 52, 10); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 110, 540, 220, 52, 10); ctx.stroke();
  text(ctx, 'SKIP (take gold only)', W / 2, 566, 16, C.text);
  hotspots.push({ x: W / 2 - 110, y: 540, w: 220, h: 52, action: 'reward', data: null });
}

function drawRest(ctx, run) {
  text(ctx, 'REST SITE — a quiet lantern glow', W / 2, 130, 30, C.gold);
  text(ctx, 'Catch your breath before the deep swallows you again.', W / 2, 170, 17, C.dim);
  const heal = Math.round(run.hero.maxHp * 0.3);
  const opts = [
    { label: `🔥 Rest — heal ${heal} HP`, sub: 'Warm yourself by the ember fire.', action: 'rest-heal' },
    { label: '⚒ Smith — upgrade a random card', sub: '+3 damage or +3 block on one card.', action: 'rest-upgrade' },
  ];
  opts.forEach((o, i) => {
    const y = 260 + i * 130;
    ctx.fillStyle = C.panel2;
    rr(ctx, W / 2 - 260, y, 520, 96, 12); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 260, y, 520, 96, 12); ctx.stroke();
    text(ctx, o.label, W / 2, y + 38, 20, C.text);
    text(ctx, o.sub, W / 2, y + 70, 14, C.dim);
    hotspots.push({ x: W / 2 - 260, y, w: 520, h: 96, action: o.action });
  });
  text(ctx, 'Choose one, then continue up the map.', W / 2, 560, 15, C.dim);
}

function drawShop(ctx, run) {
  const stock = run.shopStock;
  text(ctx, 'THE TRADER’S LANTERN — shop', W / 2, 110, 28, C.gold);
  text(ctx, `Your gold: 🪙 ${run.hero.gold}`, W / 2, 146, 17, C.text);
  stock.cards.forEach((item, i) => {
    const x = 240 + i * 280;
    drawCard(ctx, item.id, x, 220, 170, 222, false);
    const label = item.sold ? 'SOLD' : `🪙 ${item.price}`;
    ctx.fillStyle = item.sold ? '#555' : '#7a3a1a';
    rr(ctx, x + 15, 462, 140, 40, 8); ctx.fill();
    text(ctx, label, x + 85, 482, 16, '#fff');
    if (!item.sold) hotspots.push({ x: x + 15, y: 462, w: 140, h: 40, action: 'buy-card', data: i });
  });
  if (stock.relic) {
    const y = 560;
    ctx.fillStyle = C.panel2;
    rr(ctx, 240, y, 420, 84, 10); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, 240, y, 420, 84, 10); ctx.stroke();
    text(ctx, `✦ Relic: ${stock.relic.name} — 🪙 ${stock.relic.price}`, 260, y + 28, 17, C.text, 'left');
    text(ctx, stock.relic.text, 260, y + 58, 14, C.dim, 'left');
    ctx.fillStyle = '#7a3a1a';
    rr(ctx, 680, y, 120, 84, 10); ctx.fill();
    text(ctx, 'BUY', 740, y + 42, 16, C.gold);
    hotspots.push({ x: 680, y, w: 120, h: 84, action: 'buy-relic' });
  }
  const y = 560;
  ctx.fillStyle = C.panel2;
  rr(ctx, 840, y, 200, 84, 10); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, 840, y, 200, 84, 10); ctx.stroke();
  text(ctx, '🗑 Remove a card — 🪙 60', 940, y + 30, 15, C.text);
  text(ctx, 'removes your weakest card', 940, y + 58, 13, C.dim);
  hotspots.push({ x: 840, y, w: 200, h: 84, action: 'remove-card' });
  ctx.fillStyle = C.panel2;
  rr(ctx, W / 2 - 110, 690, 220, 52, 10); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 110, 690, 220, 52, 10); ctx.stroke();
  text(ctx, 'LEAVE SHOP →', W / 2, 716, 16, C.text);
  hotspots.push({ x: W / 2 - 110, y: 690, w: 220, h: 52, action: 'leave-shop' });
}

function drawEnd(ctx, run, won) {
  text(ctx, won ? '👑 THE HOLLOW KING FALLS 👑' : 'THE DEEP CLAIMS YOU', W / 2, 260, 44, won ? C.gold : '#e05252');
  text(ctx, won ? 'Your lantern burns brighter than any dark.' : 'Your lantern gutters out… but the delve remembers.', W / 2, 330, 20, C.text);
  text(ctx, `Floors climbed: ${run.floor + 1} · Enemies defeated: ${run.kills} · Deck: ${run.deck.length} cards`, W / 2, 380, 17, C.dim);
  ctx.fillStyle = C.panel2;
  rr(ctx, W / 2 - 160, 440, 320, 60, 12); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 160, 440, 320, 60, 12); ctx.stroke();
  text(ctx, '↻  DELVE AGAIN', W / 2, 470, 20, C.gold);
  hotspots.push({ x: W / 2 - 160, y: 440, w: 320, h: 60, action: 'restart' });
}

function drawDeck(ctx, run) {
  text(ctx, `YOUR DECK — ${run.deck.length} cards`, W / 2, 100, 28, C.gold);
  text(ctx, 'Press Esc or click Close to return', W / 2, 136, 15, C.dim);
  const counts = {};
  for (const entry of run.deck) {
    const key = entry.id + (entry.up ? `+${entry.up}` : '');
    counts[key] = (counts[key] || 0) + 1;
  }
  const ids = Object.keys(counts);
  const cardW = 150, cardH = 196, gap = 12, perRow = 7;
  ids.forEach((key, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const x = (W - (perRow * cardW + (perRow - 1) * gap)) / 2 + col * (cardW + gap);
    const y = 180 + row * (cardH + 16);
    const [id, up] = key.split('+');
    drawCard(ctx, { id, up: up ? Number(up) : 0 }, x, y, cardW, cardH, false);
    if (counts[key] > 1) text(ctx, `×${counts[key]}`, x + cardW - 14, y + 18, 16, '#fff');
  });
  ctx.fillStyle = C.panel2;
  rr(ctx, W / 2 - 90, 720, 180, 48, 10); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, W / 2 - 90, 720, 180, 48, 10); ctx.stroke();
  text(ctx, 'CLOSE', W / 2, 744, 16, C.text);
  hotspots.push({ x: W / 2 - 90, y: 720, w: 180, h: 48, action: 'close-deck' });
}
