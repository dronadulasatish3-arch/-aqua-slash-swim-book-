import type { InputState } from './types';

const GAME_KEYS = new Set([
  'a', 'd', 'w', 's', 'e', ' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown',
]);

export class Input {
  keys = new Set<string>();
  tapped = new Set<string>();
  vx = 0;
  vy = 0;
  vJump = false;
  vInt = false;
  prev = { jump: false, int: false, up: false, down: false, left: false, right: false };
  s: InputState = {
    ax: 0, ay: 0, jumpHeld: false, interactHeld: false, jumpPressed: false,
    interactPressed: false, upPressed: false, downPressed: false, leftPressed: false, rightPressed: false,
  };

  private kd = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (GAME_KEYS.has(k)) {
      e.preventDefault();
      this.keys.add(k);
      this.tapped.add(k);
    }
  };
  private ku = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };
  private blur = () => this.keys.clear();

  constructor() {
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
    window.addEventListener('blur', this.blur);
  }

  setAxes(x: number, y: number) {
    this.vx = x;
    this.vy = y;
  }
  setJump(v: boolean) {
    this.vJump = v;
  }
  setInteract(v: boolean) {
    this.vInt = v;
  }

  poll() {
    const k = new Set<string>([...this.keys, ...this.tapped]);
    this.tapped.clear();
    const left = k.has('a') || k.has('arrowleft');
    const right = k.has('d') || k.has('arrowright');
    const up = k.has('w') || k.has('arrowup');
    const down = k.has('s') || k.has('arrowdown');
    let ax = (right ? 1 : 0) - (left ? 1 : 0);
    let ay = (down ? 1 : 0) - (up ? 1 : 0);
    if (Math.abs(this.vx) > Math.abs(ax)) ax = this.vx;
    if (Math.abs(this.vy) > Math.abs(ay)) ay = this.vy;
    const jump = k.has(' ') || this.vJump;
    const int = k.has('e') || this.vInt;
    const upD = ay < -0.5;
    const downD = ay > 0.5;
    const leftD = ax < -0.5;
    const rightD = ax > 0.5;
    const p = this.prev;
    this.s = {
      ax, ay,
      jumpHeld: jump,
      interactHeld: int,
      jumpPressed: jump && !p.jump,
      interactPressed: int && !p.int,
      upPressed: upD && !p.up,
      downPressed: downD && !p.down,
      leftPressed: leftD && !p.left,
      rightPressed: rightD && !p.right,
    };
    this.prev = { jump, int, up: upD, down: downD, left: leftD, right: rightD };
    return this.s;
  }

  destroy() {
    window.removeEventListener('keydown', this.kd);
    window.removeEventListener('keyup', this.ku);
    window.removeEventListener('blur', this.blur);
  }
}
