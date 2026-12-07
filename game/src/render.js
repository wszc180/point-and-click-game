// The Keeper's Light — all canvas drawing. No images, no network:
// every scene is painted from shapes, gradients and the seeded RNG.
import { CONFIG } from './config.js';
import { SCENE_NAMES, ITEM_INFO, glassCount, visibleHotspots, objectiveFor } from './world.js';
import { mulberry32 } from './random.js';

const W = CONFIG.width;
const H = CONFIG.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function sky(ctx, t, stormy) {
  const g = ctx.createLinearGradient(0, 0, 0, 560);
  if (stormy) {
    g.addColorStop(0, '#1b2340');
    g.addColorStop(0.55, '#3a3f5e');
    g.addColorStop(1, '#8a6a58');
  } else {
    g.addColorStop(0, '#0e1a33');
    g.addColorStop(1, '#274b63');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 560);
  // stars
  const rng = mulberry32(7);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) {
    const x = rng() * W, y = rng() * 260, r = rng() * 1.4 + 0.4;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = '#e8e4c8';
  ctx.beginPath(); ctx.arc(1080, 90, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,26,51,0.55)';
  ctx.beginPath(); ctx.arc(1068, 82, 28, 0, 7); ctx.fill();
  // storm clouds drifting
  ctx.fillStyle = 'rgba(24,28,48,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + t * (6 + i * 2)) % (W + 360)) - 180;
    const cy = 40 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 26, 0, 0, 7);
    ctx.ellipse(cx + 90, cy + 12, 110, 22, 0, 0, 7);
    ctx.fill();
  }
}

function sea(ctx, t, y0) {
  const g = ctx.createLinearGradient(0, y0, 0, 660);
  g.addColorStop(0, '#1d3a52');
  g.addColorStop(1, '#0a1a2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, W, 660 - y0);
  ctx.strokeStyle = 'rgba(160,200,230,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = y0 + 18 + row * 22;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 2.1) * 4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function ship(ctx, t, x, y, scale) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.1) * 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#0c1220';
  ctx.beginPath();
  ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(70, 26); ctx.lineTo(-70, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-40, -34, 70, 34);
  ctx.fillRect(-14, -58, 10, 26);
  ctx.fillStyle = '#ffd98a';
  for (const [lx, ly] of [[-30, -20], [-8, -20], [14, -20], [-30, -46], [4, -46]]) {
    ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function lighthouse(ctx, t, x, baseY, h, lit, beamOn) {
  const wTop = 64, wBot = 96;
  // tower
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, baseY - h);
  ctx.lineTo(x + wTop / 2, baseY - h);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath(); ctx.fill();
  // red bands
  ctx.fillStyle = '#b3402f';
  for (const [by, bh] of [[0.62, 0.12], [0.32, 0.12]]) {
    const y0 = baseY - h * by - h * bh;
    const y1 = baseY - h * by;
    const w0 = wBot + (wTop - wBot) * (1 - by - bh);
    const w1 = wBot + (wTop - wBot) * (1 - by);
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, y1); ctx.lineTo(x - w1 / 2, y0);
    ctx.lineTo(x + w1 / 2, y0); ctx.lineTo(x + w0 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  // gallery + lamp room
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x - 52, baseY - h - 26, 104, 12);
  ctx.fillStyle = lit ? '#ffe9a8' : '#3a3f4a';
  ctx.fillRect(x - 34, baseY - h - 66, 68, 42);
  ctx.strokeStyle = '#22222a'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 34, baseY - h - 66, 68, 42);
  ctx.beginPath(); ctx.moveTo(x - 40, baseY - h - 66); ctx.lineTo(x, baseY - h - 84); ctx.lineTo(x + 40, baseY - h - 66); ctx.closePath();
  ctx.fillStyle = '#7a2e24'; ctx.fill();
  if (lit) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(x, baseY - h - 45, 60, 0, 7); ctx.fill();
    ctx.restore();
  }
  // rotating beam
  if (beamOn) {
    const ang = t * 0.5;
    const lx = x, ly = baseY - h - 45;
    const dx = Math.cos(ang), dy = Math.sin(ang) * 0.4;
    const grad = ctx.createLinearGradient(lx, ly, lx + dx * 700, ly + dy * 700);
    grad.addColorStop(0, 'rgba(255,230,150,0.55)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + dx * 700 - dy * 90, ly + dy * 700 + dx * 90);
    ctx.lineTo(lx + dx * 700 + dy * 90, ly + dy * 700 - dx * 90);
    ctx.closePath(); ctx.fill();
  }
  // door
  ctx.fillStyle = '#3a2c20';
  rr(ctx, x - 22, baseY - 52, 44, 52, 6); ctx.fill();
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath(); ctx.arc(x + 12, baseY - 26, 3, 0, 7); ctx.fill();
}

// ---------------------------------------------------------------- scenes

function drawDock(ctx, s, t) {
  sky(ctx, t, true);
  sea(ctx, t, 470);
  ship(ctx, t, 1010, 445, 0.85);
  // ground
  ctx.fillStyle = '#4a4038';
  ctx.beginPath();
  ctx.moveTo(0, 800); ctx.lineTo(0, 640); ctx.lineTo(420, 560); ctx.lineTo(900, 560); ctx.lineTo(1280, 640); ctx.lineTo(1280, 800);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d5348';
  ctx.beginPath();
  ctx.moveTo(0, 800); ctx.lineTo(0, 700); ctx.lineTo(1280, 700); ctx.lineTo(1280, 800);
  ctx.closePath(); ctx.fill();
  lighthouse(ctx, t, 640, 640, 380, s.flags.lampLit, s.flags.lampLit && s.flags.mechanismWound);
  // shack
  ctx.fillStyle = '#6b4a2f';
  rr(ctx, 120, 470, 180, 130, 6); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.moveTo(110, 474); ctx.lineTo(210, 420); ctx.lineTo(310, 474); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(195, 520, 50, 80);
  if (s.flags.shackOpen) {
    ctx.fillStyle = '#1a120a';
    ctx.fillRect(200, 525, 40, 70);
    if (!s.inventory.includes('matches')) {
      ctx.fillStyle = '#c0392b'; rr(ctx, 150, 520, 60, 46, 4); ctx.fill();
      text(ctx, 'MATCHES', 180, 543, 11, '#fff', 'center');
    }
    if (!s.inventory.includes('crank')) {
      ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(260, 550, 14, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(260, 550); ctx.lineTo(290, 530); ctx.stroke();
    }
  }
  // rowboat
  ctx.fillStyle = '#7a4a28';
  ctx.beginPath();
  ctx.moveTo(330, 600); ctx.lineTo(520, 600); ctx.lineTo(490, 640); ctx.lineTo(360, 640);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d3820';
  ctx.fillRect(360, 596, 130, 8);
  // rocks + sea glass
  ctx.fillStyle = '#3d3a36';
  ctx.beginPath(); ctx.ellipse(1100, 610, 110, 46, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1010, 630, 70, 34, 0, 0, 7); ctx.fill();
  if (!s.flags.glass1) {
    ctx.fillStyle = '#4fd08a';
    ctx.beginPath(); ctx.moveTo(1080, 585); ctx.lineTo(1096, 600); ctx.lineTo(1080, 612); ctx.lineTo(1066, 598); ctx.closePath(); ctx.fill();
  }
  // gulls
  ctx.strokeStyle = 'rgba(20,24,40,0.9)'; ctx.lineWidth = 2;
  const rng = mulberry32(11);
  for (let i = 0; i < 4; i++) {
    const gx = 200 + rng() * 800 + Math.sin(t * 0.3 + i * 2) * 30;
    const gy = 120 + rng() * 120;
    const flap = Math.sin(t * 6 + i * 3) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy + flap); ctx.quadraticCurveTo(gx, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx, gy - 6, gx + 12, gy + flap);
    ctx.stroke();
  }

}

function drawStudy(ctx, s, t) {
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(0, 56, W, 744);
  // floor
  ctx.fillStyle = '#5a4128';
  ctx.fillRect(0, 620, W, 180);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let y = 650; y < 800; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // wall panels
  ctx.fillStyle = '#2e2115';
  ctx.fillRect(0, 56, W, 14);
  // fireplace
  ctx.fillStyle = '#6e6a63';
  ctx.fillRect(60, 300, 120, 180);
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(85, 380, 70, 100);
  const fl = 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 5.3);
  ctx.fillStyle = `rgba(255,${Math.round(120 + 60 * fl)},30,${0.75 * fl + 0.2})`;
  ctx.beginPath();
  ctx.moveTo(95, 478); ctx.quadraticCurveTo(110, 420 - 18 * fl, 120, 440);
  ctx.quadraticCurveTo(132, 415 - 14 * fl, 145, 478);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a7a5a';
  ctx.fillRect(50, 288, 140, 14);
  // portrait
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(560, 180, 130, 160);
  ctx.fillStyle = '#2b3a4a';
  ctx.fillRect(568, 188, 114, 144);
  ctx.fillStyle = '#d8c9a0';
  ctx.beginPath(); ctx.arc(625, 245, 26, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3a3a';
  ctx.beginPath(); ctx.arc(625, 238, 26, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.fillRect(592, 285, 66, 47);
  text(ctx, '1898', 625, 355, 13, '#cbbf9f', 'center', '400');
  // framed chart of the Reach, filling the bare wall
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(720, 210, 150, 110);
  ctx.fillStyle = '#e8ddba';
  ctx.fillRect(728, 218, 134, 94);
  ctx.strokeStyle = '#5a7a8a'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(740, 300); ctx.quadraticCurveTo(780, 240, 850, 232);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a5a';
  ctx.beginPath();
  ctx.moveTo(740, 300); ctx.lineTo(850, 300); ctx.lineTo(850, 232);
  ctx.stroke();
  ctx.fillStyle = '#2e2115';
  ctx.beginPath(); ctx.arc(795, 262, 4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(835, 245, 4, 0, 7); ctx.fill();
  text(ctx, 'THE REACH', 795, 330, 11, '#cbbf9f', 'center', '400');
  // bookshelf
  ctx.fillStyle = '#4a3018';
  ctx.fillRect(900, 220, 220, 260);
  const rng = mulberry32(23);
  const cols = ['#a03a2a', '#2a5a8a', '#3a7a3a', '#8a6a2a', '#6a3a7a', '#b06a2a'];
  for (let shelf = 0; shelf < 3; shelf++) {
    for (let b = 0; b < 9; b++) {
      ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
      ctx.fillRect(908 + b * 23, 232 + shelf * 82, 18, 66);
    }
    ctx.fillStyle = '#33200f';
    ctx.fillRect(900, 300 + shelf * 82, 220, 8);
  }
  if (!s.flags.glass2) {
    ctx.fillStyle = '#4f9fd0';
    ctx.beginPath(); ctx.moveTo(1050, 250); ctx.lineTo(1064, 264); ctx.lineTo(1050, 276); ctx.lineTo(1038, 262); ctx.closePath(); ctx.fill();
  }
  // desk: solid wood body, a drawer you can see, journal on top
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(150, 462, 220, 14);
  ctx.fillStyle = '#5d3d20';
  ctx.fillRect(160, 476, 200, 144);
  ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 2;
  ctx.strokeRect(160, 476, 200, 144);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(180, 492, 160, 58);
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2;
  ctx.strokeRect(180, 492, 160, 58);
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath(); ctx.arc(260, 521, 5, 0, 7); ctx.fill();
  if (s.flags.drawerOpen) {
    ctx.fillStyle = '#241608';
    ctx.fillRect(180, 492, 160, 58);
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2;
    ctx.strokeRect(180, 492, 160, 58);
    if (!s.inventory.includes('cloth')) {
      ctx.fillStyle = '#e8e0c8';
      ctx.beginPath(); ctx.moveTo(215, 508); ctx.lineTo(295, 508); ctx.lineTo(285, 544); ctx.lineTo(225, 544); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(230, 520); ctx.lineTo(280, 520); ctx.moveTo(235, 534); ctx.lineTo(275, 534); ctx.stroke();
    }
  }
  // journal on the desk top
  ctx.fillStyle = '#e8ddba';
  ctx.save(); ctx.translate(330, 452); ctx.rotate(0.12);
  ctx.fillRect(-42, -20, 84, 40);
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1;
  for (let i = -10; i < 16; i += 8) { ctx.beginPath(); ctx.moveTo(-35, i); ctx.lineTo(35, i); ctx.stroke(); }
  ctx.restore();
  // rug
  if (!s.flags.rugMoved) {
    ctx.fillStyle = '#7a2e2e';
    rr(ctx, 520, 590, 240, 80, 8); ctx.fill();
    ctx.strokeStyle = '#d8b25a'; ctx.lineWidth = 3;
    rr(ctx, 534, 600, 212, 60, 6); ctx.stroke();
    ctx.fillStyle = '#d8b25a';
    ctx.beginPath(); ctx.arc(640, 630, 16, 0, 7); ctx.fill();
  } else if (!s.inventory.includes('key')) {
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(520, 590, 240, 80);
    ctx.fillStyle = '#d8b25a';
    ctx.beginPath(); ctx.arc(640, 630, 10, 0, 7); ctx.fill();
    ctx.fillRect(632, 622, 16, 8);
  }
  // cellar door
  ctx.fillStyle = '#4a3018';
  ctx.fillRect(1150, 430, 110, 190);
  ctx.fillStyle = s.flags.cellarUnlocked ? '#1a120a' : '#2e1c0c';
  ctx.fillRect(1162, 442, 86, 166);
  ctx.strokeStyle = '#d8b25a'; ctx.lineWidth = 2;
  ctx.strokeRect(1162, 442, 86, 166);
  text(ctx, s.flags.cellarUnlocked ? 'OPEN' : 'LOCKED', 1205, 420, 13, '#cbbf9f', 'center');
  // stairs (up to lamp room): five visible steps and a rail, clear of the desk
  ctx.fillStyle = '#7a5a38';
  for (let i = 0; i < 5; i++) ctx.fillRect(24 + i * 5, 556 + i * 12, 120 - i * 10, 9);
  ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) ctx.strokeRect(24 + i * 5, 556 + i * 12, 120 - i * 10, 9);
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(24, 540); ctx.lineTo(144, 500); ctx.stroke();
  text(ctx, 'UP TO THE LAMP', 84, 548, 12, '#cbbf9f', 'center', '400');
  text(ctx, 'OUT', 1205, 632, 13, '#cbbf9f', 'center');
}

function drawCellar(ctx, s, t) {
  ctx.fillStyle = '#141a26';
  ctx.fillRect(0, 56, W, 744);
  ctx.fillStyle = '#232c40';
  ctx.fillRect(0, 600, W, 200);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 600); ctx.lineTo(W, 600); ctx.stroke();
  // stone wall lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
  for (let y = 120; y < 620; y += 70) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // cobwebs
  ctx.strokeStyle = 'rgba(220,220,220,0.35)'; ctx.lineWidth = 1;
  for (const [wx, wy] of [[80, 80], [1200, 80]]) {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(wx, wy);
      ctx.lineTo(wx + (i - 2) * 26, wy + 70); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(wx, wy, 40, 0, Math.PI / 2); ctx.stroke();
  }
  // barrels, standing on the floor
  for (const [bx, by, bw] of [[250, 470, 90], [350, 490, 70], [900, 480, 80]]) {
    ctx.fillStyle = '#5a3a1e';
    rr(ctx, bx, by, bw, 130, 12); ctx.fill();
    ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, by + 40); ctx.lineTo(bx + bw, by + 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by + 90); ctx.lineTo(bx + bw, by + 90); ctx.stroke();
  }
  // crates and a shelf of jars, to fill the back wall
  ctx.fillStyle = '#5a4a28';
  ctx.fillRect(80, 520, 90, 80);
  ctx.fillRect(100, 440, 70, 80);
  ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 3;
  ctx.strokeRect(80, 520, 90, 80);
  ctx.strokeRect(100, 440, 70, 80);
  ctx.beginPath(); ctx.moveTo(80, 560); ctx.lineTo(170, 560); ctx.stroke();
  ctx.fillStyle = '#4a3018';
  ctx.fillRect(1020, 300, 200, 12);
  for (const [jx, jw, jh, jc] of [[1030, 26, 44, '#7a5a8a'], [1064, 22, 34, '#5a8a6a'], [1094, 28, 50, '#8a6a3a'], [1130, 24, 38, '#6a7a8a'], [1162, 26, 46, '#8a4a3a']]) {
    ctx.fillStyle = jc;
    rr(ctx, jx, 312 - jh, jw, jh, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(jx + 4, 312 - jh + 6, 4, jh - 12);
  }
  // coiled rope
  ctx.strokeStyle = '#a08a5a'; ctx.lineWidth = 5;
  for (const r of [34, 26, 18]) {
    ctx.beginPath(); ctx.arc(1150, 560, r, 0, 7); ctx.stroke();
  }
  const sway = Math.sin(t * 0.8) * 6;
  ctx.strokeStyle = '#888'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(640, 56); ctx.lineTo(640 + sway, 150); ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(640 + sway, 165, 12, 0, 7); ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffcf7a';
  ctx.beginPath(); ctx.arc(640 + sway, 165, 70, 0, 7); ctx.fill();
  ctx.restore();
  // oil can, standing on the floor
  if (!s.inventory.includes('oilcan')) {
    ctx.fillStyle = '#3a3f4a';
    rr(ctx, 560, 500, 110, 100, 10); ctx.fill();
    ctx.fillStyle = '#c0392b';
    rr(ctx, 560, 500, 110, 22, 10); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(670, 520); ctx.lineTo(710, 490); ctx.stroke();
    ctx.beginPath(); ctx.arc(600, 490, 18, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(615, 550, 6, 0, 7); ctx.fill();
  }
  text(ctx, 'UP TO THE STUDY', 125, 632, 13, '#cbbf9f', 'center');
}

function drawLamp(ctx, s, t) {
  // brass room
  const g = ctx.createLinearGradient(0, 56, 0, 800);
  g.addColorStop(0, '#3a2f22');
  g.addColorStop(1, '#1e1710');
  ctx.fillStyle = g;
  ctx.fillRect(0, 56, W, 744);
  ctx.fillStyle = '#4a3a26';
  ctx.fillRect(0, 620, W, 180);
  // window with the storm sea
  ctx.fillStyle = '#0e1a33';
  ctx.fillRect(60, 180, 200, 150);
  ctx.fillStyle = '#1d3a52';
  ctx.fillRect(68, 188, 184, 142);
  ctx.strokeStyle = 'rgba(160,200,230,0.4)'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    const y = 210 + r * 38;
    ctx.beginPath();
    for (let x = 68; x <= 252; x += 12) {
      const yy = y + Math.sin(x * 0.05 + t * 1.6 + r) * 4;
      if (x === 68) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ship(ctx, t, 160, 250, 0.45);
  ctx.strokeStyle = '#2e2115'; ctx.lineWidth = 8;
  ctx.strokeRect(60, 180, 200, 150);
  ctx.beginPath(); ctx.moveTo(160, 180); ctx.lineTo(160, 330); ctx.moveTo(60, 255); ctx.lineTo(260, 255); ctx.stroke();
  // sea glass on the sill
  if (!s.flags.glass3) {
    ctx.fillStyle = '#e8a54f';
    ctx.beginPath(); ctx.moveTo(265, 322); ctx.lineTo(279, 334); ctx.lineTo(265, 344); ctx.lineTo(252, 332); ctx.closePath(); ctx.fill();
  }
  // the great lamp + lens
  const cx = 640, cy = 330;
  ctx.fillStyle = '#6a5a3a';
  ctx.fillRect(cx - 150, 520, 300, 26);
  ctx.fillStyle = '#4a3a22';
  ctx.fillRect(cx - 90, 546, 180, 74);
  // lens rings
  const lit = s.flags.lampLit;
  const clean = s.flags.lensClean;
  if (lit) {
    ctx.save();
    ctx.globalAlpha = clean ? 0.5 : 0.22;
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(cx, cy, 210, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = lit ? '#fff3c0' : '#2e3138';
  ctx.beginPath(); ctx.arc(cx, cy, 120, 0, 7); ctx.fill();
  ctx.strokeStyle = lit ? '#c9a227' : '#555';
  ctx.lineWidth = 6;
  for (const r of [150, 120, 88, 56]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  }
  // grime on a dirty lens
  if (!clean) {
    ctx.fillStyle = 'rgba(90,80,60,0.55)';
    ctx.beginPath(); ctx.arc(cx - 40, cy - 50, 46, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 55, cy + 30, 38, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 10, cy + 70, 30, 0, 7); ctx.fill();
  }
  if (lit) {
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.fill();
  }
  // rotating beam when wound
  if (lit && s.flags.mechanismWound) {
    const ang = t * 0.6;
    const dx = Math.cos(ang), dy = Math.sin(ang) * 0.35;
    const grad = ctx.createLinearGradient(cx, cy, cx + dx * 560, cy + dy * 560);
    grad.addColorStop(0, 'rgba(255,230,150,0.5)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dx * 560 - dy * 70, cy + dy * 560 + dx * 70);
    ctx.lineTo(cx + dx * 560 + dy * 70, cy + dy * 560 - dx * 70);
    ctx.closePath(); ctx.fill();
  }
  // oil tank
  ctx.fillStyle = '#3a3f4a';
  rr(ctx, 950, 480, 140, 110, 10); ctx.fill();
  ctx.fillStyle = s.flags.oilFilled ? '#c0392b' : '#22262e';
  rr(ctx, 950, 480, 140, 26, 10); ctx.fill();
  text(ctx, s.flags.oilFilled ? 'OIL: FULL' : 'OIL: EMPTY', 1020, 610, 13, '#cbbf9f', 'center');
  // winding gear
  ctx.fillStyle = '#6a5a3a';
  ctx.beginPath(); ctx.arc(255, 530, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a7a4a';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (s.flags.mechanismWound ? t * 0.8 : 0);
    ctx.save();
    ctx.translate(255 + Math.cos(a) * 52, 530 + Math.sin(a) * 52);
    ctx.rotate(a);
    ctx.fillRect(-6, -8, 12, 16);
    ctx.restore();
  }
  ctx.fillStyle = '#3a2f22';
  ctx.beginPath(); ctx.arc(255, 530, 20, 0, 7); ctx.fill();
  if (!s.flags.mechanismWound && !s.inventory.includes('crank')) {
    // crank handle missing: draw the empty socket
    ctx.strokeStyle = '#d8b25a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(255, 530, 10, 0, 7); ctx.stroke();
  }
  text(ctx, s.flags.mechanismWound ? 'GEAR: TURNING' : 'WINDING GEAR', 255, 610, 13, '#cbbf9f', 'center');
  text(ctx, 'DOWN TO THE STUDY', 1150, 632, 13, '#cbbf9f', 'center');
  // status line under the lamp
  const status = s.flags.lampLit
    ? (s.flags.lensClean ? 'The lamp burns bright.' : 'The lamp burns — but the lens is filthy.')
    : (s.flags.oilFilled ? 'The lamp is full of oil, waiting for a flame.' : 'The great lamp, cold and dark.');
  text(ctx, status, 640, 570, 15, '#e8ddba', 'center', '400');
}

// ---------------------------------------------------------------- HUD

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawHUD(ctx, s) {
  ctx.fillStyle = 'rgba(10,12,20,0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#d8b25a';
  ctx.fillRect(0, 56, W, 2);
  text(ctx, 'THE KEEPER\u2019S LIGHT', 20, 29, 20, '#e8ddba');
  text(ctx, SCENE_NAMES[s.scene], 330, 29, 15, '#9fb4d8', 'left', '400');
  const urgent = s.timeLeft <= 60;
  text(ctx, `STORM ${fmtTime(s.timeLeft)}`, 640, 29, 18, urgent ? '#ff6a4d' : '#cbbf9f', 'center');
  text(ctx, `SCORE ${s.score}`, 900, 29, 16, '#e8ddba', 'center');
  text(ctx, `SEA GLASS ${glassCount(s)}/3`, 1120, 29, 15, '#9fd8a8', 'center', '400');
  // objective
  ctx.fillStyle = 'rgba(10,12,20,0.75)';
  rr(ctx, 16, 640, 1248, 34, 8); ctx.fill();
  text(ctx, `OBJECTIVE — ${objectiveFor(s)}`, 30, 658, 15, '#ffd98a', 'left', '400');
}

function drawLog(ctx, s) {
  ctx.fillStyle = 'rgba(10,12,20,0.6)';
  rr(ctx, 16, 682, 820, 62, 8); ctx.fill();
  s.log.slice(-3).forEach((line, i) => {
    text(ctx, line, 30, 696 + i * 19, 13, i === s.log.length - 1 ? '#f0e8d0' : '#a89f83', 'left', '400');
  });
}

function drawInventory(ctx, s) {
  ctx.fillStyle = 'rgba(10,12,20,0.92)';
  ctx.fillRect(0, 750, W, 50);
  text(ctx, 'INVENTORY', 20, 775, 13, '#9fb4d8', 'left', '400');
  const counts = {};
  for (const item of s.inventory) counts[item] = (counts[item] || 0) + 1;
  const ids = [...new Set(s.inventory)];
  ids.forEach((id, i) => {
    const x = 140 + i * 150;
    const selected = s.selected === id;
    ctx.fillStyle = selected ? '#6a5220' : '#2a2f42';
    rr(ctx, x, 758, 140, 34, 7); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : '#4a5068';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, x, 758, 140, 34, 7); ctx.stroke();
    const n = counts[id] > 1 ? ` \u00d7${counts[id]}` : '';
    text(ctx, ITEM_INFO[id].name + n, x + 70, 776, 13, selected ? '#ffe9a8' : '#d8d2ba', 'center', '400');
  });
  if (ids.length === 0) text(ctx, 'Empty — click things to pick them up. Click an item, then click what to use it on.', 140, 775, 13, '#8a8468', 'left', '400');
  else {
    const hintX = 140 + ids.length * 150 + 10;
    if (hintX < 1000) text(ctx, 'Click an item to select it, then click what to use it on.', hintX, 775, 13, '#8a8468', 'left', '400');
  }
}

// Pulsing gold sparkles over takeable items / interactive hotspots.
function drawSparkles(ctx, s, t) {
  const takeable = ['study-key', 'study-cloth', 'dock-matches', 'dock-crank', 'cellar-oil', 'dock-rocks', 'study-books', 'lamp-glass'];
  for (const h of visibleHotspots(s)) {
    if (!takeable.includes(h.id)) continue;
    const [cx, cy] = h.circle ? [h.circle[0], h.circle[1]] : [h.rect[0] + h.rect[2] / 2, h.rect[1] + h.rect[3] / 2];
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + cx);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * pulse;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(cx, cy - (h.rect ? h.rect[3] / 2 + 12 : 0), 5 + 2 * pulse, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function drawHover(ctx, s) {
  const h = s.hover;
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  if (h.circle) {
    ctx.beginPath(); ctx.arc(h.circle[0], h.circle[1], h.circle[2] + 4, 0, 7); ctx.stroke();
  } else {
    rr(ctx, h.rect[0] - 4, h.rect[1] - 4, h.rect[2] + 8, h.rect[3] + 8, 8); ctx.stroke();
  }
  ctx.restore();
  // tooltip
  ctx.fillStyle = 'rgba(10,12,20,0.9)';
  const label = h.label;
  ctx.font = '600 14px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 20;
  const tx = Math.min(Math.max(s.mouseX + 14, 8), W - w - 8);
  const ty = Math.min(s.mouseY + 14, H - 34);
  rr(ctx, tx, ty, w, 26, 6); ctx.fill();
  text(ctx, label, tx + 10, ty + 14, 14, '#ffe9a8');
}

// ---------------------------------------------------------------- screens

function drawTitle(ctx, t) {
  sky(ctx, t, true);
  sea(ctx, t, 560);
  lighthouse(ctx, t, 640, 700, 420, false, false);
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE KEEPER\u2019S LIGHT', 640, 240, 64, '#f0e8d0', 'center', '800');
  text(ctx, 'A point-and-click lighthouse adventure', 640, 300, 22, '#cbbf9f', 'center', '400');
  text(ctx, 'The lamp is dark. The storm is coming. The SS Meridian is out there.', 640, 350, 18, '#9fb4d8', 'center', '400');
  text(ctx, 'Find the oil, clean the lens, light the lamp — before the ship reaches the rocks.', 640, 382, 18, '#9fb4d8', 'center', '400');
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK TO BEGIN', 640, 470, 26, '#ffd98a', 'center');
  ctx.restore();
  text(ctx, 'Click things to investigate and pick them up  ·  Click an inventory item, then click what to use it on', 640, 540, 15, '#8a8468', 'center', '400');
  text(ctx, 'Three shards of sea glass hide in the tower — find them all for the golden ending.', 640, 570, 15, '#8a8468', 'center', '400');
  text(ctx, 'Storm clock: 8:00  ·  Best ending needs a clean lens, a turning beam and 3 sea glass.', 640, 610, 14, '#8a8468', 'center', '400');
}

function drawEnd(ctx, s, t) {
  ctx.fillStyle = '#0a0e1a';
  ctx.fillRect(0, 0, W, H);
  sky(ctx, t, s.ending === 'lost');
  if (s.ending !== 'lost') {
    lighthouse(ctx, t, 640, 700, 420, true, true);
  } else {
    sea(ctx, t, 560);
    lighthouse(ctx, t, 640, 700, 420, false, false);
  }
  ctx.fillStyle = 'rgba(8,10,18,0.62)';
  ctx.fillRect(0, 0, W, H);
  const title = s.endLines[0] ?? '';
  text(ctx, title, 640, 200, 52, s.ending === 'gold' ? '#ffd98a' : s.ending === 'lost' ? '#ff6a4d' : '#f0e8d0', 'center', '800');
  let y = 280;
  // Paragraphs are every line but the first (title) and the last (score breakdown).
  for (const line of s.endLines.slice(1, -1)) {
    const words = line.split(' ');
    let row = '';
    for (const word of words) {
      if (ctx.measureText(row + ' ' + word).width > 900) {
        text(ctx, row, 640, y, 18, '#d8d2ba', 'center', '400');
        y += 30;
        row = word;
      } else {
        row = row ? row + ' ' + word : word;
      }
    }
    if (row) { text(ctx, row, 640, y, 18, '#d8d2ba', 'center', '400'); y += 30; }
    y += 12;
  }
  // Last line is the score breakdown ("Final score: N (...)") — show the
  // bonus part once, then the big total, instead of printing the score twice.
  const lastLine = s.endLines[s.endLines.length - 1] ?? '';
  const bonus = lastLine.replace(/^Final score: \d+\s*/, '');
  if (bonus) text(ctx, bonus, 640, y + 8, 17, '#cbbf9f', 'center', '400');
  text(ctx, `FINAL SCORE  ${s.endScore}`, 640, y + 48, 26, '#ffd98a', 'center');
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK TO PLAY AGAIN', 640, y + 90, 20, '#cbbf9f', 'center');
  ctx.restore();
}

// ---------------------------------------------------------------- entry

export function render(ctx, s, t) {
  ctx.clearRect(0, 0, W, H);
  if (s.mode === 'title') { drawTitle(ctx, t); return; }
  if (s.mode === 'end') { drawEnd(ctx, s, t); return; }
  if (s.scene === 'dock') drawDock(ctx, s, t);
  else if (s.scene === 'study') drawStudy(ctx, s, t);
  else if (s.scene === 'cellar') drawCellar(ctx, s, t);
  else if (s.scene === 'lamp') drawLamp(ctx, s, t);
  drawSparkles(ctx, s, t);
  drawHUD(ctx, s);
  drawLog(ctx, s);
  drawInventory(ctx, s);
  drawHover(ctx, s);
}
