// Ember Clash — the screenshot scenes behind ?shot=menu|fight|ko|clash.
// Each scene plays the real match forward from a fresh start for a fixed
// number of steps, steered by a scripted input plan, so the frame is what a
// real game looks like and the same seed always gives the same frame. The
// match is then frozen (no further stepping) so the screenshot is stable.
import { Match, PHASE } from './combat.js';

const STEP_INPUT = { left: false, right: false, jump: false, down: false, jab: false, kick: false, sweep: false, uppercut: false, special: false };
function inputWith(overrides) {
  return { ...STEP_INPUT, ...overrides };
}
function pressedInput(overrides) {
  const base = inputWith(overrides);
  for (const key of Object.keys(overrides)) base[`${key}Pressed`] = true;
  return base;
}

function both(a, b) {
  return [a, b];
}

/**
 * Run `match` for `frames` steps with `plan(frame)` returning [p1, p2]
 * inputs, then freeze it in place for the screenshot.
 */
function runPlan(match, frames, plan) {
  match.startMatch();
  for (let frame = 0; frame < frames; frame += 1) {
    match.step(plan(frame));
  }
}

/** Stage the named scene and return the match, frozen on its final frame. */
export function stageShot(name, seed = 20261129) {
  const match = new Match(seed);
  if (name === 'menu') {
    return match; // Title screen: the menu phase needs no stepping.
  }
  if (name === 'fight') {
    // Both close in, trade blows, then Kaze throws a fireball as Sable
    // answers with a kick — a busy mid-round frame with a projectile live.
    runPlan(match, 60 * 6, (frame) => {
      if (frame < 100) return both(inputWith({ right: true }), inputWith({ left: true }));
      if (frame === 100) return both(pressedInput({ jab: true }), inputWith({}));
      if (frame === 130) return both(inputWith({}), pressedInput({ kick: true }));
      if (frame === 170) return both(inputWith({}), pressedInput({ uppercut: true }));
      if (frame === 210) return both(inputWith({}), inputWith({ right: true }));
      if (frame === 250) return both(pressedInput({ kick: true }), inputWith({}));
      if (frame === 300) return both(pressedInput({ special: true }), pressedInput({ special: true }));
      return both(inputWith({}), inputWith({}));
    });
    // Meter only fills from real hits; top both meters up so the two
    // fireballs really fly for the shot.
    match.p1.meter = 100;
    match.p2.meter = 100;
    for (let frame = 0; frame < 40; frame += 1) {
      match.step(both(pressedInput({ special: true }), pressedInput({ special: true })));
      if (match.projectiles.length >= 2) break;
    }
    // Let the bolts fly clear of the fighters' hands before the shot —
    // just a few frames, or the two bolts meet mid-stage and cancel.
    for (let frame = 0; frame < 6; frame += 1) {
      match.step(both(inputWith({}), inputWith({})));
    }
    return match;
  }
  if (name === 'ko') {
    // Sable is one jab from defeat; Kaze lands it and the K.O. banner shows.
    runPlan(match, 60 * 4, (frame) => {
      if (frame < 100) return both(inputWith({ right: true }), inputWith({ left: true }));
      if (frame === 120) return both(pressedInput({ kick: true }), inputWith({}));
      if (frame === 160) return both(pressedInput({ uppercut: true }), inputWith({}));
      return both(inputWith({}), inputWith({}));
    });
    match.p2.hp = 5;
    match.p2.state = 'idle';
    match.p2.stateFrames = 0;
    match.p1.x = match.p2.x - 90;
    match.p1.facing = 1;
    match.p2.facing = -1;
    for (let frame = 0; frame < 120; frame += 1) {
      match.step(both(frame === 0 ? pressedInput({ jab: true }) : inputWith({}), inputWith({})));
      if (match.phase === PHASE.ROUND_END) break;
    }
    // Let the slow-mo settle a few frames so the banner is fully shown.
    for (let frame = 0; frame < 20; frame += 1) match.step(both(inputWith({}), inputWith({})));
    return match;
  }
  if (name === 'clash') {
    // Both fighters throw fireballs at once; the bolts meet mid-stage and
    // burst — the projectile-clash moment, with both meters spent.
    runPlan(match, 60 * 3, (frame) => {
      if (frame < 60) return both(inputWith({ right: true }), inputWith({ left: true }));
      return both(inputWith({}), inputWith({}));
    });
    match.p1.meter = 100;
    match.p2.meter = 100;
    match.p1.x = 480;
    match.p2.x = 800;
    for (let frame = 0; frame < 90; frame += 1) {
      match.step(both(frame === 0 ? pressedInput({ special: true }) : inputWith({}), frame === 0 ? pressedInput({ special: true }) : inputWith({})));
      if (match.projectiles.length === 0 && frame > 30) break;
    }
    return match;
  }
  return match;
}
