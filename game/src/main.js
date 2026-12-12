// main.js — game bootstrap: canvas setup, the frame loop, and shot-mode entry.
// One clear job: run the game. Rules live in combat.js, drawing in render.js.
import { newRun, SCREENS } from './state.js';
import { draw, W, H } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;

const runRef = { run: newRun() };
const run = runRef.run;

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  applyShot(run, params);
} else if (params.has('seed')) {
  run.seed = Number(params.get('seed')) || run.seed;
}

attachInput(canvas, runRef);
setMuted(run.muted);

// Expose the run for headless play-tests and debugging.
window.__emberdeep = runRef;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Floaters rise and fade; their y is derived from life in render.js.
  if (run.combat) {
    for (const f of run.combat.floaters) f.life -= dt * 0.9;
    run.combat.floaters = run.combat.floaters.filter((f) => f.life > 0);
  }
  draw(canvas.getContext('2d'), run);
  // Announce the screen for screen readers.
  const status = document.getElementById('status');
  if (status) {
    const label = {
      [SCREENS.TITLE]: 'Emberdeep Delve title screen. Press Enter to begin.',
      [SCREENS.MAP]: `Map, floor ${run.floor + 1} of 12. Choose a room.`,
      [SCREENS.COMBAT]: `Combat, turn ${run.combat ? run.combat.turn : 1}. ${run.hero.hp} HP, ${run.hero.energy} energy, ${run.hand.length} cards in hand.`,
      [SCREENS.REWARD]: 'Choose a card reward.',
      [SCREENS.REST]: 'Rest site. Heal or upgrade a card.',
      [SCREENS.SHOP]: 'Shop. Buy cards or a relic.',
      [SCREENS.VICTORY]: 'Victory! The Hollow King is defeated.',
      [SCREENS.DEFEAT]: 'Defeat. The deep claims you.',
      [SCREENS.DECK]: `Your deck, ${run.deck.length} cards.`,
    }[run.screen];
    if (status.textContent !== label) status.textContent = label;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
