// main.js — boot, the frame loop, and walking to a hotspot before acting.
// A click never teleports: the player walks to the hotspot's stand point,
// turns to face it, and only then does the verb (or armed item) happen.

import { TIMING } from "./config.js";
import { createWorld, hotspotById, interact, examineItem } from "./world.js";
import { createDialogue, advanceDialogue, updateDialogue, isSpeaking } from "./dialogue.js";
import { selectItem } from "./inventory.js";
import { attachInput } from "./input.js";
import { drawGame } from "./render.js";
import { ensureAudio, sfx } from "./audio.js";
import { applyShotStaging } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const world = createWorld();
const dialogue = createDialogue();
applyShotStaging(world, dialogue, window.location.search);

let stepTimer = 0;

function walkTo(x, pendingAction) {
  world.player.targetX = x;
  world.pendingAction = pendingAction || null;
  if (Math.abs(world.player.x - x) > 6) {
    world.player.facing = x > world.player.x ? 1 : -1;
  }
}

function arrive() {
  const action = world.pendingAction;
  world.pendingAction = null;
  if (!action) return;
  const hotspot = hotspotById(action.hotspotId);
  if (hotspot) {
    const centre = hotspot.rect.x + hotspot.rect.w / 2;
    world.player.facing = centre >= world.player.x ? 1 : -1;
  }
  interact(world, dialogue, action.hotspotId, action.verb, action.itemId);
  if (action.itemId) world.inventory.selected = null;
}

function updatePlayer(dtMs) {
  const p = world.player;
  if (p.targetX === null || Math.abs(p.targetX - p.x) <= 4) {
    if (p.walking) { p.walking = false; p.targetX = null; arrive(); }
    return;
  }
  const step = TIMING.walkSpeed * dtMs / 1000;
  const dir = Math.sign(p.targetX - p.x);
  p.x += dir * Math.min(step, Math.abs(p.targetX - p.x));
  p.facing = dir;
  p.walking = true;
  p.walkPhase += dtMs / 95;
  stepTimer += dtMs;
  if (stepTimer > 300) { stepTimer = 0; sfx.step(); }
}

function updateWorld(dtMs) {
  updatePlayer(dtMs);
  updateDialogue(dialogue, dtMs);
  if (world.bellSwing > 0) world.bellSwing = Math.max(0, world.bellSwing - dtMs / 1000);
  if (world.flags.bellRung && world.ferryApproach < 1) {
    world.ferryApproach = Math.min(1, world.ferryApproach + dtMs / 9000);
  }
}

const mouse = attachInput(canvas, world, {
  onClick(action) {
    ensureAudio();
    if (action.kind === "dialogue") { advanceDialogue(dialogue); return; }
    if (action.kind === "verb") {
      world.verb = action.verb;
      world.inventory.selected = null;
      sfx.click();
      return;
    }
    if (action.kind === "arm-item") {
      selectItem(world.inventory, action.itemId);
      sfx.click();
      return;
    }
    if (action.kind === "examine-item") { examineItem(dialogue, action.itemId); return; }
    if (action.kind === "floor") {
      if (world.verb === "walk" || !isSpeaking(dialogue)) walkTo(action.x, null);
      return;
    }
    if (action.kind === "hotspot") {
      sfx.click();
      const hotspot = hotspotById(action.hotspotId);
      walkTo(hotspot.standX, {
        hotspotId: action.hotspotId,
        verb: action.verb,
        itemId: action.itemId,
      });
    }
  },
  onVerb(verb) {
    ensureAudio();
    world.verb = verb;
    world.inventory.selected = null;
    sfx.click();
  },
  onAdvance() { advanceDialogue(dialogue); },
  onCancel() { world.inventory.selected = null; world.verb = "use"; },
  onArmItem(itemId) { ensureAudio(); selectItem(world.inventory, itemId); sfx.click(); },
  onWalkKey(dir) {
    ensureAudio();
    walkTo(Math.max(70, Math.min(1210, world.player.x + dir * 160)), null);
  },
});

let lastMs = performance.now();
function frame(nowMs) {
  const dtMs = Math.min(50, nowMs - lastMs);
  lastMs = nowMs;
  updateWorld(dtMs);
  drawGame(ctx, world, dialogue, mouse, nowMs);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for playtesting in the console; harmless in production.
window.ferryBell = { world, dialogue };
