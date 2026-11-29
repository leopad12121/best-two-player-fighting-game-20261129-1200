// Ember Clash — the two fighters and their move lists.
// Kaze, the ember fox-fighter, is quick with a fast jab and a long fireball.
// Sable, the storm heron-fighter, is taller, reaches further and hits harder
// up close. Every move names its startup, active and recovery frames, its
// reach in pixels from the fighter's centre, and which hit class it belongs
// to (see config.js HIT / BLOCKSTUN for what each class does on contact).
import { PALETTE } from './config.js';

/**
 * A move's frame data. `startup` frames pass before the hitbox appears,
 * `active` frames is how long it can connect, `recovery` frames must pass
 * before the fighter can act again. `range` is the hitbox reach, `height`
 * is 'high' (blocked standing) or 'low' (blocked crouching), `kind` picks
 * the damage class, `lunge` is the forward speed while the move is active.
 */
function move({ startup, active, recovery, range, damage, kind, height = 'high', lunge = 0, launch = 0 }) {
  return { startup, active, recovery, range, damage, kind, height, lunge, launch };
}

export const MOVES = {
  jab: move({ startup: 4, active: 3, recovery: 8, range: 78, damage: 5, kind: 'light', lunge: 60 }),
  kick: move({ startup: 8, active: 4, recovery: 14, range: 102, damage: 8, kind: 'medium', lunge: 90 }),
  sweep: move({ startup: 12, active: 4, recovery: 18, range: 118, damage: 10, kind: 'heavy', height: 'low', lunge: 120 }),
  uppercut: move({ startup: 10, active: 5, recovery: 20, range: 66, damage: 12, kind: 'upper', lunge: 40, launch: 620 }),
  fireball: move({ startup: 14, active: 0, recovery: 22, range: 0, damage: 12, kind: 'fireball' }),
};

/** Per-fighter tuning on top of the shared move list. */
export const FIGHTERS = [
  {
    id: 'kaze',
    name: 'KAZE',
    title: 'the Ember Fox',
    palette: PALETTE.kaze,
    speed: 265,
    jumpSpeed: 760,
    height: 168,
    width: 62,
    reachBonus: 0,
    upperBonus: 0,
    fireballName: 'Ember Bolt',
    fireballSpeed: 460,
    blurb: 'Quick paws, quicker temper. Burns meter into fireballs.',
  },
  {
    id: 'sable',
    name: 'SABLE',
    title: 'the Storm Heron',
    palette: PALETTE.sable,
    speed: 238,
    jumpSpeed: 700,
    height: 182,
    width: 58,
    reachBonus: 16,
    upperBonus: 2,
    fireballName: 'Gale Wave',
    fireballSpeed: 420,
    blurb: 'Long reach, tall guard. Her uppercut sends foes skyward.',
  },
];

/** The move data for `fighterDef` and `moveName`, with the fighter's reach bonus applied. */
export function moveFor(fighterDef, moveName) {
  const base = MOVES[moveName];
  const tuned = { ...base, range: base.range + fighterDef.reachBonus };
  if (moveName === 'uppercut') tuned.damage = base.damage + fighterDef.upperBonus;
  return tuned;
}
