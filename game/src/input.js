// Keyboard + mouse, mapped onto world actions. `held` is the reel/charge
// button state the fight and casting read every frame.
import { beginCharge, releaseCast, pressHook, continueAfterCatch, startRun, buyUpgrade, nextDay, restartDay } from './world.js';
import { hitButton } from './ui.js';

export function attachInput(canvas, g, toLogical) {
  const input = { held: false };

  const press = () => {
    if (g.paused) return;
    input.held = true;
    if (g.phase === 'title') startRun(g);
    else if (g.phase === 'aim') beginCharge(g);
    else if (g.phase === 'waiting') pressHook(g);
    else if (g.phase === 'catch') continueAfterCatch(g);
  };
  const release = () => {
    input.held = false;
    if (g.phase === 'charging') releaseCast(g);
  };
  const clickButton = (b) => {
    if (!b || b.disabled) return false;
    if (b.id === 'start' || b.id === 'again') startRun(g);
    else if (b.id === 'continue') continueAfterCatch(g);
    else if (b.id === 'next') nextDay(g);
    else if (b.id.startsWith('buy:')) buyUpgrade(g, b.id.slice(4));
    return true;
  };

  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); }
    else if (e.code === 'Enter') { if (!e.repeat) press(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') g.aim = Math.min(18, g.aim + 3);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') g.aim = Math.max(-18, g.aim - 3);
    else if (e.code === 'KeyP' || e.code === 'Escape') g.paused = !g.paused;
    else if (e.code === 'KeyR') restartDay(g);
  });
  addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') release();
  });

  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e);
    if (clickButton(hitButton(g, p.x, p.y))) return;
    // Mouse height steers the aim while deciding where to cast.
    if (g.phase === 'aim') g.aim = Math.max(-18, Math.min(18, (430 - p.y) / 9));
    press();
  });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);
  return input;
}
