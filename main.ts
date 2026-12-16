// Twin Windows entry point: builds the make.fun dossier for this repository.
// Run with Node 22:  MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const outDir = process.env.MAKEFUN_OUTPUT_DIR || ".";
mkdirSync(outDir, { recursive: true });

const dossier = buildDossier(".", {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, "dossier.json"), dossier);
console.log("Twin Windows dossier written:", dossier.length, "bytes ->", join(outDir, "dossier.json"));
