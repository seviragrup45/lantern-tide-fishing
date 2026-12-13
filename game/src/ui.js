// Button layout shared by the renderer (drawing) and input (hit tests),
// so what the player sees is exactly what they can click.
import { UPGRADES, upgradeCost } from './world.js';

export function getButtons(g) {
  const b = [];
  if (g.phase === 'title') {
    b.push({ id: 'start', x: 352, y: 512, w: 300, h: 62, label: 'Start Fishing' });
  } else if (g.phase === 'catch') {
    b.push({ id: 'continue', x: 352, y: 586, w: 300, h: 56,
      label: g.castsLeft > 0 ? 'Keep Fishing' : 'End the Day' });
  } else if (g.phase === 'shop') {
    UPGRADES.forEach((up, i) => {
      const cost = upgradeCost(g, up.id);
      b.push({
        id: 'buy:' + up.id, x: 96 + i * 222, y: 452, w: 202, h: 128,
        label: up.name, cost, disabled: cost == null || g.coins < cost,
      });
    });
    b.push({ id: 'next', x: 352, y: 612, w: 300, h: 58,
      label: g.day >= 3 ? 'See the Festival Results' : `Start Day ${g.day + 1}` });
  } else if (g.phase === 'finish') {
    b.push({ id: 'again', x: 352, y: 566, w: 300, h: 60, label: 'Play Again' });
  }
  return b;
}

export const hitButton = (g, x, y) =>
  getButtons(g).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
