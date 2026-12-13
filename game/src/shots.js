// ?shot= scenes for screenshots. Each one is built only from the game's
// own state functions (startRun, addCatch, endDay…), so a screenshot can
// never show something the real game cannot reach.
import { startRun, addCatch, beginCharge, endDay } from './world.js';
import { makeFish, speciesById } from './fish.js';

const fish = (g, id, kg) => makeFish(g.rng, speciesById(id), kg);

export function applyShot(g, name) {
  if (!name) return;
  startRun(g);
  g.banner = null;
  g.time = 12.35;

  if (name === 'catch') {
    addCatch(g, fish(g, 'perch', 0.82));
    addCatch(g, fish(g, 'trout', 1.3));
    addCatch(g, fish(g, 'pike', 1.45));
    g.records.koi = 1.9; // so the koi below lands as a new record
    g.hooked = fish(g, 'koi', 2.86);
    addCatch(g, g.hooked);
    g.castsLeft = 4;
    g.fight = { dist: 0, tension: 42, stamina: 0, surge: 'calm', surgeT: 9, surgeLeft: 0, dangerT: 0, slackT: 0, leapT: 0, held: false };
    g.phase = 'catch';
  } else if (name === 'cast') {
    addCatch(g, fish(g, 'carp', 1.9));
    addCatch(g, fish(g, 'perch', 0.64));
    g.castsLeft = 6;
    beginCharge(g);
    g.power = 76; g.aim = 6;
  } else if (name === 'fight') {
    addCatch(g, fish(g, 'trout', 1.42));
    addCatch(g, fish(g, 'dace', 0.55));
    addCatch(g, fish(g, 'koi', 1.78));
    g.castsLeft = 3;
    g.hooked = fish(g, 'pike', 3.4);
    g.castX = 830;
    g.fight = { dist: 0.52, tension: 66, stamina: 0.62, surge: 'warn', surgeT: 0.4, surgeLeft: 0, dangerT: 0, slackT: 0, leapT: 0.52, held: true };
    g.phase = 'fight';
  } else if (name === 'shop') {
    addCatch(g, fish(g, 'perch', 0.9));
    addCatch(g, fish(g, 'trout', 1.88));
    addCatch(g, fish(g, 'carp', 2.2));
    addCatch(g, fish(g, 'koi', 2.35));
    addCatch(g, fish(g, 'eel', 1.6));
    g.castsLeft = 0;
    endDay(g); // sells the log into coins, opens the shop
  } else if (name === 'title') {
    g.phase = 'title';
  }
}
