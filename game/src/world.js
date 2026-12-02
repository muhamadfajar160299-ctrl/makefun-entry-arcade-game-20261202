// Void Harvest — the world: entities, waves, collisions, scoring.
//
// The world owns every moving thing and every rule that changes the score.
// Rendering never touches these numbers; it only draws what the world holds.
// A frame is: spawn (timers) -> move (ship, shards, mines, storm) -> collide
// -> decay (combo, power-up timers) -> clean up what left the screen.
import { CFG } from "./config.js";
import { range, pick } from "./random.js";
import { dangerFactor, nearMissCheck, milestoneText } from "./danger.js";

const TAU = Math.PI * 2;

export function makeWorld(rng) {
  const world = {
    time: 0,
    wave: 1,
    score: 0,
    best: 0,
    lives: CFG.startLives,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    harvested: 0,
    shield: false,
    magnetTimer: 0,
    doubleTimer: 0,
    ship: null,
    shards: [],
    mines: [],
    powerups: [],
    particles: [],
    popups: [],
    storm: null, // { x, dir, state: 'warn'|'live', timer }
    deathCause: null, // 'mine' | 'storm' | null: what ended the run
    stats: { danger: 0, nearMiss: 0, milestones: 0 },
    nmCooldown: 0,
    shardTimer: 0,
    mineTimer: 0,
    powerTimer: CFG.powerupEvery,
    stormTimer: 12,
    shake: 0,
    flash: 0,
  };

  function resetShip() {
    world.ship = {
      x: CFG.width / 2,
      y: CFG.height * 0.62,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      dashTimer: 0,
      dashCd: 0,
      invuln: 0,
      thrust: 0,
    };
  }

  function reset() {
    world.time = 0;
    world.wave = 1;
    world.score = 0;
    world.lives = CFG.startLives;
    world.combo = 0;
    world.comboTimer = 0;
    world.maxCombo = 0;
    world.harvested = 0;
    world.shield = false;
    world.magnetTimer = 0;
    world.doubleTimer = 0;
    world.shards = [];
    world.mines = [];
    world.powerups = [];
    world.particles = [];
    world.popups = [];
    world.storm = null;
    world.deathCause = null;
    world.stats = { danger: 0, nearMiss: 0, milestones: 0 };
    world.nmCooldown = 0;
    world.shardTimer = 0.3;
    world.mineTimer = 1.8;
    world.powerTimer = CFG.powerupEvery;
    world.stormTimer = 20;
    world.shake = 0;
    world.flash = 0;
    resetShip();
    // An opening scatter so the first seconds already feel full.
    for (let i = 0; i < 14; i++) spawnShard(true);
  }

  function spawnShard(anywhere) {
    const rare = rng() < 0.12;
    world.shards.push({
      x: range(rng, 30, CFG.width - 30),
      y: anywhere ? range(rng, 40, CFG.height - 120) : -20,
      vy: range(rng, CFG.shardFallMin, CFG.shardFallMax),
      vx: range(rng, -14, 14),
      r: CFG.shardRadius,
      rare,
      phase: rng() * TAU,
      spin: range(rng, -1.2, 1.2),
    });
  }

  function spawnMine() {
    const fromLeft = rng() < 0.5;
    world.mines.push({
      x: fromLeft ? -24 : CFG.width + 24,
      y: range(rng, 60, CFG.height - 160),
      vx: (fromLeft ? 1 : -1) * range(rng, CFG.mineSpeedMin, CFG.mineSpeedMax),
      vy: range(rng, -20, 20),
      r: CFG.mineRadius,
      spin: range(rng, -2.4, 2.4),
      angle: rng() * TAU,
      wobble: rng() * TAU,
    });
  }

  const POWER_KINDS = ["shield", "magnet", "double"];
  function spawnPowerup() {
    world.powerups.push({
      kind: pick(rng, POWER_KINDS),
      x: range(rng, 60, CFG.width - 60),
      y: -20,
      vy: 42,
      r: 13,
      phase: rng() * TAU,
    });
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU;
      const s = range(rng, speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: range(rng, 0.35, 0.8),
        maxLife: 0.8,
        color,
        size: range(rng, 2, 4.5),
      });
    }
  }

  function popup(x, y, text, color) {
    world.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function addScore(base, x, y) {
    // Risk pays: a shard is worth its base times the combo, and double
    // points doubles it again. The popup shows what the player just earned.
    let value = base * Math.max(1, world.combo);
    if (world.doubleTimer > 0) value *= 2;
    world.score += value;
    popup(x, y - 14, `+${value}`, world.doubleTimer > 0 ? "#ffb14d" : "#ffd94a");
    return value;
  }

  function collectShard(s) {
    world.combo = Math.min(world.combo + 1, CFG.comboMax);
    world.comboTimer = CFG.comboWindow;
    world.maxCombo = Math.max(world.maxCombo, world.combo);
    world.harvested += 1;
    // Risk pays: a shard taken next to a mine or the live storm is worth
    // half as much again, and the game says so out loud.
    const dg = dangerFactor(world, s.x, s.y);
    const base = s.rare ? CFG.shardBaseValue * 5 : CFG.shardBaseValue;
    addScore(dg.danger ? Math.round(base * dg.mult) : base, s.x, s.y);
    if (dg.danger) {
      world.stats.danger += 1;
      popup(s.x, s.y - 40, "RISKY!", "#ff9df3");
    }
    const ms = milestoneText(world.combo);
    if (ms) {
      world.stats.milestones += 1;
      popup(s.x, s.y - 64, ms, "#ff9df3");
    }
    burst(s.x, s.y, s.rare ? "#7dff9e" : "#ffd94a", CFG.collectBurst, 190);
  }

  // Returns 'dead' when the ship just lost its last life. The cause rides
  // along so the game-over screen can name what killed the run.
  function hurtShip(events, cause) {
    if (world.ship.invuln > 0) return "safe";
    if (world.shield) {
      world.shield = false;
      world.ship.invuln = CFG.hitInvuln;
      world.shake = 14;
      burst(world.ship.x, world.ship.y, "#4da6ff", 26, 260);
      popup(world.ship.x, world.ship.y - 30, "SHIELD DOWN", "#4da6ff");
      events.push("shield");
      return "shield";
    }
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.ship.invuln = CFG.hitInvuln;
    world.shake = 20;
    world.flash = 0.35;
    burst(world.ship.x, world.ship.y, "#ff4d5e", CFG.explosionBurst, 320);
    events.push("hit");
    if (world.lives <= 0) {
      world.deathCause = cause;
      events.push("over");
      return "dead";
    }
    return "hit";
  }

  function startStorm() {
    const dir = rng() < 0.5 ? 1 : -1;
    world.storm = {
      x: dir === 1 ? -CFG.stormWidth : CFG.width + CFG.stormWidth,
      dir,
      state: "warn",
      timer: CFG.stormWarn,
    };
  }

  function steerShip(dt, input, events) {
    const s = world.ship;
    // Mouse steers when it has moved; keys steer when held. Whoever moved
    // last wins: a keypress zeroes the mouse target for that frame.
    const keyX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const keyY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (keyX !== 0 || keyY !== 0) {
      const len = Math.hypot(keyX, keyY);
      s.vx += (keyX / len) * CFG.shipAccel * dt;
      s.vy += (keyY / len) * CFG.shipAccel * dt;
      s.thrust = 1;
    } else if (input.mouseX !== null) {
      const dx = input.mouseX - s.x;
      const dy = input.mouseY - s.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const pull = Math.min(1, d / 90);
        s.vx += (dx / d) * CFG.shipAccel * 0.85 * pull * dt;
        s.vy += (dy / d) * CFG.shipAccel * 0.85 * pull * dt;
        s.thrust = 0.7;
      } else {
        s.thrust = 0;
      }
    } else {
      s.thrust = 0;
    }

    if (events.dash && s.dashCd <= 0) {
      const mx = input.mouseX !== null ? input.mouseX - s.x : 0;
      const my = input.mouseY !== null ? input.mouseY - s.y : -1;
      const d = Math.hypot(mx, my) || 1;
      const dirX = keyX !== 0 || keyY !== 0 ? keyX : mx / d;
      const dirY = keyX !== 0 || keyY !== 0 ? keyY : my / d;
      const len = Math.hypot(dirX, dirY) || 1;
      s.vx = (dirX / len) * CFG.dashSpeed;
      s.vy = (dirY / len) * CFG.dashSpeed;
      s.dashTimer = CFG.dashTime;
      s.dashCd = CFG.dashCooldown;
      s.invuln = Math.max(s.invuln, CFG.dashInvuln);
      burst(s.x, s.y, "#7ef3ff", 10, 160);
      events.dashed = true;
    }

    // Friction and speed cap, then move and clamp to the screen.
    const damp = Math.pow(CFG.shipFriction, dt * 60);
    s.vx *= damp;
    s.vy *= damp;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > CFG.shipMaxSpeed && s.dashTimer <= 0) {
      s.vx = (s.vx / sp) * CFG.shipMaxSpeed;
      s.vy = (s.vy / sp) * CFG.shipMaxSpeed;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.x = Math.max(CFG.shipRadius, Math.min(CFG.width - CFG.shipRadius, s.x));
    s.y = Math.max(CFG.shipRadius + 44, Math.min(CFG.height - CFG.shipRadius, s.y));
    const spd = Math.hypot(s.vx, s.vy);
    if (spd > 30) s.angle = Math.atan2(s.vy, s.vx);
    s.dashTimer = Math.max(0, s.dashTimer - dt);
    s.dashCd = Math.max(0, s.dashCd - dt);
    s.invuln = Math.max(0, s.invuln - dt);
  }

  function step(dt, input, edges) {
    const events = [];
    world.time += dt;

    // Waves tick every waveSeconds of play.
    const wave = Math.floor(world.time / CFG.waveSeconds) + 1;
    if (wave !== world.wave) {
      world.wave = wave;
      popup(CFG.width / 2, 200, `WAVE ${wave}`, "#eaf2ff");
      events.push("wave");
    }

    // Spawning accelerates with the wave, down to its floor.
    const w = world.wave;
    const shardEvery = Math.max(CFG.shardSpawnMin, CFG.shardSpawnEvery - (w - 1) * 0.07);
    const mineEvery = Math.max(CFG.mineSpawnMin, CFG.mineSpawnEvery - (w - 1) * 0.3);
    world.shardTimer -= dt;
    if (world.shardTimer <= 0) {
      spawnShard(false);
      if (w >= 3 && rng() < 0.35) spawnShard(false);
      world.shardTimer = shardEvery * range(rng, 0.8, 1.2);
    }
    world.mineTimer -= dt;
    if (world.mineTimer <= 0) {
      spawnMine();
      if (w >= 4 && rng() < 0.4) spawnMine();
      world.mineTimer = mineEvery * range(rng, 0.8, 1.25);
    }
    world.powerTimer -= dt;
    if (world.powerTimer <= 0) {
      spawnPowerup();
      world.powerTimer = CFG.powerupEvery * range(rng, 0.85, 1.3);
    }
    world.stormTimer -= dt;
    if (world.stormTimer <= 0 && !world.storm) {
      startStorm();
      world.stormTimer = 16 + w * 2;
    }

    steerShip(dt, input, { dash: edges.dash });

    const s = world.ship;

    // Shards fall, twinkle, and get pulled in by the magnet.
    for (const sh of world.shards) {
      sh.phase += dt * 3;
      if (world.magnetTimer > 0) {
        const dx = s.x - sh.x;
        const dy = s.y - sh.y;
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          sh.x += (dx / d) * 340 * dt;
          sh.y += (dy / d) * 340 * dt;
        }
      }
      sh.y += sh.vy * dt;
      sh.x += sh.vx * dt + Math.sin(sh.phase) * 12 * dt;
    }

    // Mines drift across and slowly turn toward the ship.
    for (const m of world.mines) {
      m.angle += m.spin * dt;
      m.wobble += dt * 2;
      const dx = s.x - m.x;
      const dy = s.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const turn = CFG.mineHomeTurn * (0.25 + w * 0.08) * dt;
      const want = Math.atan2(dy, dx);
      const cur = Math.atan2(m.vy, m.vx);
      let diff = want - cur;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      const na = cur + Math.max(-turn, Math.min(turn, diff));
      const sp = Math.hypot(m.vx, m.vy);
      m.vx = Math.cos(na) * sp;
      m.vy = Math.sin(na) * sp;
      m.x += m.vx * dt;
      m.y += m.vy * dt + Math.sin(m.wobble) * 18 * dt;
    }

    for (const p of world.powerups) {
      p.phase += dt * 3;
      p.y += p.vy * dt;
    }

    // The storm: warn, then sweep lethally across.
    if (world.storm) {
      const st = world.storm;
      if (st.state === "warn") {
        st.timer -= dt;
        if (st.timer <= 0) {
          st.state = "live";
          events.push("storm");
        }
      } else {
        st.x += st.dir * CFG.stormSpeed * dt;
        if ((st.dir === 1 && st.x - CFG.stormWidth / 2 > CFG.width) ||
            (st.dir === -1 && st.x + CFG.stormWidth / 2 < 0)) {
          world.storm = null;
        }
      }
    }

    // Collisions: shards are collected, mines and the live storm hurt.
    const collectR = CFG.shipRadius + CFG.shardRadius + 6;
    for (let i = world.shards.length - 1; i >= 0; i--) {
      const sh = world.shards[i];
      if (Math.hypot(sh.x - s.x, sh.y - s.y) < collectR) {
        collectShard(sh);
        events.push(sh.rare ? "rare" : "collect");
        world.shards.splice(i, 1);
      }
    }
    const hitR = CFG.shipRadius + CFG.mineRadius - 4;
    for (let i = world.mines.length - 1; i >= 0; i--) {
      const m = world.mines[i];
      if (Math.hypot(m.x - s.x, m.y - s.y) < hitR) {
        const res = hurtShip(events, "mine");
        world.mines.splice(i, 1);
        if (res === "dead") return { events, dead: true };
      }
    }
    if (world.storm && world.storm.state === "live") {
      if (Math.abs(s.x - world.storm.x) < CFG.stormWidth / 2 + CFG.shipRadius - 6) {
        const res = hurtShip(events, "storm");
        if (res === "dead") return { events, dead: true };
      }
    }
    for (let i = world.powerups.length - 1; i >= 0; i--) {
      const p = world.powerups[i];
      if (Math.hypot(p.x - s.x, p.y - s.y) < CFG.shipRadius + p.r + 4) {
        if (p.kind === "shield") world.shield = true;
        if (p.kind === "magnet") world.magnetTimer = CFG.magnetTime;
        if (p.kind === "double") world.doubleTimer = CFG.doubleTime;
        popup(s.x, s.y - 30, p.kind.toUpperCase() + "!", "#9fb2d8");
        burst(p.x, p.y, "#ff9df3", 18, 200);
        events.push("powerup");
        world.powerups.splice(i, 1);
      }
    }

    // Grazing a mine without dying pays a near-miss bonus: flying close is
    // a skill the score should remember.
    const nm = nearMissCheck(world, dt);
    if (nm) {
      world.stats.nearMiss += 1;
      world.score += nm.bonus;
      popup(world.ship.x, world.ship.y - 30, `CLOSE! +${nm.bonus}`, "#7ef3ff");
    }

    // Decay: combo, power-up timers, particles, popups, shake, flash.
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }
    world.magnetTimer = Math.max(0, world.magnetTimer - dt);
    world.doubleTimer = Math.max(0, world.doubleTimer - dt);
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.popups.length - 1; i >= 0; i--) {
      const p = world.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) world.popups.splice(i, 1);
    }
    world.shake = Math.max(0, world.shake - dt * 40);
    world.flash = Math.max(0, world.flash - dt);

    // Clean up what drifted off-screen.
    world.shards = world.shards.filter((sh) => sh.y < CFG.height + 30);
    world.mines = world.mines.filter((m) => m.x > -80 && m.x < CFG.width + 80 && m.y > -80 && m.y < CFG.height + 80);
    world.powerups = world.powerups.filter((p) => p.y < CFG.height + 30);

    return { events, dead: false };
  }

  reset();
  return { world, reset, step };
}
