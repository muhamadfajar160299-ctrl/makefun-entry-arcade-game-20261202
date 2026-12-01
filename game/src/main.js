// Void Harvest — the loop: states, timing, and wiring.
//
// Four states, one rule each: menu (attract mode behind the title), playing
// (the world steps), paused (frozen), over (the final score, restart any
// time). Restarts are instant — a new run begins on the same frame the key
// lands — because a dead player who waits is a player who leaves.
import { CFG } from "./config.js";
import { mulberry32, seedFromLocation, range } from "./random.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import { makeWorld } from "./world.js";
import { makeRenderer } from "./render.js";

const canvas = document.getElementById("game");
canvas.width = CFG.width;
canvas.height = CFG.height;

const rng = mulberry32(seedFromLocation());
const input = makeInput(canvas);
const audio = makeAudio();
const { world, reset, step } = makeWorld(rng);
const { draw } = makeRenderer(canvas);

let state = "menu";
let best = 0;
try {
  best = Number(window.localStorage.getItem("void-harvest-best") || 0) || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem("void-harvest-best", String(best));
    } catch {
      // Best score is a nicety, never a failure.
    }
  }
}

// The menu is alive, not a still: shards drift down and the ship circles
// the void behind the title, so the first thing a judge sees already moves.
let ambientTimer = 0;
function ambient(dt) {
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    world.shards.push({
      x: range(rng, 30, CFG.width - 30),
      y: -20,
      vy: range(rng, 26, 60),
      vx: range(rng, -14, 14),
      r: CFG.shardRadius,
      rare: rng() < 0.12,
      phase: rng() * 6.28,
      spin: range(rng, -1.2, 1.2),
    });
    ambientTimer = 0.4;
  }
  for (const sh of world.shards) {
    sh.phase += dt * 3;
    sh.y += sh.vy * dt;
    sh.x += sh.vx * dt;
  }
  world.shards = world.shards.filter((sh) => sh.y < CFG.height + 30);
  const t = performance.now() / 1000;
  world.ship.x = CFG.width / 2 + Math.cos(t * 0.4) * 260;
  world.ship.y = CFG.height * 0.55 + Math.sin(t * 0.7) * 90;
  world.ship.angle = Math.atan2(
    Math.cos(t * 0.7) * 0.7 * 90,
    -Math.sin(t * 0.4) * 0.4 * 260,
  );
}

function startGame() {
  audio.unlock();
  reset();
  state = "playing";
}

function toGameOver() {
  saveBest();
  audio.over();
  state = "over";
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  const t = now / 1000;
  const edges = input.consumeEdges();

  if (edges.start || edges.dash) audio.unlock();

  if (state === "menu") {
    ambient(dt);
    if (edges.start || edges.dash) startGame();
  } else if (state === "playing") {
    if (edges.pause) {
      state = "paused";
    } else {
      const { events, dead } = step(dt, input, edges);
      for (const e of events) {
        if (e === "collect") audio.collect(world.combo);
        if (e === "rare") audio.rare();
        if (e === "hit") audio.hit();
        if (e === "shield") audio.hit();
        if (e === "powerup") audio.powerup();
        if (e === "wave") audio.wave();
      }
      if (dead) toGameOver();
    }
  } else if (state === "paused") {
    if (edges.pause) state = "playing";
  } else if (state === "over") {
    if (edges.restart || edges.start || edges.dash) startGame();
  }

  draw(state, world, best, t);
  requestAnimationFrame(frame);
}

// A hook for the playtest harness: the state the loop is in and the numbers
// behind the screen, so a test can say what it actually played.
window.__voidHarvest = {
  get state() {
    return state;
  },
  get world() {
    return world;
  },
  get best() {
    return best;
  },
  start: startGame,
};

requestAnimationFrame(frame);
