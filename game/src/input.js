// Gobble Dash — keyboard and mouse input, kept apart from the simulation so
// the game logic never reads the DOM directly.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys pressed since the last consume
  let dashQueued = false; // a Shift/Space tap queues a dash even if it lands between frames
  let mouse = { x: 0, y: 0, down: false, clicked: false };
  let paused = false;

  function keyName(event) {
    const k = event.key;
    if (k === ' ') return 'Space';
    return k.length === 1 ? k.toLowerCase() : k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(k);
    if (!event.repeat && (k === 'Shift' || k === 'Space')) dashQueued = true;
    keys.add(k);
    if (k === 'p' || k === 'P') paused = !paused;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...mouse, ...canvasPoint(event) };
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = { ...canvasPoint(event), down: true, clicked: true };
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    /** Held movement keys as a unit vector (WASD or arrows). */
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    dashHeld() { return keys.has('Shift') || keys.has('Space'); },
    /** True once per Shift/Space tap (edge-triggered, so a quick tap never falls between frames). */
    dashQueued() {
      if (dashQueued) { dashQueued = false; return true; }
      return false;
    },
    hidePressed() { return this.consume('e') || this.consume('E'); },
    /** True once per physical press of the named key, then cleared. */
    consume(k) {
      if (pressed.has(k)) { pressed.delete(k); return true; }
      return false;
    },
    anyKeyPressed() { return pressed.size > 0; },
    mouseClick() {
      if (mouse.clicked) { mouse.clicked = false; return { x: mouse.x, y: mouse.y }; }
      return null;
    },
    mousePos() { return { x: mouse.x, y: mouse.y }; },
    isPaused() { return paused; },
    clearPause() { paused = false; },
  };
}
