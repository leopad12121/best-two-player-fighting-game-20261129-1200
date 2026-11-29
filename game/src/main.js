// Ember Clash — boot, the fixed-timestep loop, menus and the debug handle.
// The canvas is 1280x720 logical pixels and scales to the window; the game
// never makes a network request and loads nothing but its own modules.
import { STAGE } from './config.js';
import { Match, PHASE } from './combat.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';
import {
  drawArena, drawFighter, drawProjectile, drawEffects, drawHud,
  drawBanner, drawMenu, drawMatchEnd, drawButton, inside,
} from './render.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);

const sounds = new SoundBank();
const input = new Input();
input.attach(window);

const match = shotName ? stageShot(shotName, seed) : new Match(seed);
let frame = 0;
let howtoOpen = false;
let paused = false;

// Canvas buttons, in logical pixels.
const buttons = {
  start: { x: 440, y: 590, w: 400, h: 56, label: 'START DUEL', hover: false },
  howto: { x: 540, y: 520, w: 200, h: 40, label: 'HOW TO FIGHT', hover: false },
  rematch: { x: 440, y: 470, w: 400, h: 56, label: 'REMATCH', hover: false },
};

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
    y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = toLogical(event);
  input.mouse.x = point.x;
  input.mouse.y = point.y;
  for (const button of Object.values(buttons)) button.hover = inside(button, point.x, point.y);
});
canvas.addEventListener('mousedown', (event) => {
  sounds.ensure();
  const point = toLogical(event);
  input.mouse.x = point.x;
  input.mouse.y = point.y;
  input.mouse.down = true;
  input.mouse.clicked = true;
});
window.addEventListener('mouseup', () => {
  input.mouse.down = false;
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    const muted = sounds.toggleMute();
    document.getElementById('mute-note').textContent = muted ? 'Sound muted (M to unmute)' : 'Sound on (M to mute)';
  }
  if (event.code === 'Enter') {
    if (match.phase === PHASE.MENU) startDuel();
    else if (match.phase === PHASE.MATCH_END) startDuel();
  }
  if (event.code === 'KeyP' && match.phase === PHASE.FIGHT) paused = !paused;
  if (event.code === 'Escape') howtoOpen = false;
});

function startDuel() {
  sounds.ensure();
  match.startMatch();
  howtoOpen = false;
}

function playEventSounds() {
  for (const event of match.events) {
    if (event === 'jab') sounds.jab();
    else if (event === 'kick') sounds.kick();
    else if (event === 'heavy' || event === 'upper') sounds.heavy();
    else if (event === 'block') sounds.block();
    else if (event === 'fireball') sounds.fireball();
    else if (event === 'ko') sounds.ko();
    else if (event === 'round') sounds.round();
    else if (event === 'win') sounds.win();
  }
}

function render(snapshot) {
  ctx.save();
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  if (snapshot.shake > 0.5) {
    const magnitude = snapshot.shake;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawArena(ctx, frame);
  if (snapshot.phase === PHASE.MENU) {
    drawMenu(ctx, frame, { ...buttons, howtoOpen });
  } else {
    for (const fighter of snapshot.fighters) drawFighter(ctx, fighter, frame);
    for (const projectile of snapshot.projectiles) drawProjectile(ctx, projectile, frame);
    drawEffects(ctx, snapshot);
    drawHud(ctx, snapshot);
    drawBanner(ctx, snapshot.banner);
    if (snapshot.phase === PHASE.MATCH_END) drawMatchEnd(ctx, snapshot, buttons);
    if (paused && snapshot.phase === PHASE.FIGHT) {
      ctx.fillStyle = 'rgba(10,4,16,0.6)';
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '900 56px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 640, 350);
      ctx.font = '20px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Press P to resume', 640, 400);
    }
  }
  ctx.restore();
}

let accumulator = 0;
let last = performance.now();

function loop(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  frame += 1;

  // Menu clicks.
  const click = input.takeClick();
  if (click && match.phase === PHASE.MENU) {
    if (inside(buttons.start, click.x, click.y)) startDuel();
    else if (inside(buttons.howto, click.x, click.y)) howtoOpen = !howtoOpen;
  } else if (click && match.phase === PHASE.MATCH_END) {
    if (inside(buttons.rematch, click.x, click.y)) startDuel();
  }

  if (!shotName) {
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      if (!paused) {
        const inputs = [input.playerState('p1'), input.playerState('p2')];
        match.step(inputs);
        playEventSounds();
      }
      input.endFrame();
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 5) accumulator = 0;
  }

  render(match.snapshot());
  requestAnimationFrame(loop);
}

/** Debug handle for play-testing: state, stepping and shot staging. */
window.__fight = {
  match,
  snapshot: () => match.snapshot(),
  step: (inputs) => match.step(inputs),
  start: () => match.startMatch(),
  stageShot,
};

document.getElementById('mute-note').textContent = 'Sound on (M to mute)';
requestAnimationFrame(loop);
