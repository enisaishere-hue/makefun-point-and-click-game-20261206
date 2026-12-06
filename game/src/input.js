// input.js — mouse and keyboard, translated into game intentions:
// hover a hotspot, click to walk-and-act, right-click to look (or to put
// an armed inventory item away), verb keys U / L / T / W, number keys
// arm inventory items, Space advances dialogue.

import { STAGE, VERBS, verbButtonRect, inventorySlotRect, pointInRect } from "./config.js";
import { hotspotAt } from "./world.js";

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * STAGE.width / rect.width,
    y: (event.clientY - rect.top) * STAGE.height / rect.height,
  };
}

// What a click at (x, y) means right now. Pure classification; main.js acts.
export function classifyClick(world, x, y, button) {
  if (y >= STAGE.stripTop) {
    for (let i = 0; i < VERBS.length; i++) {
      if (pointInRect(x, y, verbButtonRect(i))) return { kind: "verb", verb: VERBS[i].id };
    }
    const carried = world.inventory.carried;
    for (let i = 0; i < carried.length; i++) {
      if (pointInRect(x, y, inventorySlotRect(i, carried.length))) {
        return { kind: button === 2 ? "examine-item" : "arm-item", itemId: carried[i] };
      }
    }
    return { kind: "strip" };
  }
  if (y >= STAGE.dialogueTop) return { kind: "dialogue" };
  const hotspot = hotspotAt(world, x, y);
  if (hotspot) {
    return {
      kind: "hotspot",
      hotspotId: hotspot.id,
      verb: button === 2 ? "look" : world.verb,
      itemId: button === 2 ? null : world.inventory.selected,
    };
  }
  return { kind: "floor", x: Math.max(70, Math.min(1210, x)) };
}

export function attachInput(canvas, world, handlers) {
  const mouse = { x: 640, y: 300 };
  canvas.addEventListener("mousemove", (event) => {
    const p = canvasPoint(canvas, event);
    mouse.x = p.x; mouse.y = p.y;
    const hotspot = p.y < STAGE.dialogueTop ? hotspotAt(world, p.x, p.y) : null;
    world.hoverId = hotspot ? hotspot.id : null;
    canvas.style.cursor = hotspot || p.y >= STAGE.stripTop ? "pointer" : "default";
  });
  canvas.addEventListener("mousedown", (event) => {
    event.preventDefault();
    const p = canvasPoint(canvas, event);
    mouse.x = p.x; mouse.y = p.y;
    handlers.onClick(classifyClick(world, p.x, p.y, event.button), p);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    const verb = VERBS.find((v) => v.key === key);
    if (verb) { handlers.onVerb(verb.id); return; }
    if (key === " " || key === "enter") { event.preventDefault(); handlers.onAdvance(); return; }
    if (key === "escape") { handlers.onCancel(); return; }
    const slot = Number.parseInt(key, 10);
    if (slot >= 1 && slot <= world.inventory.carried.length) {
      handlers.onArmItem(world.inventory.carried[slot - 1]);
    }
    if (key === "arrowleft" || key === "a") handlers.onWalkKey(-1);
    if (key === "arrowright" || key === "d") handlers.onWalkKey(1);
  });
  return mouse;
}
