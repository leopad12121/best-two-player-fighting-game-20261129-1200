// Ember Clash — keyboard and mouse input.
// Player 1 plays on the left of the keyboard, Player 2 on the right; the
// mouse drives the menu buttons and the rematch button. Input is read as a
// plain object each frame ({ left, right, jump, block, jab, kick, sweep,
// uppercut, special, ...pressed edge flags }), so the combat code never
// touches the DOM events directly and the screenshot autopilot can feed the
// same shape in.
const KEYMAP = {
  p1: {
    left: ['KeyA'],
    right: ['KeyD'],
    jump: ['KeyW'],
    down: ['KeyS'],
    jab: ['KeyF'],
    kick: ['KeyG'],
    sweep: ['KeyH'],
    uppercut: ['KeyJ'],
    special: ['KeyK'],
  },
  p2: {
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    jump: ['ArrowUp'],
    down: ['ArrowDown'],
    jab: ['Comma'],
    kick: ['Period'],
    sweep: ['Slash'],
    uppercut: ['KeyM'],
    special: ['KeyN'],
  },
};

const ACTIONS = ['left', 'right', 'jump', 'down', 'jab', 'kick', 'sweep', 'uppercut', 'special'];

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.onKey = (event) => {
      if (event.repeat) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
      this.down.add(event.code);
      this.pressed.add(event.code);
    };
    this.onKeyUp = (event) => this.down.delete(event.code);
    this.onBlur = () => {
      this.down.clear();
      this.pressed.clear();
    };
  }

  attach(target) {
    target.addEventListener('keydown', this.onKey);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  /** Snapshot the held keys for one player into the shape combat reads. */
  playerState(which) {
    const map = KEYMAP[which];
    const state = {};
    for (const action of ACTIONS) {
      const codes = map[action];
      state[action] = codes.some((code) => this.down.has(code));
      state[`${action}Pressed`] = codes.some((code) => this.pressed.has(code));
    }
    return state;
  }

  /** A click the game has consumed: call once per frame after handling. */
  takeClick() {
    const click = this.mouse.clicked ? { x: this.mouse.x, y: this.mouse.y } : null;
    this.mouse.clicked = false;
    return click;
  }

  /** Edge-triggered keys are cleared at the end of each frame. */
  endFrame() {
    this.pressed.clear();
  }
}
