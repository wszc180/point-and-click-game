// Node headless simulation of The Keeper's Light (no DOM, no browser):
// runs the golden playthrough and the dawdling playthrough through the
// same world logic the canvas game uses, and prints the results.
//   node tools-sim.mjs
import { goldGameState, createGame, doAction, visibleHotspots, glassCount } from './game/src/world.js';
import { CONFIG } from './game/src/config.js';

const gold = goldGameState();
console.log(JSON.stringify({
  kind: 'gold', ending: gold.ending, score: gold.score, endScore: gold.endScore,
  timeLeft: gold.timeLeft, elapsed: gold.elapsed, glass: glassCount(gold),
  inventory: gold.inventory,
}, null, 1));

const s = createGame(CONFIG.seed);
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
console.log(JSON.stringify({
  kind: 'slow', ending: s.ending, score: s.score, endScore: s.endScore,
  timeLeft: s.timeLeft, elapsed: s.elapsed, actions: guard,
}, null, 1));
