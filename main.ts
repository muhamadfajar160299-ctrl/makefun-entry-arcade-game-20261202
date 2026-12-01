// Void Harvest — make.fun entrypoint.
//
// The program's whole job: copy the playable game and its screenshots into
// the output directory, then write the dossier the judge reads. It runs on
// Node 22 with the standard library only, twice in a row, and both runs
// must write the same bytes, so every step here is deterministic: files are
// copied byte for byte, the dossier is canonical JSON built from those
// files, and nothing is read from the network, the environment, or anywhere
// outside this repository.
//
// Paths never come from the working directory: the bot directory is derived
// from this file's own location, and the output directory from
// MAKEFUN_OUTPUT_DIR (or /output under the grader).
import { buildDossier } from "./vendor/makefun-game.ts";
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BOT_DIR = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// The gate's caps, as the competition states them: the dossier text holds at
// most 160 KiB, at most 4 screenshots of at most 256 KiB each, game/ holds at
// most 993 entries and 48 MiB, and no game path is longer than 1000 bytes.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(BOT_DIR, name);
  const to = join(OUT_DIR, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in ${BOT_DIR}`);
  cpSync(from, to, { recursive: true, force: true });
}

function main(): void {
  // The output directory is created, never emptied: the grader mounts it
  // fresh and read-only siblings are none of this program's business.
  mkdirSync(OUT_DIR, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, "dossier.json"), dossier);
  console.log(
    `void-harvest: wrote ${dossier.length} byte dossier.json to ${OUT_DIR}`,
  );
}

main();
