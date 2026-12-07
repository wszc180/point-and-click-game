// The Keeper's Light — boot + fixed-step game loop.
//   node serve.ts, then open http://localhost:8080
//   ?shot=start|play|end stages a deterministic scene for screenshots.
//   ?sim=gold|slow runs a headless playthrough and reports it in the DOM.
import { CONFIG } from './config.js';
import { createGame, tick } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { applyShot, applyDebugScene, runSim } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const sim = params.get('sim');
const scene = params.get('scene');

const state = createGame(CONFIG.seed);
state.mouseX = -1;
state.mouseY = -1;
// Reset helper for "play again": input.js calls it on the end screen.
state.__reset = () => {
  const fresh = createGame(CONFIG.seed);
  fresh.mouseX = state.mouseX;
  fresh.mouseY = state.mouseY;
  fresh.__reset = state.__reset;
  return fresh;
};

attachInput(canvas, state, sfx);

let t = 0;
let last = performance.now();

if (sim) {
  // Headless run: play through instantly, report, and paint the end screen.
  const done = runSim(sim);
  Object.assign(state, done);
  state.mode = 'end';
} else if (shot) {
  applyShot(state, shot);
} else if (scene) {
  applyDebugScene(state, scene);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  // Interactive play only: scripted shots keep their frozen, deterministic clock.
  if (state.mode === 'play' && !shot && !sim) tick(state, dt);
  render(ctx, state, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
