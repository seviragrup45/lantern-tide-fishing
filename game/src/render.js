// All drawing: dusk pier scene, stylised geometric fish, HUD, log panel,
// meters and screens. Pure canvas, no images, no fonts to load.
import { W, H, PANEL_X, WATER_Y, ROD_BASE, rodTip, dayValue, dayTarget, castsPerDay, safeZone, fightFishPos, UPGRADES } from './world.js';
import { SPECIES, RARITY, speciesById, zoneOfX, ZONE_NAMES } from './fish.js';
import { hash01 } from './random.js';
import { getButtons } from './ui.js';

const INK = '#f7f3e8', DIM = '#c9d4e3', GOLD = '#ffd54f';
const font = (size, weight = 700) => `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function text(c, s, x, y, size, color = INK, align = 'left', weight = 700) {
  c.font = font(size, weight); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function shadowText(c, s, x, y, size, color = INK, align = 'center') {
  c.save(); c.shadowColor = 'rgba(10,10,30,.75)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  text(c, s, x, y, size, color, align, 800); c.restore();
}

// ---- the fish ------------------------------------------------------------
// Stylised geometric fish: bezier body, forked tail, fins, dot eye, pattern.
export function drawFish(c, sp, x, y, len, angle = 0, flip = 1, alpha = 1, silhouette = null) {
  const hgt = len * sp.shape;
  c.save();
  c.translate(x, y); c.rotate(angle); c.scale(flip, 1); c.globalAlpha = alpha;
  const body = silhouette || sp.body, belly = silhouette || sp.belly, fin = silhouette || sp.fin;
  if (sp.pattern === 'glow' && !silhouette) { c.shadowColor = '#ffd54f'; c.shadowBlur = 26; }

  // tail (forked)
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-len * 0.38, 0);
  c.lineTo(-len * 0.62, -hgt * 0.62);
  c.quadraticCurveTo(-len * 0.5, 0, -len * 0.62, hgt * 0.62);
  c.closePath(); c.fill();
  // dorsal fin
  c.beginPath();
  c.moveTo(-len * 0.18, -hgt * 0.42);
  c.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.2, -hgt * 0.4);
  c.quadraticCurveTo(0, -hgt * 0.28, -len * 0.18, -hgt * 0.42);
  c.fill();
  // body
  const bodyPath = () => {
    c.beginPath();
    c.moveTo(len * 0.52, 0);
    c.bezierCurveTo(len * 0.3, -hgt * 0.62, -len * 0.22, -hgt * 0.58, -len * 0.42, 0);
    c.bezierCurveTo(-len * 0.22, hgt * 0.58, len * 0.3, hgt * 0.62, len * 0.52, 0);
    c.closePath();
  };
  const grad = c.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  bodyPath(); c.fillStyle = grad; c.fill();
  c.shadowBlur = 0;

  if (!silhouette) {
    c.save(); bodyPath(); c.clip();
    if (sp.pattern === 'stripes') {
      c.fillStyle = 'rgba(90,45,10,.45)';
      for (let i = 0; i < 4; i++) {
        const bx = -len * 0.28 + i * len * 0.17;
        c.beginPath(); c.ellipse(bx, 0, len * 0.035, hgt * 0.6, 0.25, 0, 7); c.fill();
      }
    } else if (sp.pattern === 'spots') {
      c.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 14; i++) {
        const px = -len * 0.36 + hash01(i * 7 + len) * len * 0.72;
        const py = (hash01(i * 13 + 3) - 0.5) * hgt * 0.8;
        c.beginPath(); c.arc(px, py, len * 0.022 + hash01(i) * len * 0.02, 0, 7); c.fill();
      }
    } else if (sp.pattern === 'scales') {
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = Math.max(1.4, len * 0.012);
      for (let row = -2; row <= 2; row++) for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(-len * 0.32 + i * len * 0.13 + (row % 2) * len * 0.06, row * hgt * 0.2, len * 0.075, 0.15, Math.PI - 0.15);
        c.stroke();
      }
    } else if (sp.pattern === 'blotch') {
      c.fillStyle = '#e4572e';
      const blobs = [[-0.24, -0.12, 0.16], [0.02, 0.16, 0.2], [0.26, -0.18, 0.13], [-0.02, -0.3, 0.11]];
      for (const [bx, by, br] of blobs) {
        c.beginPath(); c.ellipse(bx * len, by * hgt, br * len * 0.62, br * hgt * 0.85, 0.4, 0, 7); c.fill();
      }
    } else if (sp.pattern === 'glow') {
      c.fillStyle = '#ffd54f';
      for (let i = 0; i < 6; i++) {
        c.beginPath(); c.arc(-len * 0.34 + i * len * 0.14, Math.sin(i * 1.7) * hgt * 0.14, len * 0.03, 0, 7); c.fill();
      }
    }
    // top sheen
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.beginPath(); c.ellipse(len * 0.05, -hgt * 0.34, len * 0.34, hgt * 0.13, -0.06, 0, 7); c.fill();
    c.restore();
    // gill + pectoral fin + eye
    c.strokeStyle = 'rgba(20,30,50,.35)'; c.lineWidth = Math.max(1.6, len * 0.014);
    c.beginPath(); c.arc(len * 0.3, 0, hgt * 0.36, -1.15, 1.15); c.stroke();
    c.fillStyle = fin; c.globalAlpha = alpha * 0.9;
    c.beginPath();
    c.moveTo(len * 0.16, hgt * 0.14);
    c.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.14, hgt * 0.5);
    c.quadraticCurveTo(len * 0.02, hgt * 0.2, len * 0.16, hgt * 0.14);
    c.fill(); c.globalAlpha = alpha;
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(len * 0.38, -hgt * 0.14, Math.max(2.2, len * 0.034), 0, 7); c.fill();
    c.fillStyle = '#16202e';
    c.beginPath(); c.arc(len * 0.392, -hgt * 0.14, Math.max(1.4, len * 0.02), 0, 7); c.fill();
  }
  c.restore();
}

// ---- scene ---------------------------------------------------------------
function drawScene(c, g) {
  const t = g.time;
  // sky
  const sky = c.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, '#1d2447'); sky.addColorStop(0.45, '#4a3a6e');
  sky.addColorStop(0.78, '#b45a7d'); sky.addColorStop(1, '#f2a65a');
  c.fillStyle = sky; c.fillRect(0, 0, PANEL_X, WATER_Y);
  // early stars
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 46; i++) {
    const sx = hash01(i * 3) * PANEL_X, sy = hash01(i * 7) * 190;
    c.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    c.fillRect(sx, sy, 2, 2);
  }
  c.globalAlpha = 1;
  // sun low on the horizon + glow
  const sunX = 884, sunY = WATER_Y - 30;
  const glow = c.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,196,96,.85)'); glow.addColorStop(1, 'rgba(255,150,80,0)');
  c.fillStyle = glow; c.fillRect(sunX - 270, sunY - 270, 540, 540);
  c.fillStyle = '#ffd98a';
  c.beginPath(); c.arc(sunX, sunY, 44, 0, 7); c.fill();
  c.fillStyle = '#fff0c0';
  c.beginPath(); c.arc(sunX, sunY, 36, 0, 7); c.fill();
  // clouds
  c.fillStyle = 'rgba(255,205,190,.22)';
  for (const [cx, cy, s] of [[180, 96, 1], [520, 64, 0.8], [860, 128, 1.15], [380, 168, 0.65]]) {
    const drift = ((t * 4 * s + cx) % (PANEL_X + 240)) - 120;
    for (const [ox, oy, r] of [[0, 0, 42], [44, 6, 32], [-46, 8, 30], [8, -14, 30]]) {
      c.beginPath(); c.ellipse(drift + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.42, 0, 0, 7); c.fill();
    }
  }
  // distant birds, tiny abstract Vs
  c.strokeStyle = 'rgba(30,30,60,.75)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = 600 + i * 54 + Math.sin(t * 0.4 + i) * 8, by = 118 + (i % 2) * 26 + Math.sin(t * 1.6 + i * 2) * 3;
    const flap = 5 + Math.sin(t * 6 + i * 1.7) * 3;
    c.beginPath();
    c.moveTo(bx - 11, by - flap); c.quadraticCurveTo(bx, by + 3, bx, by);
    c.quadraticCurveTo(bx, by + 3, bx + 11, by - flap); c.stroke();
  }
  // hills, two silhouette layers
  const hill = (base, amp, color, seed) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, WATER_Y);
    for (let x = 0; x <= PANEL_X; x += 28) {
      c.lineTo(x, base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - hash01(x + seed) * 12);
    }
    c.lineTo(PANEL_X, WATER_Y); c.closePath(); c.fill();
  };
  hill(WATER_Y - 58, 74, 'rgba(58,48,96,.85)', 2);
  hill(WATER_Y - 14, 46, '#2e2a52', 7);

  // water
  const water = c.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, '#2a6b8a'); water.addColorStop(0.25, '#1d4e6b'); water.addColorStop(1, '#0b2740');
  c.fillStyle = water; c.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // light rays under the surface
  c.fillStyle = 'rgba(255,214,140,.06)';
  for (let i = 0; i < 5; i++) {
    const rx = 560 + i * 96 + Math.sin(t * 0.5 + i) * 10;
    c.beginPath(); c.moveTo(rx, WATER_Y); c.lineTo(rx + 44, WATER_Y);
    c.lineTo(rx + 110, H); c.lineTo(rx + 30, H); c.closePath(); c.fill();
  }
  // ambient fish silhouettes
  const sil = ['#123c55', '#17465f', '#0f3449', '#1a4f68', '#143f58'];
  for (const f of g.ambient) {
    const sp = { shape: 0.42, pattern: 'plain', body: '', belly: '', fin: '' };
    drawFish(c, sp, f.x, f.y + Math.sin(t * 1.8 + f.phase) * 6, f.size,
      Math.sin(t * 2.4 + f.phase) * 0.08, f.dir, 0.75, sil[f.hue]);
  }
  // bubbles
  c.strokeStyle = 'rgba(200,235,255,.5)'; c.lineWidth = 1.2;
  for (const b of g.bubbles) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke(); }
  // sun glitter path + wave strokes
  for (let i = 0; i < 34; i++) {
    const gy = WATER_Y + 10 + i * 7.4;
    const spread = 26 + i * 3.4;
    const gx = sunX + (hash01(i * 11 + Math.floor(t * 2)) - 0.5) * 2 * spread;
    c.strokeStyle = `rgba(255,205,120,${0.5 - i * 0.012})`; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(gx - 14 - hash01(i) * 22, gy); c.lineTo(gx + 14 + hash01(i * 3) * 22, gy); c.stroke();
  }
  c.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    c.strokeStyle = `rgba(170,220,245,${0.2 - row * 0.02})`;
    c.beginPath();
    for (let x = 0; x <= PANEL_X; x += 16) {
      const y = WATER_Y + 16 + row * 42 + Math.sin(x * 0.02 + t * 1.7 + row * 1.4) * 3.2;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
  // surface line
  c.fillStyle = 'rgba(255,225,180,.75)'; c.fillRect(0, WATER_Y - 1.5, PANEL_X, 3);
  // lily pads drifting on the surface
  for (const [lx, s] of [[612, 1], [668, 0.7], [398, 0.8]]) {
    const bobY = WATER_Y + 12 + Math.sin(t * 1.6 + lx) * 2.5;
    c.fillStyle = '#2e6b4f';
    c.beginPath(); c.ellipse(lx, bobY, 34 * s, 9 * s, 0, 0.35, Math.PI * 2 - 0.35); c.fill();
    c.fillStyle = '#3d8a66';
    c.beginPath(); c.ellipse(lx - 4 * s, bobY - 2, 24 * s, 6 * s, 0, 0.35, Math.PI * 2 - 0.35); c.fill();
    if (s === 1) {
      c.fillStyle = '#ffb7d5';
      for (let p = 0; p < 5; p++) {
        c.beginPath();
        c.ellipse(lx + 12 + Math.cos(p * 1.26) * 6, bobY - 7 + Math.sin(p * 1.26) * 3.4, 6, 3.6, p * 1.26, 0, 7);
        c.fill();
      }
      c.fillStyle = GOLD; c.beginPath(); c.arc(lx + 12, bobY - 7, 3.4, 0, 7); c.fill();
    }
  }

  drawReeds(c, g, 968, 1); drawReeds(c, g, 24, 0.8);
  drawDock(c, g);
  drawRipples(c, g);
}

function drawReeds(c, g, baseX, s) {
  c.strokeStyle = '#1e3d33'; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = baseX + (hash01(i * 5 + baseX) - 0.5) * 52;
    const hgt = (86 + hash01(i * 9) * 70) * s;
    const sway = Math.sin(g.time * 1.3 + i * 1.7) * 6;
    c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(x, WATER_Y + 26);
    c.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt);
    c.stroke();
    if (i % 3 === 0) { // cattail head
      c.fillStyle = '#5a3d24';
      c.beginPath(); c.ellipse(x + sway, WATER_Y + 20 - hgt, 5, 15, sway * 0.02, 0, 7); c.fill();
    }
  }
}

function drawDock(c, g) {
  const t = g.time;
  // posts into the water
  c.fillStyle = '#4a3320';
  for (const px of [36, 150, 262]) c.fillRect(px, 408, 17, 150);
  c.fillStyle = 'rgba(255,255,255,.08)';
  for (const px of [36, 150, 262]) c.fillRect(px, 408, 5, 150);
  // deck planks
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#7a5636' : '#86623d';
    c.fillRect(0, 396 + i * 5, 306, 5);
  }
  c.fillStyle = '#5f4128'; c.fillRect(0, 424, 306, 9);
  c.strokeStyle = 'rgba(40,24,12,.5)'; c.lineWidth = 1.6;
  for (let x = 34; x < 306; x += 38) { c.beginPath(); c.moveTo(x, 396); c.lineTo(x, 426); c.stroke(); }
  // crate + bucket + coiled rope
  c.fillStyle = '#8a6a42'; c.fillRect(28, 352, 52, 44);
  c.strokeStyle = '#5f4526'; c.lineWidth = 3; c.strokeRect(28, 352, 52, 44);
  c.beginPath(); c.moveTo(28, 352); c.lineTo(80, 396); c.moveTo(80, 352); c.lineTo(28, 396); c.stroke();
  c.fillStyle = '#3f6d8e';
  c.beginPath(); c.moveTo(96, 362); c.lineTo(132, 362); c.lineTo(127, 396); c.lineTo(101, 396); c.closePath(); c.fill();
  c.fillStyle = '#7fc4e8'; c.beginPath(); c.ellipse(114, 362, 18, 4.5, 0, 0, 7); c.fill();
  c.strokeStyle = '#c9a86a'; c.lineWidth = 4;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(248, 392 - i * 3, 24 - i * 5, 7 - i, 0, 0, 7); c.stroke(); }
  // lantern posts with warm glow (the pier's namesake)
  for (const lx of [66, 282]) {
    c.fillStyle = '#3c2a18'; c.fillRect(lx - 4, 268, 8, 130);
    const flicker = 0.9 + Math.sin(t * 9 + lx) * 0.06 + Math.sin(t * 23 + lx) * 0.04;
    const glow = c.createRadialGradient(lx, 252, 4, lx, 252, 92 * flicker);
    glow.addColorStop(0, 'rgba(255,190,90,.75)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = glow; c.fillRect(lx - 96, 156, 192, 192);
    c.fillStyle = '#2c1e10'; rr(c, lx - 15, 230, 30, 42, 6); c.fill();
    c.fillStyle = '#ffca6a'; rr(c, lx - 10, 236, 20, 30, 4); c.fill();
    c.fillStyle = '#fff3cf'; rr(c, lx - 5, 242, 10, 18, 3); c.fill();
    c.fillStyle = '#2c1e10';
    c.beginPath(); c.moveTo(lx - 19, 232); c.lineTo(lx + 19, 232); c.lineTo(lx, 216); c.closePath(); c.fill();
  }
  // string of small lights between the posts
  c.strokeStyle = 'rgba(30,20,10,.8)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(66, 224);
  c.quadraticCurveTo(174, 262, 282, 224); c.stroke();
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    const x = (1 - u) * (1 - u) * 66 + 2 * (1 - u) * u * 174 + u * u * 282;
    const y = (1 - u) * (1 - u) * 224 + 2 * (1 - u) * u * 262 + u * u * 224;
    const cols = ['#ffd54f', '#ff9e7d', '#8be0d4', '#ffb7d5'];
    c.fillStyle = cols[i % 4];
    c.shadowColor = cols[i % 4]; c.shadowBlur = 12;
    c.beginPath(); c.arc(x, y + 7, 4.6, 0, 7); c.fill();
    c.shadowBlur = 0;
  }
}

function drawRipples(c, g) {
  for (const r of g.ripples) {
    c.strokeStyle = `rgba(220,245,255,${r.a})`; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7); c.stroke();
    c.beginPath(); c.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, 7); c.stroke();
  }
  c.fillStyle = 'rgba(235,250,255,.92)';
  for (const p of g.splashes) { c.beginPath(); c.arc(p.x, p.y, 3, 0, 7); c.fill(); }
}

// Rod, line, bobber / hooked fish.
function drawTackle(c, g) {
  const tip = rodTip(g);
  // where the line ends
  let end = null, sag = 60;
  if (g.phase === 'flying' || g.phase === 'waiting') { end = { x: g.bobber.x, y: g.bobber.y }; sag = 46; }
  if (g.phase === 'fight' || g.phase === 'catch') {
    const p = fightFishPos(g);
    // line ties to the mouth: head-up in the catch lift, head-left in the fight
    end = g.phase === 'catch' ? { x: p.x + 84, y: p.y - 60 } : { x: p.x - 58, y: p.y - 6 };
    sag = g.phase === 'catch' ? 14 : Math.max(4, 44 - g.fight.tension * 0.44);
  }
  if (g.phase === 'aim' || g.phase === 'charging') {
    end = { x: tip.x + 16, y: tip.y + 58 + Math.sin(g.time * 2) * 4 }; sag = 8;
  }
  if (end) {
    c.strokeStyle = 'rgba(250,250,240,.92)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    c.stroke();
  }
  // rod: tapered, bent toward the tip
  const bendX = (ROD_BASE.x + tip.x) / 2 - 14, bendY = (ROD_BASE.y + tip.y) / 2 - 26;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const u0 = i / 7, u1 = (i + 1) / 7;
    const pt = (u) => ({
      x: (1 - u) * (1 - u) * ROD_BASE.x + 2 * (1 - u) * u * bendX + u * u * tip.x,
      y: (1 - u) * (1 - u) * ROD_BASE.y + 2 * (1 - u) * u * bendY + u * u * tip.y,
    });
    const a = pt(u0), b = pt(u1);
    c.strokeStyle = i < 2 ? '#5a3d22' : '#31435c';
    c.lineWidth = 7 - i * 0.85;
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  // reel + handle + rod rest
  c.fillStyle = '#22303f'; c.beginPath(); c.arc(ROD_BASE.x + 6, ROD_BASE.y + 12, 13, 0, 7); c.fill();
  c.strokeStyle = '#c9d4e3'; c.lineWidth = 3;
  c.beginPath(); c.arc(ROD_BASE.x + 6, ROD_BASE.y + 12, 8, 0, 7); c.stroke();
  c.fillStyle = '#3c2a18'; c.fillRect(ROD_BASE.x - 6, ROD_BASE.y - 2, 10, 34);

  if (g.phase === 'flying' || g.phase === 'waiting' || g.phase === 'aim' || g.phase === 'charging') {
    const bx = end.x, by = end.y;
    const dip = g.phase === 'waiting' && g.wait.state === 'bite' ? 13
      : g.phase === 'waiting' && g.wait.state === 'nibble' ? Math.sin(g.time * 26) * 3.5 : Math.sin(g.time * 2.6) * 2;
    c.fillStyle = '#e63946';
    c.beginPath(); c.arc(bx, by + dip, 10, Math.PI, 0); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(bx, by + dip, 10, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(20,30,50,.4)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(bx, by + dip, 10, 0, 7); c.stroke();
    c.fillStyle = '#e63946'; c.fillRect(bx - 2, by + dip - 19, 4, 10);
  }
  if (g.phase === 'waiting') {
    const w = g.wait;
    // the curious fish nosing toward the bobber
    const sp = speciesById('trout');
    drawFish(c, sp, w.fishX, WATER_Y + 44 + Math.sin(g.time * 3) * 4, 74,
      Math.sin(g.time * 4) * 0.07, -1, 0.88);
    if (w.state === 'nibble') {
      shadowText(c, '!?', g.castX, WATER_Y - 52, 34, '#ffe9a8');
    } else if (w.state === 'bite') {
      const bounce = Math.abs(Math.sin(g.time * 10)) * 10;
      c.fillStyle = '#e63946';
      c.beginPath(); c.arc(g.castX, WATER_Y - 78 - bounce, 27, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
      text(c, '!', g.castX, WATER_Y - 77 - bounce, 40, '#fff', 'center', 900);
    }
  }
  if (g.phase === 'fight' || g.phase === 'catch') {
    const p = fightFishPos(g);
    const sp = speciesById(g.hooked.speciesId);
    const len = 120 + g.hooked.sizeT * 110;
    const wiggle = g.phase === 'catch' ? Math.sin(g.time * 9) * 0.16 : 0;
    drawFish(c, sp, p.x, p.y, len, p.angle + wiggle, g.phase === 'catch' ? 1 : -1);
    if (g.phase === 'fight' && p.y > WATER_Y - 6) {
      c.strokeStyle = 'rgba(220,245,255,.6)'; c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(p.x, WATER_Y + 8, 54, 13, 0, 0, 7); c.stroke();
    }
  }
}

// ---- HUD + log panel -----------------------------------------------------
function coin(c, x, y, r = 11) {
  c.fillStyle = '#f4c542'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = '#b8860b'; c.lineWidth = 2.4; c.stroke();
  text(c, 'c', x, y + 1, r * 1.25, '#8a5a00', 'center', 900);
}

function drawHud(c, g) {
  c.fillStyle = 'rgba(16,20,42,.88)'; c.fillRect(0, 0, W, 56);
  c.fillStyle = 'rgba(255,213,79,.5)'; c.fillRect(0, 56, W, 2);
  text(c, `DAY ${g.day} / 3`, 22, 29, 25, GOLD);
  // casts left as bobber dots
  text(c, 'Casts', 150, 29, 19, DIM);
  for (let i = 0; i < castsPerDay(g); i++) {
    const x = 212 + i * 24;
    c.fillStyle = i < g.castsLeft ? '#e63946' : 'rgba(255,255,255,.18)';
    c.beginPath(); c.arc(x, 24, 8, Math.PI, 0); c.fill();
    c.fillStyle = i < g.castsLeft ? '#fff' : 'rgba(255,255,255,.12)';
    c.beginPath(); c.arc(x, 24, 8, 0, Math.PI); c.fill();
  }
  coin(c, 448, 28);
  text(c, `${g.coins}`, 468, 29, 25);
  text(c, `Caught today: ${g.log.length}`, 548, 29, 21, DIM);
  // target progress
  const v = dayValue(g), target = dayTarget(g);
  text(c, `Target ${v} / ${target}c`, 968, 19, 18, v >= target ? '#8be08b' : DIM, 'right');
  c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, 788, 33, 180, 11, 5); c.fill();
  c.fillStyle = v >= target ? '#69c96b' : GOLD;
  rr(c, 788, 33, Math.max(10, 180 * Math.min(1, v / target)), 11, 5); c.fill();
  text(c, 'P pause · R restart', 1258, 29, 16, DIM, 'right', 600);
}

function drawLogPanel(c, g) {
  const x = PANEL_X;
  const grad = c.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#232a4a'); grad.addColorStop(1, '#171d38');
  c.fillStyle = grad; c.fillRect(x, 58, W - x, H - 58);
  c.fillStyle = 'rgba(255,213,79,.65)'; c.fillRect(x, 58, 3, H - 58);
  text(c, "TODAY'S LOG", x + 20, 86, 24, GOLD);
  text(c, `Day ${g.day} · target ${dayTarget(g)}c`, x + 20, 114, 17, DIM, 'left', 600);

  const rows = g.log.slice(-10);
  if (!rows.length) {
    text(c, 'No fish yet.', x + 20, 168, 19, DIM, 'left', 600);
    text(c, 'Cast far for rarer fish!', x + 20, 196, 17, DIM, 'left', 600);
  }
  rows.forEach((f, i) => {
    const y = 146 + i * 37;
    c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.1)';
    rr(c, x + 12, y - 16, W - x - 24, 33, 8); c.fill();
    drawFish(c, speciesById(f.speciesId), x + 40, y + 1, 42, 0, 1);
    text(c, f.name, x + 72, y - 6, 16.5, RARITY[f.rarity].color);
    text(c, `${f.kg.toFixed(2)} kg`, x + 72, y + 11, 14.5, DIM, 'left', 600);
    coin(c, W - 62, y + 1, 9);
    text(c, `${f.value}`, W - 18, y + 1, 19, GOLD, 'right', 800);
  });

  const totalY = 146 + Math.max(rows.length, 2) * 37 + 16;
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + 16, totalY - 22); c.lineTo(W - 16, totalY - 22); c.stroke();
  text(c, "Today's value", x + 20, totalY, 19, DIM);
  coin(c, W - 96, totalY, 12);
  text(c, `${dayValue(g)}`, W - 18, totalY, 30, GOLD, 'right', 900);
  text(c, 'Banked coins', x + 20, totalY + 36, 17, DIM, 'left', 600);
  text(c, `${g.coins}c`, W - 18, totalY + 36, 21, INK, 'right', 800);

  // pier tips fill the panel when the log is short
  if (totalY + 150 < 596) {
    const tipY = totalY + 66;
    c.fillStyle = 'rgba(255,213,79,.1)'; rr(c, x + 12, tipY, W - x - 24, 104, 12); c.fill();
    text(c, 'PIER TIPS', x + 24, tipY + 22, 15, GOLD);
    const tips = ['Deep casts find rarer fish,', 'but they fight much harder.', 'Ease off when it surges!'];
    tips.forEach((s, i) => text(c, s, x + 24, tipY + 48 + i * 22, 15.5, DIM, 'left', 600));
  }

  // upgrade levels
  const upY = Math.max(totalY + 74, 596);
  text(c, 'GEAR', x + 20, upY, 16, DIM);
  UPGRADES.forEach((up, i) => {
    const y = upY + 24 + i * 22;
    text(c, up.name, x + 20, y, 15, INK, 'left', 600);
    for (let p = 0; p < up.max; p++) {
      c.fillStyle = p < g.upgrades[up.id] ? GOLD : 'rgba(255,255,255,.18)';
      c.beginPath(); c.arc(W - 66 + p * 20, y, 6.5, 0, 7); c.fill();
    }
  });
  text(c, `seed ${g.seed}`, W - 18, H - 16, 14, 'rgba(201,212,227,.6)', 'right', 600);
}

// ---- meters + prompts ----------------------------------------------------
function meterShell(c, x, y, w, h) {
  c.fillStyle = 'rgba(13,17,38,.82)'; rr(c, x - 14, y - 34, w + 28, h + 58, 14); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; rr(c, x - 14, y - 34, w + 28, h + 58, 14); c.stroke();
}

function drawPower(c, g) {
  const x = 252, y = 652, w = 500, h = 24;
  meterShell(c, x, y, w, h);
  const zone = ZONE_NAMES[zoneOfX(408 + (g.power / 100) * 500)];
  text(c, `CAST POWER — landing: ${zone}`, x, y - 17, 19, GOLD);
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#69c96b'); grad.addColorStop(0.55, '#ffd54f'); grad.addColorStop(1, '#e4572e');
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x, y, w, h, 8); c.fill();
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  c.fillStyle = grad; c.fillRect(x, y, w * g.power / 100, h); c.restore();
  const nx = x + w * g.power / 100;
  c.fillStyle = '#fff'; rr(c, nx - 3.5, y - 5, 7, h + 10, 3); c.fill();
  // predicted landing ring on the water
  const lx = 408 + (g.power / 100) * (Math.min(952, 872 + g.upgrades.rod * 34) - 408);
  c.strokeStyle = 'rgba(255,213,79,.95)'; c.lineWidth = 3;
  c.setLineDash([8, 7]);
  c.beginPath(); c.ellipse(lx, WATER_Y + 10, 40, 11, 0, 0, 7); c.stroke();
  c.setLineDash([]);
}

function drawTension(c, g) {
  const x = 252, y = 646, w = 500, h = 26;
  const f = g.fight, zone = safeZone(g);
  meterShell(c, x, y, w, h);
  const label = f.surge === 'surge' ? 'LINE TENSION — IT SURGES! EASE OFF!'
    : f.surge === 'warn' ? 'LINE TENSION — it is about to run…'
    : 'LINE TENSION — hold SPACE to reel, release to ease';
  text(c, label, x, y - 17, 19, f.surge === 'surge' ? '#ff8a7d' : GOLD);
  const seg = (from, to, color) => {
    c.fillStyle = color; c.fillRect(x + w * from / 100, y, w * (to - from) / 100, h);
  };
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  seg(0, zone.lo, '#5b6b82'); seg(zone.lo, zone.hi, '#4caf6d');
  seg(zone.hi, 92, '#e8a33d'); seg(92, 100, '#e63946');
  c.restore();
  text(c, 'SLACK', x + w * zone.lo / 200, y + h / 2, 13.5, '#e8eef7', 'center', 800);
  text(c, 'SAFE', x + w * (zone.lo + zone.hi) / 200, y + h / 2, 15, '#0e2b18', 'center', 900);
  text(c, 'SNAP!', x + w * 0.96, y + h / 2, 13.5, '#fff', 'center', 900);
  const nx = x + w * f.tension / 100;
  c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 5;
  rr(c, nx - 4, y - 6, 8, h + 12, 3); c.fill(); c.shadowBlur = 0;
  // distance-to-dock bar above the meter
  const dy = y - 58;
  text(c, 'Fish to dock', x, dy, 16, DIM);
  c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 118, dy - 8, w - 118, 15, 7); c.fill();
  c.fillStyle = '#7fc4e8'; rr(c, x + 118, dy - 8, Math.max(12, (w - 118) * (1 - f.dist)), 15, 7); c.fill();
  drawFish(c, speciesById(g.hooked.speciesId), x + 118 + (w - 118) * (1 - f.dist), dy, 40, 0, -1);
  if (f.dangerT > 0.12) shadowText(c, 'LINE ABOUT TO SNAP!', 502, 150, 40, '#ff6b5e');
  else if (f.slackT > 0.5) shadowText(c, 'TOO SLACK — REEL!', 502, 150, 38, '#ffe9a8');
}

function prompt(c, s, y = 606) {
  c.font = font(23, 800);
  const w = c.measureText(s).width + 44;
  c.fillStyle = 'rgba(13,17,38,.85)'; rr(c, 502 - w / 2, y - 24, w, 48, 24); c.fill();
  c.strokeStyle = 'rgba(255,213,79,.55)'; c.lineWidth = 2; rr(c, 502 - w / 2, y - 24, w, 48, 24); c.stroke();
  text(c, s, 502, y + 1, 23, INK, 'center', 800);
}

function drawZones(c, g) {
  if (!['aim', 'charging'].includes(g.phase)) return;
  const zones = [[492, 'Shallows · easy'], [670, 'Mid-water'], [866, 'Deep · rare!']];
  for (const [x, label] of zones) {
    c.fillStyle = 'rgba(13,17,38,.55)'; rr(c, x - 78, WATER_Y - 44, 156, 30, 15); c.fill();
    text(c, label, x, WATER_Y - 28, 16.5, '#ffe9c4', 'center', 700);
    c.fillStyle = '#e63946'; c.beginPath(); c.arc(x, WATER_Y + 6, 6, Math.PI, 0); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, WATER_Y + 6, 6, 0, Math.PI); c.fill();
  }
}

// ---- screens -------------------------------------------------------------
function drawButton(c, b, primary = true) {
  c.save();
  if (b.disabled) c.globalAlpha = 0.45;
  const grad = c.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (primary) { grad.addColorStop(0, '#ffb74d'); grad.addColorStop(1, '#e67e22'); }
  else { grad.addColorStop(0, '#3a4670'); grad.addColorStop(1, '#28335a'); }
  c.fillStyle = grad; rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.4; rr(c, b.x, b.y, b.w, b.h, 16); c.stroke();
  text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 26, primary ? '#3a2005' : INK, 'center', 900);
  c.restore();
}

function card(c, x, y, w, h) {
  c.fillStyle = 'rgba(18,23,48,.93)'; rr(c, x, y, w, h, 22); c.fill();
  c.strokeStyle = 'rgba(255,213,79,.6)'; c.lineWidth = 2.6; rr(c, x, y, w, h, 22); c.stroke();
}

function drawTitle(c, g) {
  card(c, 92, 84, 820, 560);
  text(c, 'LANTERN TIDE', 502, 152, 74, GOLD, 'center', 900);
  text(c, '— A Fishing Day —', 502, 204, 30, '#ffb7d5', 'center', 700);
  text(c, 'Three dusk days on the pier. Fill the log, beat each day\'s target,', 502, 252, 22, INK, 'center', 600);
  text(c, 'and spend your coins on better gear before the festival.', 502, 282, 22, INK, 'center', 600);
  const steps = [
    ['1  CAST', 'Hold SPACE, release to throw. Far casts reach rarer fish.'],
    ['2  HOOK', 'Ignore the !? nibbles — strike on the big !'],
    ['3  REEL', 'Hold to pull, ease off on surges. Keep tension in the green.'],
    ['4  SELL', 'At day\'s end the log becomes coins for upgrades.'],
  ];
  steps.forEach(([head, body], i) => {
    const y = 322 + i * 38;
    text(c, head, 196, y, 22, GOLD, 'left', 900);
    text(c, body, 330, y, 21, INK, 'left', 600);
  });
  // species teaser row
  SPECIES.slice(0, 6).forEach((sp, i) => {
    drawFish(c, sp, 206 + i * 118, 486, 80, Math.sin(g.time * 2 + i) * 0.08, 1);
  });
  for (const b of getButtons(g)) drawButton(c, b);
  text(c, 'Mouse works too · ↑ ↓ aim · P pause', 502, 618, 17, DIM, 'center', 600);
}

function drawCatch(c, g) {
  const f = g.lastCatch, sp = speciesById(f.speciesId);
  card(c, 536, 128, 420, 432);
  text(c, 'CAUGHT!', 746, 168, 40, GOLD, 'center', 900);
  // rarity pill
  const rc = RARITY[f.rarity].color;
  c.fillStyle = rc; rr(c, 746 - 74, 192, 148, 34, 17); c.fill();
  text(c, f.rarity.toUpperCase(), 746, 210, 19, '#182038', 'center', 900);
  text(c, f.name, 746, 262, 42, INK, 'center', 900);
  drawFish(c, sp, 746, 330, 210, Math.sin(g.time * 3) * 0.05, 1);
  const stats = [[`${f.kg.toFixed(2)} kg`, 'weight'], [`${f.cm} cm`, 'length'], [`${f.value}c`, 'value']];
  stats.forEach(([v, label], i) => {
    const x = 618 + i * 128;
    text(c, v, x, 424, 31, i === 2 ? GOLD : INK, 'center', 900);
    text(c, label, x, 452, 16, DIM, 'center', 600);
  });
  if (g.lastRecord) text(c, '★ New personal record! ★', 746, 492, 23, '#8be08b', 'center', 900);
  text(c, `Today: ${g.log.length} fish · ${dayValue(g)}c of ${dayTarget(g)}c target`, 746, 528, 20, DIM, 'center', 700);
  for (const b of getButtons(g)) drawButton(c, b);
}

function upgradeIcon(c, id, x, y) {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  if (id === 'rod') {
    c.strokeStyle = '#8be0d4'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-26, 22); c.quadraticCurveTo(6, -6, 30, -26); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(30, -26); c.quadraticCurveTo(36, 2, 28, 16); c.stroke();
    c.fillStyle = '#e63946'; c.beginPath(); c.arc(28, 20, 6, 0, 7); c.fill();
  } else if (id === 'line') {
    c.strokeStyle = '#ffd54f'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke();
    c.beginPath(); c.arc(0, 0, 13, 0, 7); c.stroke();
    c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fill();
  } else if (id === 'lure') {
    drawFish(c, speciesById('koi'), 0, 0, 64, -0.4, 1);
  } else {
    c.strokeStyle = '#e0a458'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-28, -8); c.lineTo(28, -8); c.lineTo(20, 26); c.lineTo(-20, 26); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-28, 6); c.lineTo(25, 6); c.moveTo(-24, 17); c.lineTo(22, 17); c.stroke();
    c.beginPath(); c.arc(0, -8, 24, Math.PI, 0); c.stroke();
  }
  c.restore();
}

function drawShop(c, g) {
  card(c, 40, 76, 924, 622);
  const r = g.dayResults[g.day - 1];
  text(c, `DAY ${g.day} COMPLETE`, 502, 118, 42, GOLD, 'center', 900);
  const met = r && r.value >= r.target;
  text(c, met ? `Target smashed! The log sold for ${r.value}c.` : `The log sold for ${r.value}c — target was ${r.target}c.`,
    502, 160, 24, met ? '#8be08b' : INK, 'center', 700);
  // day summary strip
  const cells = [[`${r.caught}`, 'fish caught'], [`${r.value}c`, "day's value"],
    [`${r.target}c`, 'target'], [`${g.coins}c`, 'coins to spend']];
  cells.forEach(([v, label], i) => {
    const x = 176 + i * 218;
    c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x - 96, 188, 192, 84, 14); c.fill();
    text(c, v, x, 220, 36, i === 3 ? GOLD : INK, 'center', 900);
    text(c, label, x, 250, 16.5, DIM, 'center', 600);
  });
  text(c, 'Spend coins on gear for tomorrow:', 502, 306, 23, INK, 'center', 700);
  // upgrade cards (geometry from ui.js buttons)
  for (const b of getButtons(g)) {
    if (!b.id.startsWith('buy:')) { drawButton(c, b); continue; }
    const up = UPGRADES.find((u) => 'buy:' + u.id === b.id);
    const lvl = g.upgrades[up.id];
    c.save();
    if (b.disabled) c.globalAlpha = 0.5;
    c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, b.x, b.y - 118, b.w, b.h + 118, 16); c.fill();
    c.strokeStyle = 'rgba(255,213,79,.45)'; c.lineWidth = 2; rr(c, b.x, b.y - 118, b.w, b.h + 118, 16); c.stroke();
    upgradeIcon(c, up.id, b.x + b.w / 2, b.y - 78);
    text(c, up.name, b.x + b.w / 2, b.y - 30, 22, INK, 'center', 900);
    // level pips
    for (let p = 0; p < up.max; p++) {
      c.fillStyle = p < lvl ? GOLD : 'rgba(255,255,255,.2)';
      c.beginPath(); c.arc(b.x + b.w / 2 + (p - (up.max - 1) / 2) * 24, b.y - 4, 7, 0, 7); c.fill();
    }
    // wrapped description
    const words = up.desc.split(' ');
    let line = '', ly = b.y + 28;
    c.font = font(16.5, 600);
    for (const word of words) {
      if (c.measureText(line + word).width > b.w - 22 && line) {
        text(c, line.trim(), b.x + b.w / 2, ly, 16.5, DIM, 'center', 600); ly += 21; line = '';
      }
      line += word + ' ';
    }
    text(c, line.trim(), b.x + b.w / 2, ly, 16.5, DIM, 'center', 600);
    // price tag
    if (b.cost == null) text(c, 'MAXED', b.x + b.w / 2, b.y + b.h - 20, 21, '#8be08b', 'center', 900);
    else {
      coin(c, b.x + b.w / 2 - 34, b.y + b.h - 20, 11);
      text(c, `${b.cost}c`, b.x + b.w / 2 + 12, b.y + b.h - 20, 24, GOLD, 'center', 900);
    }
    c.restore();
  }
}

function drawFinish(c, g) {
  card(c, 92, 76, 820, 612);
  const met = g.dayResults.filter((r) => r && r.value >= r.target).length;
  text(c, g.won ? 'FESTIVAL CHAMPION!' : 'THE TIDE GOES OUT…', 502, 132, 46, GOLD, 'center', 900);
  text(c, g.won ? 'Your lanterns lit the pier — the village feasts on your catch.'
    : 'A quiet three days. The fish will wait for your return.',
    502, 176, 21, INK, 'center', 600);
  for (let i = 0; i < 3; i++) {
    text(c, '★', 442 + i * 60, 226, 52, i < met ? GOLD : 'rgba(255,255,255,.22)', 'center', 900);
  }
  text(c, `${met} of 3 daily targets met`, 502, 264, 19, DIM, 'center', 600);
  const cells = [[`${g.totalCaught}`, 'fish caught'], [`${g.totalEarned}c`, 'total earned'],
    [`${g.coins}c`, 'coins left'], [g.best ? g.best.name : '—', 'best catch']];
  cells.forEach(([v, label], i) => {
    const x = 222 + i * 188;
    c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x - 86, 296, 172, 92, 14); c.fill();
    text(c, v, x, 332, v.length > 9 ? 23 : 34, INK, 'center', 900);
    text(c, label, x, 364, 16, DIM, 'center', 600);
  });
  if (g.best) {
    drawFish(c, speciesById(g.best.speciesId), 502, 452, 240, Math.sin(g.time * 2.4) * 0.05, 1);
    text(c, `Best: ${g.best.name} · ${g.best.kg.toFixed(2)} kg · ${g.best.value}c`, 502, 522, 22, RARITY[g.best.rarity].color, 'center', 800);
  }
  for (const b of getButtons(g)) drawButton(c, b);
}

// ---- frame ---------------------------------------------------------------
export function render(c, g) {
  drawScene(c, g);
  drawZones(c, g);
  if (g.phase !== 'title') drawTackle(c, g);
  drawLogPanel(c, g);
  drawHud(c, g);

  if (g.phase === 'aim') prompt(c, 'Hold SPACE to charge — release to cast!  (↑ ↓ aim)');
  else if (g.phase === 'charging') { drawPower(c, g); prompt(c, 'Release to cast!', 588); }
  else if (g.phase === 'waiting') {
    prompt(c, g.wait.state === 'bite' ? 'BITE! Press SPACE!' : 'Wait for it… strike on the big !');
  } else if (g.phase === 'fight') drawTension(c, g);
  else if (g.phase === 'catch') drawCatch(c, g);
  else if (g.phase === 'title') drawTitle(c, g);
  else if (g.phase === 'shop') drawShop(c, g);
  else if (g.phase === 'finish') drawFinish(c, g);

  if (g.banner && !['title', 'shop', 'finish'].includes(g.phase)) {
    const a = Math.min(1, g.banner.t / 0.5);
    c.save(); c.globalAlpha = a;
    shadowText(c, g.banner.text, 502, 104, 38, GOLD);
    if (g.banner.sub) shadowText(c, g.banner.sub, 502, 140, 21, INK);
    c.restore();
  }
  if (g.paused) {
    c.fillStyle = 'rgba(10,13,32,.66)'; c.fillRect(0, 0, PANEL_X, H);
    shadowText(c, 'PAUSED', 502, 330, 56, GOLD);
    shadowText(c, 'Press P to keep fishing', 502, 382, 24, INK);
  }
}
