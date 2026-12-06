// config.js — stage geometry, palette and timing for The Last Ferry Bell.
// One painted room, 1280x720: the scene fills the top, a dialogue bar and
// an inventory strip sit below it so every screenshot shows the whole game.

export const STAGE = {
  width: 1280,
  height: 720,
  sceneBottom: 548, // painted room ends here
  dialogueTop: 548, // dialogue bar: 548..632
  dialogueBottom: 632,
  stripTop: 632, // verb buttons + inventory strip: 632..720
};

export const PALETTE = {
  ink: "#141824",
  brass: "#d9a441",
  brassLight: "#f4cf7d",
  brassDark: "#8a6420",
  parchment: "#f0e3c0",
  parchmentDim: "#c9b98d",
  teal: "#2e6f73",
  seaDeep: "#173a4d",
  duskTop: "#2b3358",
  duskMid: "#7a4a63",
  duskLow: "#e08a4e",
  woodDark: "#4a3220",
  woodMid: "#6d4a2c",
  woodLight: "#8f653a",
  maraDress: "#7a2e3f",
  maraScarf: "#e0b34c",
  playerCoat: "#27536b",
  playerScarf: "#c94f38",
  glow: "rgba(255, 190, 90, 0.55)",
};

export const TIMING = {
  walkSpeed: 340, // px per second toward a hotspot stand point
  typewriterMs: 16, // per character of a dialogue line
  lineHoldMs: 2600, // a finished line lingers this long before the next
  fogDrift: 0.012, // fog band speed, px per ms
};

export const VERBS = [
  { id: "use", label: "Use", key: "u" },
  { id: "look", label: "Look", key: "l" },
  { id: "talk", label: "Talk", key: "t" },
  { id: "walk", label: "Walk", key: "w" },
];

// Where each verb button and inventory slot sits in the bottom strip.
export const STRIP = {
  verbX: 24,
  verbW: 104,
  verbH: 56,
  verbGap: 12,
  slotSize: 64,
  slotGap: 12,
  slotRight: 1256,
};

export function verbButtonRect(index) {
  return {
    x: STRIP.verbX + index * (STRIP.verbW + STRIP.verbGap),
    y: STAGE.stripTop + 16,
    w: STRIP.verbW,
    h: STRIP.verbH,
  };
}

export function inventorySlotRect(index, count) {
  const totalW = count * STRIP.slotSize + (count - 1) * STRIP.slotGap;
  return {
    x: STRIP.slotRight - totalW + index * (STRIP.slotSize + STRIP.slotGap),
    y: STAGE.stripTop + 12,
    w: STRIP.slotSize,
    h: STRIP.slotSize,
  };
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
