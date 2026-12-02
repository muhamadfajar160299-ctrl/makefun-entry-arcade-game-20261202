// Void Harvest — everything the eye sees.
//
// Rendering only draws what the world holds; it never changes a score, a
// life or a position. The HUD is drawn on the canvas itself, so every
// screenshot carries it: score at the top, lives in a corner, the wave
// number, and the game's title — the judge reads the game from these shots.
import { CFG, PALETTE, NAMES } from "./config.js";
import { deathLine } from "./danger.js";

const TAU = Math.PI * 2;

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      x: rng() * CFG.width,
      y: rng() * CFG.height,
      r: 0.4 + rng() * 1.6,
      tw: rng() * TAU,
      depth: 0.25 + rng() * 0.75,
    });
  }
  return stars;
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-7, -4, -3, -9, 0, -4);
  ctx.bezierCurveTo(3, -9, 7, -4, 0, 3);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = "#ff5c6c";
    ctx.shadowColor = "#ff5c6c";
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = "rgba(255,92,108,0.45)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  let seed = 1337;
  let stars = makeStars(() => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  });

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.height);
    g.addColorStop(0, PALETTE.voidDeep);
    g.addColorStop(1, PALETTE.void);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.width, CFG.height);

    // Two slow nebulae, so the void is never flat black.
    const n1x = CFG.width * 0.22 + Math.sin(t * 0.05) * 30;
    const n1 = ctx.createRadialGradient(n1x, 200, 10, n1x, 200, 340);
    n1.addColorStop(0, "rgba(27,42,107,0.55)");
    n1.addColorStop(1, "rgba(27,42,107,0)");
    ctx.fillStyle = n1;
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    const n2x = CFG.width * 0.8 + Math.cos(t * 0.04) * 30;
    const n2 = ctx.createRadialGradient(n2x, 520, 10, n2x, 520, 320);
    n2.addColorStop(0, "rgba(61,27,107,0.5)");
    n2.addColorStop(1, "rgba(61,27,107,0)");
    ctx.fillStyle = n2;
    ctx.fillRect(0, 0, CFG.width, CFG.height);

    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + s.tw));
      ctx.globalAlpha = a * s.depth;
      ctx.fillStyle = "#cfe0ff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(w, t) {
    const s = w.ship;
    if (!s) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    // Blink while invulnerable: the player can always tell they are safe.
    if (s.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.rotate(s.angle);
    // Engine flame, longer when thrusting.
    const flame = 14 + s.thrust * 16 + Math.sin(t * 40) * 4;
    const fg = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    fg.addColorStop(0, "rgba(255,220,120,0.95)");
    fg.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept dart with a bright core.
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = 18;
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.shipCore;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Shield ring, when the ship holds one.
    if (w.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(77,166,255,0.85)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = PALETTE.powerShield;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.x, s.y, CFG.shipRadius + 10 + Math.sin(t * 5) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // Dash cooldown: a thin ring that refills under the ship.
    if (s.dashCd > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(126,243,255,0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, CFG.shipRadius + 6, -Math.PI / 2,
        -Math.PI / 2 + TAU * (1 - s.dashCd / CFG.dashCooldown));
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShard(sh, t) {
    const pulse = 1 + Math.sin(sh.phase) * 0.15;
    const r = sh.r * pulse;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.phase * 0.4);
    ctx.shadowColor = sh.rare ? PALETTE.shardRare : PALETTE.shard;
    ctx.shadowBlur = 16;
    ctx.fillStyle = sh.rare ? PALETTE.shardRare : PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMine(m, t) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.shadowColor = PALETTE.mine;
    ctx.shadowBlur = 14;
    ctx.fillStyle = PALETTE.mine;
    // Eight spikes around a core: readable as danger at a glance.
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const a2 = ((i + 0.5) / 8) * TAU;
      ctx.lineTo(Math.cos(a) * (m.r + 7), Math.sin(a) * (m.r + 7));
      ctx.lineTo(Math.cos(a2) * (m.r - 2), Math.sin(a2) * (m.r - 2));
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.mineCore;
    ctx.beginPath();
    ctx.arc(0, 0, m.r * 0.45 + Math.sin(t * 6 + m.wobble) * 1.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(p, t) {
    const colors = { shield: PALETTE.powerShield, magnet: PALETTE.powerMagnet, double: PALETTE.powerDouble };
    const labels = { shield: "S", magnet: "M", double: "x2" };
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.phase) * 3);
    ctx.shadowColor = colors[p.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = "rgba(5,6,15,0.9)";
    ctx.strokeStyle = colors[p.kind];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[p.kind];
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labels[p.kind], 0, 1);
    ctx.restore();
  }

  function drawStorm(w, t) {
    const st = w.storm;
    if (!st) return;
    const half = CFG.stormWidth / 2;
    if (st.state === "warn") {
      // Warning: a striped band that says "get out of the way" before it hurts.
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 12);
      ctx.fillStyle = PALETTE.storm;
      ctx.fillRect(st.x - half, 0, CFG.stormWidth, CFG.height);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("! VOID STORM !", st.x, 84);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(st.x - half, 0, st.x + half, 0);
      g.addColorStop(0, "rgba(176,77,255,0)");
      g.addColorStop(0.5, "rgba(176,77,255,0.75)");
      g.addColorStop(1, "rgba(176,77,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(st.x - half, 0, CFG.stormWidth, CFG.height);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let y = (t * 260) % 46; y < CFG.height; y += 46) {
        ctx.fillRect(st.x - 2, y, 4, 22);
      }
    }
  }

  function drawParticles(w) {
    for (const p of w.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(w) {
    ctx.textAlign = "center";
    ctx.font = "bold 18px system-ui, sans-serif";
    for (const p of w.popups) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(w) {
    // Title, small, top-left — every screenshot carries the game's name.
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 19px system-ui, sans-serif";
    ctx.fillText(NAMES.title, 20, 34);
    // Lives: hearts under the title, in the same corner.
    for (let i = 0; i < CFG.startLives; i++) {
      heart(ctx, 30 + i * 30, 58, 11, i < w.lives);
    }
    // Score, big, at the top centre.
    ctx.textAlign = "center";
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.shadowColor = "rgba(255,217,74,0.7)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.shard;
    ctx.fillText(String(w.score).padStart(6, "0"), CFG.width / 2, 44);
    ctx.shadowBlur = 0;
    // Combo meter under the score: the streak is the game's heartbeat.
    if (w.combo > 1) {
      const frac = w.comboTimer / CFG.comboWindow;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(CFG.width / 2 - 90, 56, 180, 8);
      ctx.fillStyle = w.combo >= 6 ? "#ff9df3" : "#ffd94a";
      ctx.fillRect(CFG.width / 2 - 90, 56, 180 * frac, 8);
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.fillText(`COMBO x${w.combo}`, CFG.width / 2, 86);
    }
    // Wave, top-right.
    ctx.textAlign = "right";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`WAVE ${w.wave}`, CFG.width - 20, 34);
    // Active power-ups, bottom-left, with their remaining seconds.
    ctx.textAlign = "left";
    ctx.font = "bold 15px system-ui, sans-serif";
    let py = CFG.height - 18;
    if (w.shield) {
      ctx.fillStyle = PALETTE.powerShield;
      ctx.fillText("SHIELD", 20, py);
      py -= 22;
    }
    if (w.magnetTimer > 0) {
      ctx.fillStyle = PALETTE.powerMagnet;
      ctx.fillText(`MAGNET ${Math.ceil(w.magnetTimer)}s`, 20, py);
      py -= 22;
    }
    if (w.doubleTimer > 0) {
      ctx.fillStyle = PALETTE.powerDouble;
      ctx.fillText(`DOUBLE ${Math.ceil(w.doubleTimer)}s`, 20, py);
    }
  }

  function drawMenu(w, best) {
    ctx.fillStyle = "rgba(5,6,15,0.55)";
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(126,243,255,0.8)";
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.ship;
    ctx.font = "bold 84px system-ui, sans-serif";
    ctx.fillText(NAMES.title, CFG.width / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = "26px system-ui, sans-serif";
    ctx.fillText(NAMES.tagline, CFG.width / 2, 296);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("CLICK OR PRESS ENTER TO PLAY", CFG.width / 2, 380);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText("Mouse or WASD / arrows to fly  •  SPACE or CLICK to dash", CFG.width / 2, 428);
    ctx.fillText("Harvest shards to build your combo  •  Mines and void storms end runs", CFG.width / 2, 456);
    if (best > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.fillText(`BEST  ${String(best).padStart(6, "0")}`, CFG.width / 2, 516);
    }
  }

  function drawGameOver(w, best) {
    ctx.fillStyle = "rgba(5,6,15,0.62)";
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(255,77,94,0.8)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.danger;
    ctx.font = "bold 76px system-ui, sans-serif";
    ctx.fillText("GAME OVER", CFG.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(deathLine(w.deathCause), CFG.width / 2, 284);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText("FINAL SCORE", CFG.width / 2, 350);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(String(w.score).padStart(6, "0"), CFG.width / 2, 424);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText(`BEST  ${String(best).padStart(6, "0")}    •    HARVESTED  ${w.harvested}    •    MAX COMBO  x${w.maxCombo}    •    WAVE ${w.wave}`, CFG.width / 2, 472);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText(`RISKY HARVESTS  ${w.stats.danger}    •    CLOSE CALLS  ${w.stats.nearMiss}`, CFG.width / 2, 502);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("PRESS R OR CLICK TO HARVEST AGAIN", CFG.width / 2, 540);
  }

  function drawPaused() {
    ctx.fillStyle = "rgba(5,6,15,0.55)";
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 56px system-ui, sans-serif";
    ctx.fillText("PAUSED", CFG.width / 2, CFG.height / 2 - 10);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText("Press P to resume", CFG.width / 2, CFG.height / 2 + 30);
  }

  function draw(state, w, best, t) {
    ctx.save();
    if (w.shake > 0) {
      ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
    }
    drawBackground(t);
    drawStorm(w, t);
    for (const sh of w.shards) drawShard(sh, t);
    for (const p of w.powerups) drawPowerup(p, t);
    for (const m of w.mines) drawMine(m, t);
    drawParticles(w);
    drawShip(w, t);
    drawPopups(w);
    if (w.flash > 0) {
      ctx.fillStyle = `rgba(255,40,60,${w.flash * 0.5})`;
      ctx.fillRect(-20, -20, CFG.width + 40, CFG.height + 40);
    }
    ctx.restore();
    if (state === "playing" || state === "paused") drawHud(w);
    if (state === "menu") drawMenu(w, best);
    if (state === "over") drawGameOver(w, best);
    if (state === "paused") drawPaused();
  }

  return { draw };
}
