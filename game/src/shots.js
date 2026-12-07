// Deterministic demo modes, driven by the same doAction() the player uses:
//   ?shot=start  title screen
//   ?shot=play   mid-game: oil collected and filled, lamp room, lens still dirty
//   ?shot=end    full golden playthrough, end screen
//   ?sim=gold    run the golden playthrough and report the result in the DOM
//   ?sim=slow    waste time examining things until the storm wins (lost ending)
// Time advances only by the scripted per-action costs, so every run of the
// same shot lands on the same score and the same frame (modulo the
// animation clock t, which screenshots take at a fixed virtual time).
import { CONFIG } from './config.js';
import { createGame, midGameState, goldGameState, doAction, visibleHotspots } from './world.js';

// Debug hook: ?scene=study|cellar|dock stages that scene mid-game so it can
// be inspected (or screenshotted) without playing through. Not a demo mode.
export function applyDebugScene(state, scene) {
  if (!['dock', 'study', 'cellar', 'lamp'].includes(scene)) return null;
  state.mode = 'play';
  state.scene = scene;
  state.log.push('The lamp is dark, the storm is coming, and the Meridian is out there.');
  if (scene === 'study') {
    state.inventory = ['key', 'cloth', 'matches'];
    state.flags.rugMoved = true;
    state.flags.drawerOpen = true;
    state.flags.journalRead = true;
    state.score = 40;
  }
  if (scene === 'cellar') {
    state.inventory = ['key', 'matches', 'crank'];
    state.flags.cellarUnlocked = true;
    state.score = 70;
  }
  if (scene === 'lamp') {
    state.inventory = ['matches', 'crank', 'cloth'];
    state.flags.oilFilled = true;
    state.score = 200;
  }
  state.elapsed = 120;
  state.timeLeft = CONFIG.stormSeconds - 120;
  return state;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    state.mode = 'title';
    return state;
  }
  if (shot === 'play') {
    const mid = midGameState();
    Object.assign(state, mid);
    state.mode = 'play';
    state.mouseX = 640;
    state.mouseY = 330;
    return state;
  }
  if (shot === 'end') {
    const gold = goldGameState();
    Object.assign(state, gold);
    state.mode = 'end';
    return state;
  }
  return null;
}

// Run a headless simulation and write its result where --dump-dom can read it.
export function runSim(kind) {
  let s;
  if (kind === 'slow') {
    // Dawdle: only examine things and wander, never touch the lamp.
    // The storm clock must win with the 'lost' ending.
    s = createGame(CONFIG.seed);
    s.mode = 'play';
    const EXAMINE = new Set(['dock-ship', 'dock-boat', 'dock-lighthouse', 'study-fire',
      'study-portrait', 'study-journal', 'study-books-done', 'lamp-window',
      'lamp-tank', 'cellar-barrel']);
    const TRAVEL = { dock: 'dock-door', study: 'study-stairs', lamp: 'lamp-stairs', cellar: 'cellar-back' };
    let guard = 0;
    let pick = 0;
    let sinceTravel = 0;
    while (!s.ending && guard < 200) {
      guard++;
      // Dawdle a little in each scene, then wander on: rotate the examine
      // targets, and force a move after three examines so the loop cannot
      // spin in one room forever.
      const options = visibleHotspots(s).filter((h) => EXAMINE.has(h.id));
      const go = TRAVEL[s.scene];
      if (options.length > 0 && sinceTravel < 3) {
        doAction(s, options[pick++ % options.length].id);
        sinceTravel++;
        continue;
      }
      if (go) { doAction(s, go); sinceTravel = 0; continue; }
      break;
    }
  } else {
    s = goldGameState();
  }
  const result = {
    kind,
    ending: s.ending,
    score: s.score,
    endScore: s.endScore,
    timeLeft: Math.round(s.timeLeft),
    elapsed: Math.round(s.elapsed),
    inventory: s.inventory,
    flags: s.flags,
  };
  const el = document.getElementById('sim-result');
  if (el) el.textContent = JSON.stringify(result);
  document.title = `sim:${kind}:${s.ending}:${s.score}`;
  return s;
}
