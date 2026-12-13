// Game state and rules for Lantern Tide. No DOM here: the same module
// drives the browser loop, the ?shot= scenes, and the Node logic tests.
import { makeRng } from './random.js';
import { rollFish, zoneOfX } from './fish.js';

export const W = 1280, H = 720;
export const PANEL_X = 1004;          // right-hand log panel starts here
export const WATER_Y = 452;           // surface line
export const ROD_BASE = { x: 196, y: 398 };
export const DAY_TARGETS = [150, 240, 340];

export const UPGRADES = [
  { id: 'rod',    name: 'Better Rod',    icon: 'rod',    max: 3, costs: [60, 110, 180],
    desc: 'Cast farther into deep water' },
  { id: 'line',   name: 'Strong Line',   icon: 'line',   max: 3, costs: [50, 95, 160],
    desc: 'Wider safe tension, harder to snap' },
  { id: 'lure',   name: 'Lucky Lure',    icon: 'lure',   max: 3, costs: [55, 105, 175],
    desc: 'Faster bites, rarer fish' },
  { id: 'basket', name: 'Bigger Basket', icon: 'basket', max: 2, costs: [70, 140],
    desc: '+2 casts every day' },
];

export function createGame(seed = 1) {
  const g = {
    seed, rng: makeRng(seed), time: 0, phase: 'title', paused: false,
    day: 1, coins: 40, castsLeft: 8, log: [], dayResults: [],
    upgrades: { rod: 0, line: 0, lure: 0, basket: 0 },
    totalCaught: 0, totalEarned: 0, best: null, records: {},
    power: 0, powerDir: 1, aim: 0, // aim angle, degrees -18..18
    bobber: { x: 330, y: 300, t: 0, fromX: 0, toX: 0, dur: 1 },
    castX: 0, wait: null, hooked: null, fight: null,
    lastCatch: null, lastRecord: false, banner: null, resultT: 0,
    ripples: [], splashes: [], soldToday: false, won: false,
    ambient: [], bubbles: [],
  };
  for (let i = 0; i < 7; i++) {
    g.ambient.push({
      x: g.rng.range(320, 960), y: g.rng.range(510, 660),
      dir: g.rng.chance(0.5) ? 1 : -1, speed: g.rng.range(14, 34),
      size: g.rng.range(26, 58), hue: g.rng.int(0, 4), phase: g.rng.range(0, 6),
    });
  }
  for (let i = 0; i < 26; i++) {
    g.bubbles.push({ x: g.rng.range(280, 980), y: g.rng.range(470, 710), r: g.rng.range(1.5, 4), s: g.rng.range(9, 26) });
  }
  return g;
}

export const castsPerDay = (g) => 8 + g.upgrades.basket * 2;
export const dayValue = (g) => g.log.reduce((s, f) => s + f.value, 0);
export const dayTarget = (g) => DAY_TARGETS[g.day - 1];
export const maxCastX = (g) => Math.min(952, 872 + g.upgrades.rod * 34);
export const safeZone = (g) => ({ lo: 18, hi: 78 + g.upgrades.line * 5 });

export function startRun(g) {
  const fresh = createGame(g.seed);
  Object.assign(g, fresh, { phase: 'aim' });
  startDay(g);
  banner(g, 'Day 1 — Dawn at Lantern Pier', `Catch ${DAY_TARGETS[0]}c of fish before your casts run out`);
}

export function startDay(g) {
  g.log = []; g.castsLeft = castsPerDay(g); g.soldToday = false;
  g.hooked = null; g.fight = null; g.wait = null; g.power = 0;
  g.phase = 'aim';
}

function banner(g, text, sub = '', t = 2.6) { g.banner = { text, sub, t }; }

export function rodTip(g) {
  const bend = g.phase === 'fight' ? g.fight.tension / 100 * 46
    : g.phase === 'charging' ? g.power / 100 * 26
    : g.phase === 'catch' ? 30 : 8;
  return { x: 338 - bend * 0.55, y: 252 + bend };
}

// ---- casting -------------------------------------------------------------
export function beginCharge(g) {
  if (g.phase !== 'aim') return;
  g.phase = 'charging'; g.power = 0; g.powerDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const frac = g.power / 100;
  const reach = 408 + frac * (maxCastX(g) - 408);
  g.castX = Math.round(reach * (1 + g.aim * 0.0016));
  const tip = rodTip(g);
  g.bobber = { x: tip.x, y: tip.y, t: 0, fromX: tip.x, toX: g.castX, dur: 0.65 + frac * 0.55 };
  g.castsLeft -= 1;
  g.phase = 'flying';
}

function landBobber(g) {
  g.bobber.x = g.castX; g.bobber.y = WATER_Y + 4;
  splash(g, g.castX, WATER_Y + 6, 14);
  ripple(g, g.castX, WATER_Y + 8, 46);
  const lure = g.upgrades.lure;
  const biteAt = g.rng.range(2.4, 5.6) / (1 + lure * 0.2);
  const nibbles = [];
  const n = g.rng.int(1, 3);
  for (let i = 0; i < n; i++) nibbles.push(biteAt * g.rng.range(0.25, 0.85));
  g.wait = {
    t: 0, biteAt, nibbles: nibbles.sort((a, b) => a - b),
    // Hook window: tight enough that the bite must be watched, not spammed;
    // each Lucky Lure level buys a little more reaction time.
    state: 'idle', stateT: 0, window: 0.88 + lure * 0.1,
    fishX: Math.min(970, g.castX + g.rng.range(150, 240)),
  };
  g.phase = 'waiting';
}

// ---- bite & hook ---------------------------------------------------------
export function pressHook(g) {
  if (g.phase !== 'waiting') return 'none';
  if (g.wait.state === 'bite') {
    g.hooked = rollFish(g.rng, zoneOfX(g.castX), g.upgrades.lure);
    const dist = Math.max(0.42, Math.min(1, (g.castX - 330) / 620));
    g.fight = {
      dist, tension: 34, stamina: 1, surgeT: g.hooked.fight.surgeEvery * g.rng.range(0.75, 1.1),
      surge: 'calm', surgeLeft: 0, dangerT: 0, slackT: 0, leapT: 0, held: false,
    };
    splash(g, g.castX, WATER_Y + 4, 22);
    ripple(g, g.castX, WATER_Y + 8, 70);
    g.phase = 'fight';
    banner(g, 'Hooked!', 'Hold to reel — ease off when the line screams', 1.8);
    return 'hooked';
  }
  // Struck at a nibble (or at nothing): the fish spooks.
  endAttempt(g, 'Too soon!', 'That was only a nibble — wait for the big !');
  return 'scared';
}

function endAttempt(g, title, sub) {
  g.hooked = null; g.fight = null; g.wait = null;
  g.phase = 'result'; g.resultT = 1.7;
  banner(g, title, sub, 1.7);
}

export function continueAfterCatch(g) {
  if (g.phase !== 'catch') return;
  g.hooked = null; g.fight = null;
  if (g.castsLeft > 0) { g.phase = 'aim'; g.power = 0; }
  else endDay(g);
}

export function addCatch(g, fish) {
  g.log.push(fish);
  g.totalCaught += 1;
  g.lastCatch = fish;
  const prev = g.records[fish.speciesId] || 0;
  g.lastRecord = fish.kg > prev && prev > 0;
  if (fish.kg > prev) g.records[fish.speciesId] = fish.kg;
  if (!g.best || fish.value > g.best.value) g.best = fish;
}

// ---- day end, shop, finish ----------------------------------------------
export function endDay(g) {
  if (!g.soldToday) {
    const v = dayValue(g);
    g.coins += v; g.totalEarned += v; g.soldToday = true;
    g.dayResults[g.day - 1] = { value: v, target: dayTarget(g), caught: g.log.length };
  }
  g.phase = 'shop';
}

export function upgradeCost(g, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = g.upgrades[id];
  return lvl >= up.max ? null : up.costs[lvl];
}

export function buyUpgrade(g, id) {
  const cost = upgradeCost(g, id);
  if (cost == null || g.coins < cost) return false;
  g.coins -= cost; g.upgrades[id] += 1;
  return true;
}

export function nextDay(g) {
  if (g.day >= 3) {
    const met = g.dayResults.filter((r) => r && r.value >= r.target).length;
    g.won = met >= 2;
    g.phase = 'finish';
    return;
  }
  g.day += 1;
  startDay(g);
  const names = ['', 'Day 1 — Dawn at Lantern Pier', 'Day 2 — The Tide Turns', 'Day 3 — Festival Eve'];
  banner(g, names[g.day], `Target ${dayTarget(g)}c · ${castsPerDay(g)} casts`);
}

export function restartDay(g) {
  if (!['aim', 'charging', 'waiting', 'result'].includes(g.phase)) return;
  startDay(g);
  banner(g, `Day ${g.day} restarted`, `Target ${dayTarget(g)}c · ${castsPerDay(g)} casts`, 1.8);
}

// ---- particles -----------------------------------------------------------
export function ripple(g, x, y, maxR) { g.ripples.push({ x, y, r: 6, maxR, a: 0.55 }); }
export function splash(g, x, y, n) {
  for (let i = 0; i < n; i++) {
    g.splashes.push({
      x: x + g.rng.range(-8, 8), y, vx: g.rng.range(-70, 70),
      vy: g.rng.range(-190, -60), life: g.rng.range(0.35, 0.7),
    });
  }
}

// ---- per-frame update ----------------------------------------------------
export function update(g, dt, input = {}) {
  if (g.paused) return;
  g.time += dt;
  if (g.banner) { g.banner.t -= dt; if (g.banner.t <= 0) g.banner = null; }

  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 980) f.dir = -1;
    if (f.x < 300) f.dir = 1;
  }
  for (const b of g.bubbles) {
    b.y -= b.s * dt;
    if (b.y < WATER_Y + 14) { b.y = 712; b.x = 280 + ((b.x * 7.13) % 700); }
  }
  g.ripples = g.ripples.filter((r) => (r.r += 42 * dt) < r.maxR);
  for (const r of g.ripples) r.a = 0.55 * (1 - r.r / r.maxR);
  g.splashes = g.splashes.filter((p) => (p.life -= dt) > 0);
  for (const p of g.splashes) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }

  switch (g.phase) {
    case 'charging': {
      g.power += g.powerDir * 118 * dt;
      if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'flying': {
      const b = g.bobber;
      b.t += dt / b.dur;
      const t = Math.min(1, b.t);
      b.x = b.fromX + (b.toX - b.fromX) * t;
      const arc = (150 + g.aim * 3.2) * 4 * t * (1 - t);
      b.y = 252 + (WATER_Y + 4 - 252) * t - arc;
      if (b.t >= 1) landBobber(g);
      break;
    }
    case 'waiting': {
      const w = g.wait;
      w.t += dt; w.stateT += dt;
      // The curious fish drifts in toward the bobber.
      w.fishX += (g.castX + 26 - w.fishX) * Math.min(1, dt * 0.55);
      if (w.state === 'idle' && w.nibbles.length && w.t >= w.nibbles[0]) {
        w.nibbles.shift(); w.state = 'nibble'; w.stateT = 0;
        ripple(g, g.castX, WATER_Y + 8, 30);
      } else if (w.state === 'nibble' && w.stateT > 0.55) {
        w.state = 'idle'; w.stateT = 0;
      }
      if (w.state !== 'bite' && w.t >= w.biteAt) {
        w.state = 'bite'; w.stateT = 0;
        splash(g, g.castX, WATER_Y + 4, 10);
        ripple(g, g.castX, WATER_Y + 8, 58);
      } else if (w.state === 'bite' && w.stateT > w.window) {
        endAttempt(g, 'It got away…', 'Strike the moment the bobber dives');
      }
      break;
    }
    case 'fight': updateFight(g, dt, input.held); break;
    case 'result': {
      g.resultT -= dt;
      if (g.resultT <= 0) {
        if (g.castsLeft > 0) { g.phase = 'aim'; g.power = 0; }
        else endDay(g);
      }
      break;
    }
  }
}

function updateFight(g, dt, held) {
  const f = g.fight, fish = g.hooked;
  f.held = !!held;
  // Surge cycle: calm -> telegraphed warning -> surge -> calm.
  if (f.surge === 'calm') {
    f.surgeT -= dt;
    if (f.surgeT <= 0.55) f.surge = 'warn';
  } else if (f.surge === 'warn') {
    f.surgeT -= dt;
    if (f.surgeT <= 0) { f.surge = 'surge'; f.surgeLeft = 0.95; f.leapT = 0.95; }
  } else {
    f.surgeLeft -= dt;
    if (f.surgeLeft <= 0) {
      f.surge = 'calm';
      f.surgeT = fish.fight.surgeEvery * g.rng.range(0.8, 1.25);
    }
  }
  if (f.leapT > 0) f.leapT -= dt;

  const tired = 0.5 + 0.5 * f.stamina;                 // fish weakens as it tires
  const strength = fish.fight.strength * tired * (0.75 + fish.sizeT * 0.6);
  const zone = safeZone(g);
  const inZone = f.tension >= zone.lo && f.tension <= zone.hi;

  if (held) {
    f.tension += (24 + strength * 17 + (f.surge === 'surge' ? 40 * strength : 0) - g.upgrades.line * 3) * dt;
    f.dist -= (0.115 - strength * 0.018) * (inZone ? 1.3 : 0.75) * dt;
    f.stamina = Math.max(0, f.stamina - dt * (inZone ? 0.085 : 0.04));
  } else {
    f.tension -= 46 * dt;
    f.dist += (f.surge === 'surge' ? 0.06 * strength : 0.006) * dt;
  }
  f.tension = Math.max(0, Math.min(100, f.tension));

  if (f.tension > 92) f.dangerT += dt; else f.dangerT = Math.max(0, f.dangerT - dt * 2);
  if (f.tension < 6 && f.dist > 0.22) f.slackT += dt; else f.slackT = Math.max(0, f.slackT - dt * 2);

  if (f.dangerT > 0.55 + g.upgrades.line * 0.3) {
    endAttempt(g, 'The line snapped!', 'Ease off when tension hits the red');
  } else if (f.slackT > 1.7 || f.dist >= 1.14) {
    endAttempt(g, 'It shook the hook!', 'Keep some tension on the line');
  } else if (f.dist <= 0.02) {
    addCatch(g, fish);
    splash(g, 372, WATER_Y - 6, 26);
    ripple(g, 372, WATER_Y + 8, 80);
    g.phase = 'catch';
  }
}

// Screen position of the hooked fish during the fight / catch lift.
export function fightFishPos(g) {
  const f = g.fight;
  if (g.phase === 'catch') return { x: 362, y: 336, angle: -0.62 };
  const x = 372 + f.dist * 560;
  const leap = f.leapT > 0 ? Math.sin((0.95 - f.leapT) / 0.95 * Math.PI) : 0;
  const y = WATER_Y + 26 - leap * 118 + Math.sin(g.time * 7) * 4;
  return { x, y, angle: leap > 0.05 ? -0.7 + leap * 0.9 : Math.sin(g.time * 7) * 0.12 };
}
