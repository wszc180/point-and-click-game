// Mouse input: hover tracking, inventory selection, hotspot clicks.
import { CONFIG } from './config.js';
import { hotspotAt, doAction } from './world.js';

function canvasPos(canvas, event) {
  const r = canvas.getBoundingClientRect();
  const x = (event.clientX - r.left) * (CONFIG.width / r.width);
  const y = (event.clientY - r.top) * (CONFIG.height / r.height);
  return [x, y];
}

// Inventory slots, mirroring render.js drawInventory.
function inventoryAt(s, x, y) {
  if (y < 758 || y > 792) return null;
  const ids = [...new Set(s.inventory)];
  for (let i = 0; i < ids.length; i++) {
    const sx = 140 + i * 150;
    if (x >= sx && x <= sx + 140) return ids[i];
  }
  return null;
}

export function attachInput(canvas, state, sfx) {
  canvas.addEventListener('mousemove', (event) => {
    const [x, y] = canvasPos(canvas, event);
    state.mouseX = x;
    state.mouseY = y;
    if (state.mode !== 'play') { state.hover = null; return; }
    state.hover = hotspotAt(state, x, y);
    canvas.style.cursor = state.hover || inventoryAt(state, x, y) ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    const [x, y] = canvasPos(canvas, event);
    if (state.mode === 'title') {
      state.mode = 'play';
      state.startedAt = performance.now();
      state.log.push('The lamp is dark, the storm is coming, and the Meridian is out there. Light the lamp before she reaches the rocks.');
      sfx('start');
      return;
    }
    if (state.mode === 'end') {
      const fresh = state.__reset();
      Object.assign(state, fresh);
      state.mode = 'play';
      state.startedAt = performance.now();
      state.log.push('The lamp is dark, the storm is coming, and the Meridian is out there. Light the lamp before she reaches the rocks.');
      return;
    }
    if (state.mode !== 'play' || state.ending) return;

    const item = inventoryAt(state, x, y);
    if (item) {
      state.selected = state.selected === item ? null : item;
      sfx('select');
      return;
    }
    const hot = hotspotAt(state, x, y);
    if (hot) {
      const before = state.score;
      const wasScene = state.scene;
      doAction(state, hot.id);
      if (state.score > before || state.scene !== wasScene) sfx('good');
      else sfx('click');
    } else {
      state.selected = null;
      sfx('click');
    }
  });
}
