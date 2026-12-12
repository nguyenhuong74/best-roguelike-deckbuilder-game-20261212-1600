// map.js — the branching node map: floors, room kinds, and paths between them.
// One clear job: map generation and navigation. Screens live in main.js.

// Room kinds: combat, elite, rest, shop, boss. 12 floors, boss at the top.
const FLOORS = 12;
const COLS = 3;

export function generateMap() {
  const nodes = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const row = [];
    for (let col = 0; col < COLS; col++) {
      let kind = 'combat';
      if (floor === FLOORS - 1) kind = 'boss';
      else if (floor === 3 || floor === 7) kind = Math.random() < 0.5 ? 'elite' : 'combat';
      else if (floor === 5 || floor === 9) kind = Math.random() < 0.5 ? 'rest' : 'shop';
      else if (floor === 2 || floor === 8) kind = Math.random() < 0.35 ? 'shop' : 'combat';
      else if (floor === 6) kind = Math.random() < 0.35 ? 'rest' : 'combat';
      row.push({ id: `${floor}-${col}`, floor, col, kind, done: false, available: floor === 0 });
    }
    nodes.push(row);
  }
  // Paths: each node links to 1-2 nodes on the next floor (never crossing more than 1 column).
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    for (let col = 0; col < COLS; col++) {
      const node = nodes[floor][col];
      node.next = [];
      const options = [col];
      if (col > 0 && Math.random() < 0.6) options.push(col - 1);
      if (col < COLS - 1 && Math.random() < 0.6) options.push(col + 1);
      // The boss floor has a single node; every floor-10 node reaches it.
      if (floor === FLOORS - 2) node.next = [nodes[floor + 1][1].id];
      else for (const c of options) node.next.push(nodes[floor + 1][c].id);
      // Deduplicate links so a node never lists the same next room twice.
      node.next = [...new Set(node.next)];
    }
  }
  // Guarantee at least one rest and one shop before the boss.
  ensureKind(nodes, 'rest');
  ensureKind(nodes, 'shop');
  return { floors: nodes, currentFloor: 0 };
}

function ensureKind(nodes, kind) {
  const mid = nodes.slice(4, 10);
  const has = mid.some((row) => row.some((n) => n.kind === kind));
  if (!has) {
    const row = mid[(Math.random() * mid.length) | 0];
    row[(Math.random() * COLS) | 0].kind = kind;
  }
}

// After clearing a node, mark the nodes it links to as available.
export function advanceMap(map, nodeId) {
  const node = findNode(map, nodeId);
  if (!node) return;
  node.done = true;
  for (const row of map.floors) for (const n of row) n.available = false;
  for (const nextId of node.next || []) {
    const next = findNode(map, nextId);
    if (next) next.available = true;
  }
  map.currentFloor = node.floor + 1;
}

export function findNode(map, nodeId) {
  for (const row of map.floors) for (const n of row) if (n.id === nodeId) return n;
  return null;
}

export function availableNodes(map) {
  const out = [];
  for (const row of map.floors) for (const n of row) if (n.available) out.push(n);
  return out;
}

export const KIND_LABEL = {
  combat: 'Combat',
  elite: 'Elite',
  rest: 'Rest Site',
  shop: 'Shop',
  boss: 'Boss',
};

export const KIND_ICON = {
  combat: '⚔',
  elite: '💀',
  rest: '🔥',
  shop: '🪙',
  boss: '👑',
};
