// Ember Clash — the fight itself: fighters, hit resolution, projectiles,
// particles, damage numbers and the best-of-3 round flow.
// One `Match` owns two `Fighter`s and advances them a fixed 1/60 s step at a
// time. The renderer only reads this state; it never changes it.
import { STAGE, MATCH, HIT, HITSTOP, BLOCKSTUN } from './config.js';
import { FIGHTERS, moveFor } from './fighters.js';
import { makeRng, range, pick } from './rng.js';

export const PHASE = {
  MENU: 'menu',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

const STEP = 1 / 60;
const IDLE_INPUT = { left: false, right: false, jump: false, down: false, jab: false, kick: false, sweep: false, uppercut: false, special: false };

/** A fighter's pose at this moment: idle, walk, jump, block, attack, hit, ko, win. */
function poseOf(fighter) {
  if (fighter.state === 'ko') return 'ko';
  if (fighter.state === 'win') return 'win';
  if (fighter.state === 'hit' || fighter.state === 'blockstun') return 'hit';
  if (fighter.state === 'attack') return fighter.moveName;
  if (fighter.state === 'block') return 'block';
  if (!fighter.onGround) return 'jump';
  if (fighter.walkSpeed !== 0) return 'walk';
  return 'idle';
}

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = STAGE.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.onGround = true;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle'; // idle | walk | jump | block | attack | hit | blockstun | launched | ko | win
    this.stateFrames = 0;
    this.moveName = null;
    this.moveFrame = 0;
    this.moveHitDone = false;
    this.roundsWon = 0;
    this.walkSpeed = 0;
    this.flash = 0; // frames of white hit-flash left
    this.launched = false;
    this.blockLow = false;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  /** The hurtbox: the rectangle other attacks test against. */
  hurtbox() {
    const crouch = this.state === 'block' && this.blockLow ? 0.72 : 1;
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height * crouch,
      w: this.width,
      h: this.height * crouch,
    };
  }

  /** The attack hitbox while a strike is in its active frames, else null. */
  attackBox() {
    if (this.state !== 'attack' || !this.moveName) return null;
    const move = moveFor(this.def, this.moveName);
    if (this.moveName === 'fireball') return null;
    if (this.moveFrame < move.startup || this.moveFrame >= move.startup + move.active) return null;
    const reach = move.range;
    const top = this.moveName === 'sweep' ? this.y - 46 : this.y - this.height + 18;
    const height = this.moveName === 'sweep' ? 46 : this.height - 60;
    return {
      x: this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach,
      y: top,
      w: reach,
      h: height,
    };
  }

  startAttack(name) {
    this.state = 'attack';
    this.stateFrames = 0;
    this.moveName = name;
    this.moveFrame = 0;
    this.moveHitDone = false;
    this.vx = 0;
  }

  takeHit(move, attacker, blocked) {
    const data = HIT[move.kind];
    if (blocked) {
      this.hp = Math.max(1, this.hp - MATCH.chipDamage);
      this.state = 'blockstun';
      this.stateFrames = 0;
      this.blockStunFrames = BLOCKSTUN[move.kind];
      this.vx = attacker.facing * 120;
      this.meter = Math.min(MATCH.maxMeter, this.meter + 4);
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.flash = 5;
    if (move.kind === 'upper' || move.launch) {
      this.state = 'launched';
      this.vy = -move.launch;
      this.vx = attacker.facing * 240;
      this.onGround = false;
      this.launched = true;
    } else {
      this.state = 'hit';
      this.vx = attacker.facing * data.push;
    }
    this.stateFrames = 0;
    this.hitStunFrames = data.stun;
    this.meter = Math.min(MATCH.maxMeter, this.meter + 6);
    return this.hp <= 0 ? 'ko' : 'hit';
  }

  /** One fixed step of movement and state timers; attacks are driven by Match. */
  step(dt, input, opponent) {
    this.stateFrames += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.x += this.vx * dt;
      if (!this.onGround) {
        this.vy += STAGE.gravity * dt;
        this.y += this.vy * dt;
        if (this.y >= STAGE.floorY) {
          this.y = STAGE.floorY;
          this.vy = 0;
          this.onGround = true;
        }
      }
      this.clampToStage();
      return;
    }
    if (this.state === 'hit' || this.state === 'blockstun') {
      const stun = this.state === 'hit' ? this.hitStunFrames : this.blockStunFrames;
      this.vx *= 0.86;
      this.x += this.vx * dt;
      if (this.stateFrames >= stun) {
        this.state = 'idle';
        this.stateFrames = 0;
        this.vx = 0;
      }
      this.clampToStage();
      return;
    }
    if (this.state === 'launched') {
      this.vy += STAGE.gravity * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      this.vx *= 0.98;
      if (this.y >= STAGE.floorY) {
        this.y = STAGE.floorY;
        this.vy = 0;
        this.onGround = true;
        this.launched = false;
        this.state = this.hp <= 0 ? 'ko' : 'hit';
        this.stateFrames = 0;
        this.hitStunFrames = 10;
      }
      this.clampToStage();
      return;
    }
    if (this.state === 'attack') {
      this.moveFrame += 1;
      const move = moveFor(this.def, this.moveName);
      if (this.moveFrame >= move.startup && this.moveFrame < move.startup + move.active) {
        this.x += this.facing * move.lunge * dt;
      }
      if (this.moveFrame >= move.startup + move.active + move.recovery) {
        this.state = 'idle';
        this.stateFrames = 0;
        this.moveName = null;
      }
      this.clampToStage();
      return;
    }
    // Free on the ground: face the opponent, walk, jump, block or strike.
    // Blocking is directional, like the arcade games: hold away from the
    // opponent to block high, hold down to crouch-block (the only guard
    // that stops a low sweep).
    this.facing = opponent.x >= this.x ? 1 : -1;
    const forward = input.right ? 1 : 0;
    const back = input.left ? 1 : 0;
    const toward = this.facing === 1 ? forward : back;
    const away = this.facing === 1 ? back : forward;
    if (input.down && this.onGround) {
      this.state = 'block';
      this.blockLow = true;
      this.vx = 0;
      this.walkSpeed = 0;
    } else if (away && this.onGround && !input.jump) {
      this.state = 'block';
      this.blockLow = false;
      this.vx = 0;
      this.walkSpeed = 0;
    } else if (input.jump && this.onGround) {
      this.vy = -this.def.jumpSpeed;
      this.onGround = false;
      this.state = 'jump';
      this.vx = this.facing * (toward - away) * this.def.speed * 0.7;
      this.walkSpeed = 0;
    } else if (this.onGround) {
      this.state = toward || away ? 'walk' : 'idle';
      // World direction: toward the opponent is +x when facing right, -x
      // when facing left.
      this.walkSpeed = this.facing * (toward - away) * this.def.speed;
      this.vx = this.walkSpeed;
      this.x += this.vx * dt;
    }
    if (!this.onGround) {
      this.vy += STAGE.gravity * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      if (this.y >= STAGE.floorY) {
        this.y = STAGE.floorY;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
        this.stateFrames = 0;
      }
    }
    if (this.onGround) {
      if (input.jabPressed) this.startAttack('jab');
      else if (input.kickPressed) this.startAttack('kick');
      else if (input.sweepPressed) this.startAttack('sweep');
      else if (input.uppercutPressed) this.startAttack('uppercut');
      else if (input.specialPressed && this.meter >= MATCH.specialCost) this.startAttack('fireball');
    }
    this.clampToStage();
  }

  clampToStage() {
    this.x = Math.max(STAGE.leftWall + this.width / 2, Math.min(STAGE.rightWall - this.width / 2, this.x));
  }

  /** Body separation so the fighters never stand inside each other. */
  separateFrom(other) {
    const minGap = (this.width + other.width) / 2 + 4;
    const gap = other.x - this.x;
    if (Math.abs(gap) >= minGap || Math.abs(this.y - other.y) > 60) return;
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    this.x -= dir * push;
    other.x += dir * push;
    this.clampToStage();
    other.clampToStage();
  }
}

export class Match {
  constructor(seed = 1234) {
    this.rng = makeRng(seed);
    this.phase = PHASE.MENU;
    this.phaseFrames = 0;
    this.round = 1;
    this.timerFrames = MATCH.roundSeconds * 60;
    this.fighters = [
      new Fighter(FIGHTERS[0], 420, 1),
      new Fighter(FIGHTERS[1], 860, -1),
    ];
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.hitstop = 0;
    this.banner = null;
    this.winner = null;
    this.roundWinner = null;
    this.events = [];
    this.slowmo = 0;
  }

  get p1() { return this.fighters[0]; }
  get p2() { return this.fighters[1]; }

  startMatch() {
    this.fighters = [
      new Fighter(FIGHTERS[0], 420, 1),
      new Fighter(FIGHTERS[1], 860, -1),
    ];
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    for (const fighter of this.fighters) {
      fighter.hp = 100;
      fighter.meter = 0;
      fighter.state = 'idle';
      fighter.stateFrames = 0;
      fighter.moveName = null;
      fighter.flash = 0;
      fighter.vx = 0;
      fighter.vy = 0;
      fighter.y = STAGE.floorY;
      fighter.onGround = true;
    }
    this.p1.x = 420;
    this.p1.facing = 1;
    this.p2.x = 860;
    this.p2.facing = -1;
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.timerFrames = MATCH.roundSeconds * 60;
    this.phase = PHASE.INTRO;
    this.phaseFrames = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: 'First to two rounds', frames: MATCH.roundIntroFrames };
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
  }

  /** Seconds left on the round clock. */
  get secondsLeft() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  /** Spawn a burst of sparks at (x, y) in `colour`. */
  burst(x, y, colour, count, speed = 320) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const power = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - 80,
        life: range(this.rng, 12, 30),
        maxLife: 30,
        size: range(this.rng, 2, 6),
        colour,
        gravity: 900,
      });
    }
  }

  /** A floating damage number. */
  floater(x, y, text, colour) {
    this.floaters.push({ x, y, text, colour, life: 45, maxLife: 45 });
  }

  /** Resolve one strike connecting: damage, stun, effects, and round end. */
  resolveHit(attacker, defender, move) {
    const blocked = defender.state === 'block' || defender.state === 'blockstun';
    const lowBlocked = blocked && move.height === 'low' && defender.blockLow;
    const actuallyBlocked = blocked && (move.height === 'high' || lowBlocked);
    const result = defender.takeHit(move, attacker, actuallyBlocked);
    const box = defender.hurtbox();
    const hitX = defender.x - attacker.facing * defender.width * 0.3;
    const hitY = box.y + box.h * 0.4;
    if (result === 'blocked') {
      this.events.push('block');
      this.burst(hitX, hitY, '#9fd8ff', 8, 200);
      this.floater(defender.x, box.y - 14, 'BLOCK', '#9fd8ff');
      this.hitstop = Math.max(this.hitstop, 3);
    } else {
      attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + 8);
      this.events.push(move.kind === 'upper' ? 'heavy' : move.kind);
      this.hitstop = Math.max(this.hitstop, HITSTOP[move.kind] || 5);
      this.shake = Math.max(this.shake, move.kind === 'light' ? 5 : move.kind === 'medium' ? 8 : 12);
      this.burst(hitX, hitY, attacker.def.palette.glow, move.kind === 'light' ? 12 : 20, 420);
      this.floater(defender.x, box.y - 14, `${move.damage}`, attacker.def.palette.light);
      if (result === 'ko') this.endRound(attacker);
    }
    return result;
  }

  endRound(winnerFighter) {
    this.roundWinner = winnerFighter;
    winnerFighter.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseFrames = 0;
    this.slowmo = MATCH.koSlowFrames;
    this.events.push('ko');
    const loser = winnerFighter === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateFrames = 0;
    this.banner = { text: 'K.O.!', sub: `${winnerFighter.def.name} takes round ${this.round}`, frames: MATCH.roundEndFrames };
    this.shake = 16;
  }

  endRoundByTimeout() {
    const winnerFighter = this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
    if (!winnerFighter) {
      // A drawn round: replay it, nobody scores.
      this.banner = { text: 'DRAW', sub: 'Round replayed — no point scored', frames: MATCH.roundEndFrames };
      this.phase = PHASE.ROUND_END;
      this.phaseFrames = 0;
      this.roundWinner = null;
      return;
    }
    this.roundWinner = winnerFighter;
    winnerFighter.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseFrames = 0;
    this.banner = { text: 'TIME UP', sub: `${winnerFighter.def.name} takes round ${this.round}`, frames: MATCH.roundEndFrames };
    this.events.push('ko');
  }

  /** Fire a projectile when a fireball move reaches its startup. */
  maybeSpawnFireball(fighter) {
    if (fighter.state !== 'attack' || fighter.moveName !== 'fireball') return;
    if (fighter.moveFrame !== moveFor(fighter.def, 'fireball').startup) return;
    if (fighter.meter < MATCH.specialCost) return;
    fighter.meter -= MATCH.specialCost;
    this.projectiles.push({
      owner: fighter,
      x: fighter.x + fighter.facing * (fighter.width / 2 + 26),
      y: fighter.y - fighter.height * 0.62,
      vx: fighter.facing * fighter.def.fireballSpeed,
      radius: 22,
      damage: 12,
      kind: 'fireball',
      colour: fighter.def.palette.glow,
      life: 180,
    });
    this.events.push('fireball');
  }

  /** One fixed step of the whole match. `inputs` is [p1Input, p2Input]. */
  step(inputs) {
    this.events = [];
    this.phaseFrames += 1;
    if (this.phase === PHASE.MENU || this.phase === PHASE.MATCH_END) {
      this.stepEffects();
      return;
    }
    if (this.phase === PHASE.INTRO) {
      if (this.phaseFrames >= MATCH.roundIntroFrames) {
        this.phase = PHASE.FIGHT;
        this.phaseFrames = 0;
        this.banner = { text: 'FIGHT!', sub: '', frames: MATCH.fightBannerFrames };
        this.events.push('round');
      }
      this.stepEffects();
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      if (this.slowmo > 0) this.slowmo -= 1;
      this.stepFighters([IDLE_INPUT, IDLE_INPUT]);
      this.stepEffects();
      if (this.phaseFrames >= MATCH.roundEndFrames) {
        if (this.roundWinner && this.roundWinner.roundsWon >= MATCH.roundsToWin) {
          this.winner = this.roundWinner;
          this.winner.state = 'win';
          this.winner.stateFrames = 0;
          this.phase = PHASE.MATCH_END;
          this.phaseFrames = 0;
          this.banner = null;
          this.events.push('win');
        } else {
          if (this.roundWinner) this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    // FIGHT phase.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.stepEffects();
      return;
    }
    if (this.timerFrames > 0) {
      this.timerFrames -= 1;
      if (this.timerFrames === 0) {
        this.endRoundByTimeout();
        this.stepEffects();
        return;
      }
    }
    this.stepFighters(inputs);
    this.stepProjectiles();
    this.stepEffects();
  }

  stepFighters(inputs) {
    const [a, b] = this.fighters;
    a.step(STEP, inputs[0], b);
    b.step(STEP, inputs[1], a);
    a.separateFrom(b);
    // Fireballs spawn at the startup frame, and strikes connect once.
    for (const fighter of this.fighters) {
      this.maybeSpawnFireball(fighter);
      if (fighter.state === 'attack' && fighter.moveName && fighter.moveName !== 'fireball' && !fighter.moveHitDone) {
        const move = moveFor(fighter.def, fighter.moveName);
        if (fighter.moveFrame >= move.startup && fighter.moveFrame < move.startup + move.active) {
          const defender = fighter === a ? b : a;
          const box = fighter.attackBox();
          const hurt = defender.hurtbox();
          if (box && defender.state !== 'ko' && rectsOverlap(box, hurt)) {
            fighter.moveHitDone = true;
            this.resolveHit(fighter, defender, move);
          }
        } else if (fighter.moveFrame >= move.startup + move.active) {
          fighter.moveHitDone = true;
        }
      }
    }
  }

  stepProjectiles() {
    for (const projectile of this.projectiles) {
      projectile.x += projectile.vx * STEP;
      projectile.life -= 1;
      // Two opposing fireballs cancel each other in a burst.
      for (const other of this.projectiles) {
        if (other === projectile || other.owner === projectile.owner) continue;
        if (Math.abs(other.x - projectile.x) < 40 && Math.abs(other.y - projectile.y) < 50) {
          other.life = 0;
          projectile.life = 0;
          this.burst(projectile.x, projectile.y, '#ffffff', 24, 380);
          this.events.push('heavy');
          this.shake = Math.max(this.shake, 10);
        }
      }
      const target = projectile.owner === this.p1 ? this.p2 : this.p1;
      const hurt = target.hurtbox();
      if (projectile.life > 0 && target.state !== 'ko'
        && projectile.x + projectile.radius > hurt.x && projectile.x - projectile.radius < hurt.x + hurt.w
        && projectile.y + projectile.radius > hurt.y && projectile.y - projectile.radius < hurt.y + hurt.h) {
        projectile.life = 0;
        const move = { kind: 'fireball', damage: projectile.damage, height: 'high' };
        this.resolveHit(projectile.owner, target, move);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -80 && p.x < STAGE.width + 80);
  }

  stepEffects() {
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.4) this.shake = 0;
    for (const particle of this.particles) {
      particle.vy += particle.gravity * STEP;
      particle.x += particle.vx * STEP;
      particle.y += particle.vy * STEP;
      particle.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < STAGE.floorY + 40);
    for (const floater of this.floaters) {
      floater.y -= 0.9;
      floater.life -= 1;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  /** What the renderer draws this frame: fighters' poses, banner, timer. */
  snapshot() {
    return {
      phase: this.phase,
      round: this.round,
      secondsLeft: this.secondsLeft,
      banner: this.banner && this.phaseFrames < this.banner.frames ? this.banner : null,
      winner: this.winner,
      fighters: this.fighters.map((fighter) => ({
        def: fighter.def,
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        hp: fighter.hp,
        meter: fighter.meter,
        roundsWon: fighter.roundsWon,
        pose: poseOf(fighter),
        state: fighter.state,
        moveName: fighter.moveName,
        moveFrame: fighter.moveFrame,
        walkSpeed: fighter.walkSpeed,
        flash: fighter.flash,
        stateFrames: fighter.stateFrames,
        height: fighter.height,
        width: fighter.width,
      })),
      projectiles: this.projectiles.map((p) => ({ ...p })),
      particles: this.particles.map((p) => ({ ...p })),
      floaters: this.floaters.map((f) => ({ ...f })),
      shake: this.shake,
    };
  }
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export { STEP };
