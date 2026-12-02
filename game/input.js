// input.js — keyboard + mouse state, translated into canvas coordinates.
// The game polls `keys` and `mouse` every frame; one-shot actions go through onKey.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height - 120, down: false, movedAt: -10 };
    this.keyHandlers = [];

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.keys.add(e.code);
        for (const fn of this.keyHandlers) fn(e.code);
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointermove', (e) => {
      const p = this.toCanvas(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.movedAt = performance.now() / 1000;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = this.toCanvas(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.movedAt = performance.now() / 1000;
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  toCanvas(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  onKey(fn) {
    this.keyHandlers.push(fn);
  }

  down(code) {
    return this.keys.has(code);
  }

  get firing() {
    return this.down('Space') || this.mouse.down;
  }

  /** True while the mouse is the freshest steering source (moved in the last 2 s). */
  mouseFresh(nowSeconds) {
    return nowSeconds - this.mouse.movedAt < 2;
  }
}
