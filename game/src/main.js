// Boot: canvas scaling, the frame loop, ?seed= / ?shot= handling.
import { createGame, update, W, H } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const g = createGame(seed);
applyShot(g, params.get('shot'));

// Fit the 1280x720 logical stage into the window, keeping aspect.
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fit);
fit();

const toLogical = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
};
const input = attachInput(canvas, g, toLogical);

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(g, dt, input);
  render(ctx, g);
  // Keep screen readers roughly in step with the phase.
  const note = `${g.phase} day ${g.day} caught ${g.log.length}`;
  if (note !== announced) { announced = note; status.textContent = note; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
