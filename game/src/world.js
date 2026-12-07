// The Keeper's Light — world logic (DOM-free, so Node can simulate it too).
// Scenes, hotspots, inventory, puzzles, the storm clock and the endings.
// The browser maps mouse clicks to hotspot ids and calls doAction(state, id);
// the deterministic demo (?shot / ?sim) calls the same function.
import { CONFIG } from './config.js';

export const SCENE_NAMES = {
  dock: 'The Dock',
  study: 'The Keeper\u2019s Study',
  cellar: 'The Cellar',
  lamp: 'The Lamp Room',
};

export const ITEM_INFO = {
  key: { name: 'Brass Key', desc: 'A heavy brass key, cold from the cellar door.' },
  cloth: { name: 'Lens Cloth', desc: 'Soft, oil-stained linen. Made for glass.' },
  matches: { name: 'Matches', desc: 'A tin of storm matches. Still dry.' },
  crank: { name: 'Crank Handle', desc: 'Fits the winding gear of the lamp.' },
  oilcan: { name: 'Oil Can', desc: 'Full of lamp oil. Heavy.' },
  glass: { name: 'Sea Glass', desc: 'A smooth shard of sea glass, green as bottle light.' },
};

export function createGame(seed = CONFIG.seed) {
  return {
    seed,
    mode: 'title', // title | play | end
    scene: 'dock',
    timeLeft: CONFIG.stormSeconds,
    elapsed: 0,
    score: 0,
    inventory: [], // item ids; 'glass' may appear up to 3 times
    selected: null, // selected inventory item id, or null
    flags: {},
    log: [],
    ending: null, // gold | good | dim | lost
    endScore: null,
    endLines: [],
    hover: null,
    startedAt: 0,
  };
}

export function glassCount(s) {
  return s.inventory.filter((i) => i === 'glass').length;
}

function has(s, item) {
  return s.inventory.includes(item);
}

function give(s, item, pts) {
  s.inventory.push(item);
  if (pts) s.score += pts;
}

function say(s, text) {
  s.log.push(text);
  if (s.log.length > 4) s.log.shift();
}

export function objectiveFor(s) {
  const f = s.flags;
  if (s.ending) return 'The night is decided.';
  if (!f.lampLit) {
    if (!f.oilFilled) {
      if (!has(s, 'oilcan')) {
        if (!f.cellarUnlocked) {
          if (!has(s, 'key')) return 'Find the cellar key — the lamp oil is locked below.';
          return 'Unlock the cellar door with the brass key.';
        }
        return 'Take the oil can from the cellar.';
      }
      return 'Fill the lamp with oil (select the oil can, then click the lamp).';
    }
    if (!f.lensClean) return 'The lens is filthy — clean it with the lens cloth.';
    return 'Light the lamp with the matches, then wind the mechanism.';
  }
  if (!f.mechanismWound) return 'Wind the mechanism with the crank handle.';
  return 'The light is turning. Watch the Meridian come home.';
}

// ---------------------------------------------------------------- hotspots
// Each hotspot: id, scene, shape (rect or circle), label, when visible,
// and its action in doAction. Shapes are in canvas pixels (1280x800).

export const HOTSPOTS = [
  // ---- Dock ----
  { id: 'dock-door', scene: 'dock', rect: [588, 430, 104, 150], label: 'Lighthouse door',
    visible: () => true },
  { id: 'dock-shack', scene: 'dock', rect: [120, 470, 180, 130], label: 'Tool shack',
    visible: (s) => !s.flags.shackOpen },
  { id: 'dock-matches', scene: 'dock', rect: [150, 520, 60, 46], label: 'Tin of matches',
    visible: (s) => s.flags.shackOpen && !has(s, 'matches') },
  { id: 'dock-crank', scene: 'dock', rect: [225, 530, 70, 40], label: 'Crank handle',
    visible: (s) => s.flags.shackOpen && !has(s, 'crank') },
  { id: 'dock-rocks', scene: 'dock', rect: [1010, 560, 180, 90], label: 'Rock pool',
    visible: (s) => !s.flags.glass1 },
  { id: 'dock-boat', scene: 'dock', rect: [330, 560, 190, 80], label: 'Rowboat',
    visible: () => true },
  { id: 'dock-ship', scene: 'dock', rect: [880, 420, 260, 60], label: 'SS Meridian',
    visible: () => true },
  { id: 'dock-lighthouse', scene: 'dock', rect: [560, 120, 160, 320], label: 'The lighthouse',
    visible: () => true },
  // ---- Study ----
  { id: 'study-rug', scene: 'study', rect: [520, 590, 240, 80], label: 'Worn rug',
    visible: (s) => !s.flags.rugMoved },
  { id: 'study-key', scene: 'study', rect: [610, 620, 60, 30], label: 'Brass key',
    visible: (s) => s.flags.rugMoved && !has(s, 'key') },
  { id: 'study-desk', scene: 'study', rect: [150, 470, 220, 130], label: 'Desk drawer',
    visible: (s) => !s.flags.drawerOpen },
  { id: 'study-cloth', scene: 'study', rect: [215, 520, 80, 40], label: 'Lens cloth',
    visible: (s) => s.flags.drawerOpen && !has(s, 'cloth') },
  { id: 'study-journal', scene: 'study', rect: [288, 430, 84, 44], label: 'Keeper\u2019s journal',
    visible: () => true },
  { id: 'study-books', scene: 'study', rect: [900, 220, 220, 260], label: 'Bookshelf',
    visible: (s) => !s.flags.glass2 },
  { id: 'study-books-done', scene: 'study', rect: [900, 220, 220, 260], label: 'Bookshelf',
    visible: (s) => !!s.flags.glass2 },
  { id: 'study-fire', scene: 'study', rect: [60, 300, 120, 180], label: 'Fireplace',
    visible: () => true },
  { id: 'study-portrait', scene: 'study', rect: [560, 180, 130, 160], label: 'Portrait of the old keeper',
    visible: () => true },
  { id: 'study-cellar', scene: 'study', rect: [1150, 430, 110, 190], label: 'Cellar door',
    visible: () => true },
  { id: 'study-stairs', scene: 'study', rect: [24, 540, 130, 110], label: 'Stairs to the lamp room',
    visible: () => true },
  { id: 'study-exit', scene: 'study', rect: [1150, 640, 110, 60], label: 'Out to the dock',
    visible: () => true },
  // ---- Cellar ----
  { id: 'cellar-oil', scene: 'cellar', rect: [560, 500, 110, 100], label: 'Oil can',
    visible: (s) => !has(s, 'oilcan') },
  { id: 'cellar-barrel', scene: 'cellar', rect: [250, 450, 160, 130], label: 'Barrels',
    visible: () => true },
  { id: 'cellar-back', scene: 'cellar', rect: [60, 640, 130, 60], label: 'Back up to the study',
    visible: () => true },
  // ---- Lamp room ----
  { id: 'lamp-lamp', scene: 'lamp', circle: [640, 330, 150], label: 'The great lamp',
    visible: () => true },
  { id: 'lamp-lens', scene: 'lamp', circle: [640, 330, 150], label: 'The great lens',
    visible: (s) => !s.flags.lensClean },
  { id: 'lamp-tank', scene: 'lamp', rect: [950, 480, 140, 110], label: 'Oil tank',
    visible: () => true },
  { id: 'lamp-gear', scene: 'lamp', rect: [180, 470, 150, 120], label: 'Winding gear',
    visible: () => true },
  { id: 'lamp-window', scene: 'lamp', rect: [60, 180, 200, 150], label: 'Storm window',
    visible: () => true },
  { id: 'lamp-glass', scene: 'lamp', rect: [240, 320, 50, 24], label: 'Sea glass on the sill',
    visible: (s) => !s.flags.glass3 },
  { id: 'lamp-stairs', scene: 'lamp', rect: [1080, 640, 140, 60], label: 'Stairs down',
    visible: () => true },
];

export function visibleHotspots(s) {
  return HOTSPOTS.filter((h) => h.scene === s.scene && h.visible(s));
}

export function hotspotAt(s, x, y) {
  // Later hotspots win (they are drawn on top), so scan in reverse.
  const list = visibleHotspots(s);
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    if (h.circle) {
      const [cx, cy, r] = h.circle;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) return h;
    } else if (h.rect) {
      const [rx, ry, rw, rh] = h.rect;
      if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return h;
    }
  }
  return null;
}

// ---------------------------------------------------------------- actions

function advanceTime(s, seconds) {
  s.elapsed += seconds;
  s.timeLeft = Math.max(0, CONFIG.stormSeconds - s.elapsed);
  if (s.timeLeft <= 0 && !s.ending) finish(s, 'lost');
}

function checkWin(s) {
  if (s.ending) return;
  if (s.flags.lampLit && s.flags.mechanismWound) {
    if (!s.flags.lensClean) finish(s, 'dim');
    else if (glassCount(s) === 3) finish(s, 'gold');
    else finish(s, 'good');
  }
}

function finish(s, ending) {
  s.ending = ending;
  s.mode = 'end';
  s.selected = null;
  const timeBonus = Math.round(s.timeLeft / 2);
  if (ending !== 'lost') s.score += timeBonus;
  if (ending === 'gold') s.score += CONFIG.score.goldBonus;
  s.endScore = s.score;
  const g = glassCount(s);
  const lines = {
    gold: [
      'THE GOLDEN BEAM',
      'The lens is clean, the lamp is bright, and the beam sweeps the black water like a lighthouse star.',
      'Aboard the Meridian, the captain sights it in time — the ship turns, the rocks slide past, and every soul aboard comes home.',
      `Three shards of sea glass catch the light on your desk. The old keeper would have called that luck. You call it a job well done. (${g}/3 sea glass)`,
    ],
    good: [
      'THE LIGHT HOLDS',
      'The beam finds the Meridian through the storm. She turns in time and makes the harbour mouth by dawn.',
      `The crew never learns your name — but the light was lit, and that was always enough. (${g}/3 sea glass)`,
    ],
    dim: [
      'A DIM LIGHT',
      'The lamp burns, but the dirty lens smears the beam into a tired glow. The Meridian sees it too late.',
      'She strikes the outer rocks — but the lifeboat gets there, and every soul is pulled from the water. The light did its work, barely.',
    ],
    lost: [
      'THE DARK',
      'The storm takes the Meridian before the lamp ever wakes. The rocks do what rocks do.',
      'You stand in the dark tower and listen to the sea. Tomorrow, you start again — and this time, you will be faster.',
    ],
  };
  s.endLines = lines[ending];
  s.endLines.push(`Final score: ${s.score}  (time bonus +${ending === 'lost' ? 0 : timeBonus}${ending === 'gold' ? `, golden beam +${CONFIG.score.goldBonus}` : ''})`);
}

// Cost model for scripted play: every action spends in-game time.
function costOf(id) {
  if (id.startsWith('dock-door') || id.startsWith('study-stairs') || id.startsWith('study-exit') || id.startsWith('cellar-back')) return CONFIG.cost.travel;
  if (id === 'study-cellar' || id === 'lamp-stairs') return CONFIG.cost.travel;
  if (id.includes('key') || id.includes('cloth') || id.includes('matches') || id.includes('crank') || id.includes('oil') || id.includes('glass') || id.includes('rocks') || id.includes('books')) return CONFIG.cost.pickup;
  if (id.includes('journal') || id.includes('ship') || id.includes('boat') || id.includes('fire') || id.includes('portrait') || id.includes('barrel') || id.includes('window') || id.includes('tank') || id.includes('lighthouse')) return CONFIG.cost.examine;
  return CONFIG.cost.puzzle;
}

export function doAction(s, id) {
  if (s.mode !== 'play' || s.ending) return;
  // Only a hotspot that is visible in the current scene can be clicked.
  const hot = HOTSPOTS.find((h) => h.id === id);
  if (!hot || hot.scene !== s.scene || !hot.visible(s)) return;
  const f = s.flags;
  const sel = s.selected;
  const use = (item) => sel === item;
  const clearSel = () => { s.selected = null; };

  switch (id) {
    // ---- Dock ----
    case 'dock-door':
      s.scene = 'study'; say(s, 'Inside, out of the wind. The study smells of oil and old paper.');
      break;
    case 'dock-shack':
      f.shackOpen = true; say(s, 'The shack door creaks open. Inside: a tin of matches and a crank handle.');
      break;
    case 'dock-matches':
      give(s, 'matches', CONFIG.score.matches); clearSel(); say(s, 'Storm matches — dry, somehow. Taken.');
      break;
    case 'dock-crank':
      give(s, 'crank', CONFIG.score.crank); clearSel(); say(s, 'The crank handle. It fits the winding gear upstairs.');
      break;
    case 'dock-rocks': {
      f.glass1 = true; give(s, 'glass', CONFIG.score.glass);
      say(s, 'In the rock pool: a shard of green sea glass. Pretty. Worth keeping.');
      break;
    }
    case 'dock-boat': say(s, 'Your rowboat, hauled up above the tide line. It will not help the Meridian tonight.'); break;
    case 'dock-ship': say(s, 'The SS Meridian, out in the dark — her running lights grow closer with every minute.'); break;
    case 'dock-lighthouse': say(s, 'Sixty feet of stone and iron. At the top, the lamp room — dark. It should not be dark.'); break;

    // ---- Study ----
    case 'study-rug':
      f.rugMoved = true; say(s, 'You drag the rug aside. A brass key glints in the floorboards\u2019 gap.');
      break;
    case 'study-key':
      give(s, 'key', CONFIG.score.key); clearSel(); say(s, 'The cellar key. Heavy, cold, exactly where the journal said it would be.');
      break;
    case 'study-desk':
      f.drawerOpen = true; say(s, 'The drawer sticks, then gives. Inside: a folded lens cloth.');
      break;
    case 'study-cloth':
      give(s, 'cloth', CONFIG.score.cloth); clearSel(); say(s, 'Soft linen, made for glass. Taken.');
      break;
    case 'study-journal':
      f.journalRead = true;
      say(s, '\u201CKey sleeps beneath the rug. Oil below. Cloth in the desk. Light her, then wind her — the crank lives in the shack.\u201D');
      break;
    case 'study-books':
      f.glass2 = true; give(s, 'glass', CONFIG.score.glass);
      say(s, 'Between the tide tables: a shard of blue sea glass. The old keeper collected them.');
      break;
    case 'study-books-done': say(s, 'Tide tables, star charts, a logbook full of other people\u2019s storms.'); break;
    case 'study-fire': say(s, 'The fire is low. It will keep — the lamp will not.'); break;
    case 'study-portrait': say(s, 'The old keeper, 1898. He is not smiling. Keepers rarely are, on storm nights.'); break;
    case 'study-cellar':
      if (!f.cellarUnlocked) {
        if (use('key')) {
          f.cellarUnlocked = true; s.score += CONFIG.score.unlock; clearSel();
          say(s, 'The key turns. The cellar door swings open — down the cold steps.');
          s.scene = 'cellar';
        } else {
          say(s, 'Locked. The cellar key must be somewhere in this room.');
        }
      } else {
        s.scene = 'cellar'; say(s, 'Down the cold steps. The smell of oil is strong here.');
      }
      break;
    case 'study-stairs':
      s.scene = 'lamp'; say(s, 'Up the winding stair, eighty-nine steps, to the lamp room.');
      break;
    case 'study-exit':
      s.scene = 'dock'; say(s, 'Back out into the wind and the salt spray.');
      break;

    // ---- Cellar ----
    case 'cellar-oil':
      give(s, 'oilcan', CONFIG.score.oilcan); clearSel(); say(s, 'The oil can, full and heavy. This is what the lamp is thirsty for.');
      break;
    case 'cellar-barrel': say(s, 'Barrels of lamp oil, tar and rope. The oil can is the only thing you need.'); break;
    case 'cellar-back':
      s.scene = 'study'; say(s, 'Back up to the study, oil can in hand.');
      break;

    // ---- Lamp room ----
    case 'lamp-lamp':
      if (use('oilcan')) {
        if (f.oilFilled) { say(s, 'The lamp is already full.'); }
        else {
          f.oilFilled = true; s.score += CONFIG.score.fill; clearSel();
          s.inventory = s.inventory.filter((i) => i !== 'oilcan');
          say(s, 'Oil glugs into the tank. The wick drinks it up.');
        }
      } else if (use('matches')) {
        if (!f.oilFilled) { say(s, 'There is nothing to burn — the tank is dry. Fill it first.'); }
        else if (f.lampLit) { say(s, 'The lamp is already burning.'); }
        else {
          f.lampLit = true; s.score += CONFIG.score.light; clearSel();
          say(s, f.lensClean ? 'The match catches — and the clean lens throws the light like a struck bell.' : 'The lamp catches, but the filthy lens smears the beam. Clean it, quickly.');
          checkWin(s);
        }
      } else if (f.lampLit) {
        say(s, f.lensClean ? 'The lamp burns bright and true.' : 'The lamp burns, but the lens is filthy — the beam is a smear.');
      } else if (f.oilFilled) {
        say(s, 'The lamp is full of oil and waiting. It needs a match.');
      } else {
        say(s, 'The great lamp, cold and dark. It needs oil, a clean lens, and a flame.');
      }
      break;
    case 'lamp-lens':
      if (use('cloth')) {
        f.lensClean = true; s.score += CONFIG.score.clean; clearSel();
        say(s, 'You polish the great lens until it is clear as winter water. The light will throw far now.');
      } else {
        say(s, 'The lens is filmed with salt and soot. A lens cloth would fix that.');
      }
      break;
    case 'lamp-tank':
      say(s, f.oilFilled ? 'The oil tank is full.' : 'The oil tank is empty. The cellar holds the oil.');
      break;
    case 'lamp-gear':
      if (use('crank')) {
        if (f.mechanismWound) { say(s, 'The mechanism is already wound.'); }
        else {
          f.mechanismWound = true; s.score += CONFIG.score.wind; clearSel();
          say(s, f.lampLit ? 'The gears catch and the great lens begins to turn — the beam sweeps the storm!' : 'The gears turn smoothly, but there is no light to throw yet.');
          checkWin(s);
        }
      } else if (f.mechanismWound) {
        say(s, 'The mechanism turns, steady as a heartbeat.');
      } else {
        say(s, 'The winding gear. Its crank handle is missing — check the tool shack on the dock.');
      }
      break;
    case 'lamp-window':
      say(s, 'Through the glass: black water, white spray, and the Meridian\u2019s lights, closer now.');
      break;
    case 'lamp-glass':
      f.glass3 = true; give(s, 'glass', CONFIG.score.glass);
      say(s, 'On the sill: a shard of amber sea glass, left by the old keeper.');
      break;
    case 'lamp-stairs':
      s.scene = 'study'; say(s, 'Down the winding stair to the study.');
      break;
    default:
      say(s, 'Nothing happens.');
  }

  advanceTime(s, costOf(id));
}

// Real-time tick for interactive play: dt in seconds.
export function tick(s, dt) {
  if (s.mode !== 'play' || s.ending) return;
  s.elapsed += dt;
  s.timeLeft = Math.max(0, CONFIG.stormSeconds - s.elapsed);
  if (s.timeLeft <= 0) finish(s, 'lost');
}

// ---------------------------------------------------------------- demo scripts
// Fixed action lists; the same lists drive ?shot=play, ?shot=end and ?sim.

export const GOLD_SCRIPT = [
  'dock-shack', 'dock-matches', 'dock-crank', 'dock-rocks', 'dock-door',
  'study-rug', 'study-key', 'study-desk', 'study-cloth', 'study-journal',
  'study-books', 'study-cellar', 'cellar-oil', 'cellar-back', 'study-stairs',
  'lamp-glass',
];

// Run a script of hotspot ids against a fresh game. `select` entries are
// { select: 'item' } steps (pick an inventory item before the next click).
export function runScript(script, seed = CONFIG.seed) {
  const s = createGame(seed);
  s.mode = 'play';
  s.startedAt = 0;
  say(s, 'The lamp is dark, the storm is coming, and the Meridian is out there. Light the lamp before she reaches the rocks.');
  for (const step of script) {
    if (s.ending) break;
    if (typeof step === 'object' && step.select) {
      if (s.inventory.includes(step.select)) s.selected = step.select;
      continue;
    }
    // Auto-select the right tool when the script names a puzzle click.
    if (step === 'study-cellar' && has(s, 'key') && !s.flags.cellarUnlocked) s.selected = 'key';
    if (step === 'lamp-lamp' && has(s, 'oilcan') && !s.flags.oilFilled) s.selected = 'oilcan';
    if (step === 'lamp-lens' && has(s, 'cloth') && !s.flags.lensClean) s.selected = 'cloth';
    if (step === 'lamp-lamp' && has(s, 'matches') && s.flags.oilFilled && !s.flags.lampLit) s.selected = 'matches';
    if (step === 'lamp-gear' && has(s, 'crank') && !s.flags.mechanismWound) s.selected = 'crank';
    doAction(s, step);
  }
  return s;
}

// The mid-game demo: everything collected, oil filled, lens still dirty,
// lamp not yet lit — the player stands in the lamp room with a choice to make.
export function midGameState(seed = CONFIG.seed) {
  const s = runScript([
    'dock-shack', 'dock-matches', 'dock-crank', 'dock-rocks', 'dock-door',
    'study-rug', 'study-key', 'study-desk', 'study-cloth',
    'study-cellar', 'cellar-oil', 'cellar-back', 'study-stairs',
    { select: 'oilcan' }, 'lamp-lamp',
  ], seed);
  return s;
}

// The full golden playthrough: all three sea glass, clean lens, lit lamp,
// wound mechanism — the gold ending.
export function goldGameState(seed = CONFIG.seed) {
  const s = runScript([
    ...GOLD_SCRIPT,
    { select: 'cloth' }, 'lamp-lens',
    { select: 'oilcan' }, 'lamp-lamp',
    { select: 'matches' }, 'lamp-lamp',
    { select: 'crank' }, 'lamp-gear',
  ], seed);
  return s;
}
