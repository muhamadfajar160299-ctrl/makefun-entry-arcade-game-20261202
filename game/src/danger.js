// Void Harvest — risk pays.
//
// One rule for the brave: the closer to death you harvest, the more it is
// worth. This file owns every rule that pays for risk, so the world only
// ever asks it three questions: is this collect dangerous, did the ship
// just graze a mine, and what do we call the death that just happened?
// Nothing here draws or moves anything; it only answers, and the world
// turns the answers into points, popups and the game-over line.
import { CFG } from "./config.js";

// A collect is dangerous when the shard sits close to a mine, or close to
// the live storm's band: the player had to fly into the threat to take it.
export function dangerFactor(world, x, y) {
  for (const m of world.mines) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < CFG.dangerRadius) return { mult: CFG.dangerMult, danger: true };
  }
  const st = world.storm;
  if (st && st.state === "live" && Math.abs(st.x - x) < CFG.stormDangerWidth) {
    return { mult: CFG.dangerMult, danger: true };
  }
  return { mult: 1, danger: false };
}

// A near miss is a mine passing close enough to kill, without touching:
// the ship was inside the danger ring and lived. It pays once, then waits
// out its cooldown, so one mine cannot be farmed for the same graze.
export function nearMissCheck(world, dt) {
  world.nmCooldown = Math.max(0, (world.nmCooldown || 0) - dt);
  if (world.nmCooldown > 0) return null;
  if (!world.ship || world.ship.invuln > 0) return null;
  let closest = Infinity;
  for (const m of world.mines) {
    const d = Math.hypot(m.x - world.ship.x, m.y - world.ship.y);
    if (d < closest) closest = d;
  }
  if (closest < CFG.nearMissRadius) {
    world.nmCooldown = CFG.nearMissCooldown;
    return { bonus: CFG.nearMissBonus };
  }
  return null;
}

// A streak earns its name out loud: the fifth and tenth collects in a row
// get a callout of their own, so a run's peak moment reads on screen.
export function milestoneText(combo) {
  if (combo === 5) return "COMBO x5 — ON FIRE!";
  if (combo === 10) return "COMBO x10 — VOID MASTER!";
  return null;
}

// Every death gets its reason on the game-over screen, in the player's own
// words: a mine tore the ship apart, or the storm swallowed it whole.
export function deathLine(cause) {
  if (cause === "mine") return "TORN APART BY A MINE";
  if (cause === "storm") return "SWALLOWED BY THE VOID STORM";
  return "THE VOID ATE YOUR SHIP";
}
