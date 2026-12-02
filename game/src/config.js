// Void Harvest — tuning and palette.
//
// Every number the game balances on lives here, in one place, so a playtest
// fix is a one-line change and the rest of the code only ever reads these.
export const CFG = {
  // Canvas the game draws on. Screenshots are taken at this size.
  width: 1280,
  height: 720,

  // The ship.
  shipRadius: 16,
  shipAccel: 2600,
  shipMaxSpeed: 520,
  shipFriction: 0.9, // per-frame velocity kept when no input (0..1, applied per 60fps step)
  dashSpeed: 950,
  dashTime: 0.16,
  dashCooldown: 1.1,
  dashInvuln: 0.35,

  // Lives and damage.
  startLives: 3,
  hitInvuln: 1.6,

  // Shards: the things you harvest.
  shardRadius: 9,
  shardBaseValue: 10,
  shardFallMin: 26,
  shardFallMax: 60,
  shardSpawnEvery: 0.55, // seconds between spawns at wave 1
  shardSpawnMin: 0.16, // fastest spawn interval, reached at high waves
  comboWindow: 2.5, // seconds to keep a combo alive between collects
  comboMax: 10,

  // Risk pays: shards harvested close to danger are worth more, and grazing
  // a mine without dying pays a near-miss bonus.
  dangerRadius: 130, // a shard counts as dangerous this close to a mine
  dangerMult: 1.5,
  stormDangerWidth: 170, // collecting this close to the live storm is dangerous
  nearMissRadius: 110,
  nearMissBonus: 25,
  nearMissCooldown: 1.5,

  // Mines: the things that end a run.
  mineRadius: 15,
  mineSpawnEvery: 3.4,
  mineSpawnMin: 1.2,
  mineSpeedMin: 45,
  mineSpeedMax: 130,
  mineHomeTurn: 0.7, // how hard mines steer toward the ship, radians/sec

  // The void storm: a sweeping damage band, one per wave.
  stormWarn: 1.4, // seconds of warning before the band turns lethal
  stormWidth: 110,
  stormSpeed: 170,

  // Power-ups.
  powerupEvery: 14, // seconds between power-up drops, on average
  magnetTime: 8,
  doubleTime: 10,

  // Waves: a new wave every 25 seconds.
  waveSeconds: 25,

  // Particles and popups.
  collectBurst: 14,
  explosionBurst: 42,
};

export const PALETTE = {
  void: "#05060f",
  voidDeep: "#0a0d24",
  nebulaA: "#1b2a6b",
  nebulaB: "#3d1b6b",
  ship: "#7ef3ff",
  shipCore: "#ffffff",
  shard: "#ffd94a",
  shardCore: "#fff6c8",
  shardRare: "#7dff9e",
  mine: "#ff4d5e",
  mineCore: "#ff8a94",
  storm: "#b04dff",
  powerShield: "#4da6ff",
  powerMagnet: "#ff9df3",
  powerDouble: "#ffb14d",
  text: "#eaf2ff",
  textDim: "#9fb2d8",
  danger: "#ff5c6c",
};

export const NAMES = {
  title: "VOID HARVEST",
  tagline: "The void eats everything. Harvest it first.",
};
