// Void Harvest — keyboard, mouse and touch input.
//
// One object, read by the loop: which way the player is steering, where the
// mouse is, and which buttons were just pressed this frame (edge-triggered,
// so a tap never fires twice). The ship answers the mouse and the keys at the
// same time: whichever moved last wins the frame.
export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    // Mouse position in canvas pixels; null until the mouse first moves.
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    // Edge-triggered presses, consumed by the loop once per frame.
    pressedDash: false,
    pressedStart: false,
    pressedRestart: false,
    pressedPause: false,
  };

  const KEYMAP = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
  };

  function toCanvas(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * canvas.width,
      y: ((clientY - r.top) / r.height) * canvas.height,
    };
  }

  window.addEventListener("keydown", (e) => {
    if (KEYMAP[e.code] !== undefined) {
      keys.add(e.code);
      state[KEYMAP[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (e.code === "Space") {
      if (!e.repeat) state.pressedDash = true;
      e.preventDefault();
    }
    if (e.code === "Enter") state.pressedStart = true;
    if (e.code === "KeyR") state.pressedRestart = true;
    if (e.code === "KeyP") state.pressedPause = true;
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    if (KEYMAP[e.code] !== undefined) state[KEYMAP[e.code]] = false;
  });

  canvas.addEventListener("mousemove", (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });

  canvas.addEventListener("mousedown", (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    if (!e.repeat) state.pressedDash = true;
  });

  window.addEventListener("mouseup", () => {
    state.mouseDown = false;
  });

  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    const p = toCanvas(t.clientX, t.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    state.pressedDash = true;
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    const t = e.touches[0];
    const p = toCanvas(t.clientX, t.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    state.mouseDown = false;
  });

  // The loop calls this after each frame so a press fires exactly once.
  state.consumeEdges = function consumeEdges() {
    const out = {
      dash: state.pressedDash,
      start: state.pressedStart,
      restart: state.pressedRestart,
      pause: state.pressedPause,
    };
    state.pressedDash = false;
    state.pressedStart = false;
    state.pressedRestart = false;
    state.pressedPause = false;
    return out;
  };

  return state;
}
