// main.ts — hand-in program for The Last Ferry Bell (program/v1).
// Copies game/ and screenshots/ from beside this file into the output
// directory (/output in the grader, $MAKEFUN_OUTPUT_DIR outside it) and
// writes dossier.json there with buildDossier from vendor/makefun-game.ts.
// The output folder itself is never removed and never chmodded — only its
// contents are emptied and refilled, so the grader's own directory and its
// permissions survive untouched. Both runs write identical bytes.

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The competition's dossier caps: 160 KiB of source text, at most four
// screenshots of at most 256 KiB each.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function emptyContents(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Copied files may arrive read-only from the repository snapshot; make the
// copies writable and readable without touching the output folder itself.
function fixModes(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      fixModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function copyTree(name: string): void {
  const from = join(here, name);
  const to = join(out, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
  fixModes(to);
}

mkdirSync(out, { recursive: true });
emptyContents(out);
copyTree("game");
copyTree("screenshots");

const shots = readdirSync(join(out, "screenshots"))
  .filter((name) => !name.startsWith("."))
  .sort();
if (shots.length < 3 || shots.length > caps.screenshots.max) {
  throw new Error(`main.ts: expected 3-4 screenshots, found ${shots.length}`);
}
if (!existsSync(join(out, "game", "index.html"))) {
  throw new Error("main.ts: game/index.html is missing");
}

const dossier = buildDossier(out, caps);
writeFileSync(join(out, "dossier.json"), dossier);
console.log(
  `The Last Ferry Bell handed in: game/ + ${shots.length} screenshots ` +
    `(${shots.join(", ")}) + dossier.json (${dossier.length} bytes) -> ${out}`,
);
