// render.js — the painted room. Every pixel is drawn with Canvas 2D code:
// dusk through the harbour window, the brass bell as focal point, Mara and
// the player as readable silhouettes, brass name plates on the hotspots,
// then the dialogue bar and inventory strip below the scene.

import { STAGE, PALETTE, VERBS, verbButtonRect, inventorySlotRect } from "./config.js";
import { HOTSPOTS, hotspotLabel } from "./world.js";
import { visibleLine } from "./dialogue.js";
import { ITEMS } from "./inventory.js";

const P = PALETTE;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export function drawGame(ctx, world, dialogue, mouse, timeMs) {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  drawRoom(ctx, world, timeMs);
  drawFurniture(ctx, world, timeMs);
  drawCat(ctx, world, timeMs);
  drawMara(ctx, world, timeMs);
  drawPlayer(ctx, world, timeMs);
  drawBell(ctx, world, timeMs);
  if (world.flags.lanternLit) drawLanternGlow(ctx, timeMs);
  drawNamePlates(ctx, world);
  drawObjective(ctx, world);
  if (world.hoverId) drawHoverTag(ctx, world, mouse);
  if (world.flags.bellRung && world.ferryApproach > 0.55) drawEndingBanner(ctx, world);
  drawDialogueBar(ctx, dialogue);
  drawStrip(ctx, world);
  drawVignette(ctx);
}

// ------------------------------------------------------------------ room

function drawRoom(ctx, world, timeMs) {
  // Wall: warm vertical planks, darker at the edges.
  const wall = ctx.createLinearGradient(0, 0, 0, STAGE.sceneBottom);
  wall.addColorStop(0, "#5d4128");
  wall.addColorStop(0.7, "#4c3420");
  wall.addColorStop(1, "#3a2817");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, STAGE.width, STAGE.sceneBottom);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  for (let x = 40; x < STAGE.width; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 430); ctx.stroke();
  }
  // Ceiling beams.
  ctx.fillStyle = "#2e1f12";
  ctx.fillRect(0, 0, STAGE.width, 26);
  for (const bx of [180, 640, 1100]) ctx.fillRect(bx - 14, 0, 28, 64);

  drawHarbourWindow(ctx, world, timeMs);
  drawPierGate(ctx, world);
  drawPhotoFrame(ctx);
  drawShelf(ctx);

  // Floor: perspective planks running to the viewer.
  const floor = ctx.createLinearGradient(0, 430, 0, STAGE.sceneBottom);
  floor.addColorStop(0, "#6d4a2c");
  floor.addColorStop(1, "#54371f");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 430, STAGE.width, STAGE.sceneBottom - 430);
  ctx.strokeStyle = "rgba(0,0,0,0.30)";
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 90, 430);
    ctx.lineTo(640 + i * 170, STAGE.sceneBottom);
    ctx.stroke();
  }
  for (const fy of [452, 482, 516]) {
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(STAGE.width, fy); ctx.stroke();
  }
  // Woven rug under the bell rope.
  ellipse(ctx, 660, 516, 300, 30, "#6e2f3a");
  ellipse(ctx, 660, 516, 262, 24, "#84503a");
  ellipse(ctx, 660, 516, 210, 17, "#6e2f3a");
}

function drawHarbourWindow(ctx, world, timeMs) {
  const x = 424, y = 44, w = 432, h = 330;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 120);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 120);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, P.duskTop);
  sky.addColorStop(0.45, P.duskMid);
  sky.addColorStop(0.72, P.duskLow);
  sky.addColorStop(0.74, "#f2b06e");
  sky.addColorStop(1, P.seaDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Low sun and its path on the water.
  ellipse(ctx, x + w / 2, y + 238, 34, 34, "#ffd9a0");
  ellipse(ctx, x + w / 2, y + 238, 52, 52, "rgba(255,190,110,0.35)");
  ctx.fillStyle = "rgba(255,205,140,0.30)";
  for (let i = 0; i < 9; i++) {
    const wy = y + 252 + i * 13;
    const ww = 20 + i * 9 + Math.sin(timeMs / 700 + i) * 7;
    ctx.fillRect(x + w / 2 - ww / 2, wy, ww, 2);
  }
  // Headlands.
  ctx.fillStyle = "#232c47";
  ctx.beginPath();
  ctx.moveTo(x, y + 246); ctx.lineTo(x + 120, y + 196); ctx.lineTo(x + 210, y + 246);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w, y + 246); ctx.lineTo(x + w - 130, y + 188); ctx.lineTo(x + w - 220, y + 246);
  ctx.closePath(); ctx.fill();
  drawFerry(ctx, world, x, y, w, timeMs);
  // Fog bands drifting in — thinner once the bell has rung.
  const fogAlpha = world.flags.bellRung ? 0.20 : 0.40;
  for (let i = 0; i < 5; i++) {
    const drift = ((timeMs * 0.012 * (i + 1)) % (w + 320)) - 160;
    const fy = y + 150 + i * 44;
    for (const [fx, fr] of [[x + drift, 210], [x + w - drift * 0.7, 170]]) {
      const puff = ctx.createRadialGradient(fx, fy, 10, fx, fy, fr);
      puff.addColorStop(0, `rgba(235,238,245,${Math.max(0.05, fogAlpha - i * 0.05)})`);
      puff.addColorStop(1, "rgba(235,238,245,0)");
      ctx.fillStyle = puff;
      ctx.save();
      ctx.translate(fx, fy); ctx.scale(1, 0.16); ctx.translate(-fx, -fy);
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  // Frame and mullions.
  ctx.strokeStyle = "#2e1f12";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 120);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 120);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 6); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 190); ctx.lineTo(x + w - 4, y + 190); ctx.stroke();
  ctx.fillStyle = "#2e1f12";
  ctx.fillRect(x - 14, y + h, w + 28, 14);
}

function drawFerry(ctx, world, x, y, w, timeMs) {
  const approach = world.ferryApproach;
  if (approach <= 0.02) {
    // Two faint lights, lost in the fog, far out.
    const tw = 0.35 + 0.2 * Math.sin(timeMs / 900);
    ellipse(ctx, x + w / 2 - 60, y + 232, 5, 5, `rgba(255,220,150,${tw})`);
    ellipse(ctx, x + w / 2 - 38, y + 228, 4, 4, `rgba(255,220,150,${tw})`);
    return;
  }
  const fx = x + w / 2 - 150 + approach * 120;
  const fy = y + 238 + approach * 26;
  const s = 0.55 + approach * 0.75;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(s, s);
  ctx.fillStyle = "#1c2438";
  ctx.beginPath(); // hull
  ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(52, 20); ctx.lineTo(-52, 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-46, -26, 92, 26); // cabin deck
  ctx.fillRect(-14, -46, 30, 22); // wheelhouse
  ctx.fillRect(26, -58, 10, 34); // funnel
  ctx.fillStyle = "#ffd98c"; // lit windows
  for (let i = 0; i < 6; i++) ctx.fillRect(-40 + i * 15, -19, 9, 11);
  ctx.fillRect(-8, -41, 18, 10);
  ellipse(ctx, 0, -66, 5, 5, "#ffe9b0"); // mast light
  ctx.restore();
}

function drawPierGate(ctx, world) {
  const x = 1152, y = 84, w = 118, h = 300;
  ctx.fillStyle = "#33414f";
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * w / 4, y + 6); ctx.lineTo(x + i * w / 4, y + h - 6); ctx.stroke();
  }
  // Fog pressing at the gate window.
  ctx.fillStyle = "rgba(230,236,245,0.75)";
  rr(ctx, x + 22, y + 26, w - 44, 74, 6); ctx.fill();
  ctx.strokeStyle = "#1d2733"; ctx.lineWidth = 5;
  rr(ctx, x + 22, y + 26, w - 44, 74, 6); ctx.stroke();
  // Chain and padlock.
  ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 8, y + 168); ctx.quadraticCurveTo(x + w / 2, y + 196, x + w - 8, y + 168); ctx.stroke();
  ctx.fillStyle = world.flags.bellRung ? "#7d8a96" : P.brass;
  rr(ctx, x + w / 2 - 15, y + 182, 30, 34, 5); ctx.fill();
  ctx.strokeStyle = "#5c6670"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 182, 11, Math.PI, 0); ctx.stroke();
  ellipse(ctx, x + w / 2, y + 198, 4, 6, "#3a2c10");
}

function drawPhotoFrame(ctx) {
  const x = 1046, y = 146, w = 98, h = 78;
  ctx.fillStyle = P.brassDark; rr(ctx, x - 6, y - 6, w + 12, h + 12, 4); ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#c8b28a"); grad.addColorStop(1, "#8a7350");
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  ellipse(ctx, x + 34, y + 28, 10, 12, "#7a5a3a"); // young Mara
  ctx.fillStyle = "#4a2c33"; // her dress, sepia-dark
  ctx.beginPath(); ctx.moveTo(x + 16, y + h); ctx.quadraticCurveTo(x + 22, y + 44, x + 34, y + 40);
  ctx.quadraticCurveTo(x + 46, y + 44, x + 52, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3a2c1c"; // dark hair in a bun, before it silvered
  ctx.beginPath(); ctx.arc(x + 34, y + 22, 11, Math.PI, 0); ctx.fill();
  ellipse(ctx, x + 42, y + 12, 6, 6, "#3a2c1c");
  ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 3.5; // the bell rope in her hand
  ctx.beginPath(); ctx.moveTo(x + 76, y + 22); ctx.lineTo(x + 50, y + 50); ctx.stroke();
  ctx.fillStyle = "#8a6420"; // the bell itself, small and bright
  ctx.beginPath();
  ctx.moveTo(x + 66, y + 6); ctx.quadraticCurveTo(x + 62, y + 20, x + 60, y + 26);
  ctx.lineTo(x + 92, y + 26); ctx.quadraticCurveTo(x + 90, y + 20, x + 86, y + 6);
  ctx.closePath(); ctx.fill();
}

function drawShelf(ctx) {
  ctx.fillStyle = "#2e1f12";
  ctx.fillRect(56, 196, 210, 10);
  const jars = ["#7a9e7e", "#b0793f", "#5d7d9e", "#9e5d6b"];
  jars.forEach((color, i) => {
    const jx = 72 + i * 50;
    ctx.fillStyle = color;
    rr(ctx, jx, 158, 34, 38, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(jx + 6, 164, 7, 26);
    ctx.fillStyle = "#2e1f12"; ctx.fillRect(jx + 4, 150, 26, 9);
  });
}

// -------------------------------------------------------------- furniture

function drawFurniture(ctx, world, timeMs) {
  drawBarrel(ctx, world, timeMs);
  if (!world.flags.hookTaken) drawHookOnRack(ctx);
  drawCrateAndLantern(ctx, world, timeMs);
  drawDeskAndLedger(ctx, world);
}

function drawBarrel(ctx, world, timeMs) {
  const x = 92, y = 330, w = 142, h = 186;
  ellipse(ctx, x + w / 2, y + h + 6, w / 2 + 8, 12, "rgba(0,0,0,0.35)");
  const body = ctx.createLinearGradient(x, 0, x + w, 0);
  body.addColorStop(0, "#5d3f24"); body.addColorStop(0.5, "#7d5836"); body.addColorStop(1, "#4c331d");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.quadraticCurveTo(x - 6, y + h / 2, x + 12, y + h);
  ctx.lineTo(x + w - 12, y + h);
  ctx.quadraticCurveTo(x + w + 6, y + h / 2, x + w - 10, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * w / 6, y + 4); ctx.lineTo(x + i * w / 6, y + h - 4); ctx.stroke();
  }
  ctx.strokeStyle = "#33393f"; ctx.lineWidth = 7;
  for (const by of [y + 34, y + h - 40]) {
    ctx.beginPath(); ctx.moveTo(x + 2, by); ctx.quadraticCurveTo(x + w / 2, by + 12, x + w - 2, by); ctx.stroke();
  }
  // Dark rainwater with a glint until the clapper is fished out.
  ellipse(ctx, x + w / 2, y + 6, w / 2 - 8, 15, "#16283a");
  ellipse(ctx, x + w / 2 - 18, y + 4, 26, 6, "rgba(160,200,230,0.35)");
  if (!world.flags.clapperFound) {
    const glint = 0.45 + 0.4 * Math.sin(timeMs / 480);
    ellipse(ctx, x + w / 2 + 16, y + 8, 9, 4, `rgba(244,207,125,${glint})`);
  }
  // Gutter pipe dripping into the barrel.
  ctx.strokeStyle = "#3c454e"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + w / 2 + 30, 120); ctx.lineTo(x + w / 2 + 30, y - 26); ctx.stroke();
  const dripY = y - 24 + ((timeMs / 9) % 26);
  ellipse(ctx, x + w / 2 + 30, dripY, 3, 5, "rgba(170,210,240,0.8)");
}

function drawHookOnRack(ctx) {
  ctx.strokeStyle = "#2e1f12"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(258, 150); ctx.lineTo(292, 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(258, 300); ctx.lineTo(292, 300); ctx.stroke();
  ctx.strokeStyle = "#a67c4a"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(282, 356); ctx.lineTo(266, 128); ctx.stroke();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(258, 116, 15, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
  ctx.lineCap = "butt";
}

function drawCrateAndLantern(ctx, world, timeMs) {
  // Crate the lantern stands on (and you stand on, to fit the clapper).
  ctx.fillStyle = "#6d4a2c"; ctx.fillRect(330, 420, 116, 96);
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 3;
  ctx.strokeRect(330, 420, 116, 96);
  ctx.beginPath(); ctx.moveTo(330, 420); ctx.lineTo(446, 516); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(446, 420); ctx.lineTo(330, 516); ctx.stroke();
  ctx.fillStyle = "#54371f"; ctx.fillRect(322, 408, 132, 14);

  const lx = 388, ly = 330; // lantern centre
  const lit = world.flags.lanternLit;
  if (lit) {
    const flicker = 0.85 + 0.15 * Math.sin(timeMs / 90) * Math.sin(timeMs / 37);
    const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 150 * flicker);
    glow.addColorStop(0, "rgba(255,205,110,0.55)");
    glow.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 150 * flicker, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#2c343c";
  rr(ctx, lx - 30, ly + 34, 60, 14, 4); ctx.fill(); // base
  ctx.beginPath(); // cap and handle
  ctx.moveTo(lx - 34, ly - 34); ctx.lineTo(lx + 34, ly - 34); ctx.lineTo(lx + 16, ly - 56);
  ctx.lineTo(lx - 16, ly - 56); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#2c343c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(lx, ly - 62, 16, Math.PI, 0); ctx.stroke();
  // Glass and flame.
  ctx.fillStyle = lit ? "rgba(255,190,95,0.30)" : "rgba(170,195,215,0.20)";
  rr(ctx, lx - 26, ly - 34, 52, 68, 10); ctx.fill();
  ctx.strokeStyle = "#2c343c"; ctx.lineWidth = 4;
  rr(ctx, lx - 26, ly - 34, 52, 68, 10); ctx.stroke();
  if (lit) {
    const sway = Math.sin(timeMs / 160) * 3;
    ellipse(ctx, lx + sway, ly + 8, 11, 20, "#ffb84d");
    ellipse(ctx, lx + sway, ly + 14, 6, 12, "#ffe9b0");
  } else {
    ctx.fillStyle = "#20262d"; ctx.fillRect(lx - 3, ly + 6, 6, 24); // cold wick
  }
}

function drawLanternGlow(ctx, timeMs) {
  // A second, wider wash so the whole room feels lamplit.
  const flicker = 0.9 + 0.1 * Math.sin(timeMs / 110);
  const glow = ctx.createRadialGradient(388, 330, 60, 640, 330, 760 * flicker);
  glow.addColorStop(0, "rgba(255,180,90,0.13)");
  glow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STAGE.width, STAGE.sceneBottom);
}

function drawDeskAndLedger(ctx, world) {
  const x = 1006, y = 402;
  ellipse(ctx, x + 110, 522, 130, 12, "rgba(0,0,0,0.35)");
  ctx.fillStyle = "#54371f"; ctx.fillRect(x, y, 224, 18); // top
  ctx.fillStyle = "#46301c";
  ctx.fillRect(x + 10, y + 18, 20, 96);
  ctx.fillRect(x + 194, y + 18, 20, 96);
  ctx.fillRect(x + 44, y + 30, 136, 40); // drawer bank
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 2;
  ctx.strokeRect(x + 44, y + 30, 136, 40);
  ellipse(ctx, x + 112, y + 50, 6, 6, P.brass);
  // The open tide ledger, pages bright when the lantern burns.
  const lx = x + 34, ly = y - 34;
  ctx.fillStyle = "#5d2f2f";
  rr(ctx, lx - 6, ly + 4, 168, 36, 4); ctx.fill(); // cover
  ctx.fillStyle = world.flags.lanternLit ? "#f4e8c8" : "#a99a7c";
  ctx.beginPath();
  ctx.moveTo(lx, ly + 30); ctx.quadraticCurveTo(lx + 38, ly + 12, lx + 78, ly + 26);
  ctx.lineTo(lx + 78, ly + 38); ctx.quadraticCurveTo(lx + 38, ly + 26, lx, ly + 38);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(lx + 156, ly + 30); ctx.quadraticCurveTo(lx + 118, ly + 12, lx + 78, ly + 26);
  ctx.lineTo(lx + 78, ly + 38); ctx.quadraticCurveTo(lx + 118, ly + 26, lx + 156, ly + 38);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,70,40,0.65)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(lx + 12, ly + 28 + i * 5); ctx.lineTo(lx + 66, ly + 30 + i * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx + 92, ly + 30 + i * 4); ctx.lineTo(lx + 144, ly + 28 + i * 5); ctx.stroke();
  }
  // Mara's mug, steaming.
  ctx.fillStyle = P.teal; rr(ctx, x + 196, y - 26, 24, 26, 4); ctx.fill();
  ctx.strokeStyle = P.teal; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x + 224, y - 14, 8, -Math.PI / 2, Math.PI / 2); ctx.stroke();
}

function drawCat(ctx, world, timeMs) {
  const x = 742, y = 498;
  const breathe = Math.sin(timeMs / 900) * 2;
  ellipse(ctx, x, y + 12, 62, 10, "rgba(0,0,0,0.3)");
  ellipse(ctx, x, y - breathe / 2, 54, 22 + breathe, "#3a3f4a"); // curled body
  ellipse(ctx, x - 42, y - 8, 20, 17, "#454b58"); // head
  ctx.fillStyle = "#454b58"; // ears
  ctx.beginPath(); ctx.moveTo(x - 56, y - 20); ctx.lineTo(x - 50, y - 34); ctx.lineTo(x - 42, y - 21); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 38, y - 22); ctx.lineTo(x - 30, y - 34); ctx.lineTo(x - 24, y - 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#2e333d"; ctx.lineWidth = 9; ctx.lineCap = "round"; // tail
  const tailWag = Math.sin(timeMs / 700) * 6;
  ctx.beginPath(); ctx.moveTo(x + 48, y + 4);
  ctx.quadraticCurveTo(x + 78, y - 6, x + 72, y - 24 + tailWag); ctx.stroke();
  ctx.lineCap = "butt";
  ctx.strokeStyle = "#20242c"; ctx.lineWidth = 2.5; // closed, contented eye
  ctx.beginPath(); ctx.arc(x - 48, y - 9, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (world.flags.catPetted) {
    ctx.fillStyle = "rgba(240,227,192,0.85)";
    ctx.font = "italic 15px Georgia, serif";
    ctx.fillText("purr…", x - 70, y - 44 + Math.sin(timeMs / 600) * 3);
  }
}

// -------------------------------------------------------------- characters

function drawMara(ctx, world, timeMs) {
  const { x, feetY, mood } = world.mara;
  const bob = Math.sin(timeMs / 1100) * 2;
  ellipse(ctx, x, feetY + 6, 52, 10, "rgba(0,0,0,0.4)");
  // Long dress, readable by silhouette.
  const dress = ctx.createLinearGradient(x - 46, 0, x + 46, 0);
  dress.addColorStop(0, "#5d2231"); dress.addColorStop(0.5, P.maraDress); dress.addColorStop(1, "#4c1c29");
  ctx.fillStyle = dress;
  ctx.beginPath();
  ctx.moveTo(x - 24, feetY - 196 + bob);
  ctx.quadraticCurveTo(x - 50, feetY - 90, x - 54, feetY);
  ctx.lineTo(x + 54, feetY);
  ctx.quadraticCurveTo(x + 50, feetY - 90, x + 24, feetY - 196 + bob);
  ctx.closePath(); ctx.fill();
  // Apron.
  ctx.fillStyle = "#e6d9bc";
  ctx.beginPath();
  ctx.moveTo(x - 20, feetY - 140 + bob);
  ctx.lineTo(x + 20, feetY - 140 + bob);
  ctx.lineTo(x + 30, feetY - 8);
  ctx.lineTo(x - 30, feetY - 8);
  ctx.closePath(); ctx.fill();
  // Arms: one on her hip, one holding the mug up when hopeful.
  ctx.strokeStyle = P.maraDress; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 22, feetY - 182 + bob);
  ctx.quadraticCurveTo(x - 52, feetY - 140, x - 40, feetY - 104); ctx.stroke();
  const raise = mood === "joyful" ? -46 : mood === "hopeful" ? -18 : 0;
  ctx.beginPath(); ctx.moveTo(x + 22, feetY - 182 + bob);
  ctx.quadraticCurveTo(x + 54, feetY - 146 + raise, x + 46, feetY - 108 + raise); ctx.stroke();
  ctx.lineCap = "butt";
  ellipse(ctx, x - 40, feetY - 102, 8, 8, "#d9a37e"); // hands
  ellipse(ctx, x + 46, feetY - 106 + raise, 8, 8, "#d9a37e");
  // Scarf, head, silver bun.
  ctx.fillStyle = P.maraScarf;
  ctx.beginPath();
  ctx.moveTo(x - 22, feetY - 196 + bob); ctx.lineTo(x + 22, feetY - 196 + bob);
  ctx.lineTo(x + 8, feetY - 156 + bob); ctx.lineTo(x - 10, feetY - 162 + bob);
  ctx.closePath(); ctx.fill();
  ellipse(ctx, x, feetY - 222 + bob, 25, 29, "#e3ac84");
  ctx.fillStyle = "#b9bec9"; // silver hair: cap, side panels, and the bun
  ctx.beginPath(); ctx.arc(x, feetY - 232 + bob, 26, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
  rr(ctx, x - 27, feetY - 238 + bob, 10, 34, 5); ctx.fill();
  rr(ctx, x + 17, feetY - 238 + bob, 10, 34, 5); ctx.fill();
  ellipse(ctx, x, feetY - 264 + bob, 14, 12, "#cfd2d8"); // bun
  ctx.strokeStyle = "rgba(90,96,110,0.6)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, feetY - 264 + bob, 9, Math.PI * 0.2, Math.PI * 1.1); ctx.stroke();
  // Face: eyes that blink, a mouth set by mood.
  const blink = (timeMs % 4200) > 4050;
  ctx.fillStyle = "#2b2118";
  if (blink) {
    ctx.fillRect(x - 14, feetY - 224 + bob, 8, 2);
    ctx.fillRect(x + 6, feetY - 224 + bob, 8, 2);
  } else {
    ellipse(ctx, x - 10, feetY - 224 + bob, 3, 4, "#2b2118");
    ellipse(ctx, x + 10, feetY - 224 + bob, 3, 4, "#2b2118");
  }
  ctx.strokeStyle = "#8a4a3a"; ctx.lineWidth = 3;
  ctx.beginPath();
  if (mood === "joyful") ctx.arc(x, feetY - 210 + bob, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === "hopeful") ctx.arc(x, feetY - 208 + bob, 7, 0.2 * Math.PI, 0.8 * Math.PI);
  else { ctx.moveTo(x - 7, feetY - 205 + bob); ctx.lineTo(x + 7, feetY - 205 + bob); }
  ctx.stroke();
}

function drawPlayer(ctx, world, timeMs) {
  const p = world.player;
  const walking = p.walking;
  const bob = walking ? Math.abs(Math.sin(p.walkPhase)) * 6 : Math.sin(timeMs / 1300) * 1.6;
  const feetY = p.feetY;
  ellipse(ctx, p.x, feetY + 6, 44, 9, "rgba(0,0,0,0.4)");
  // Legs with a walk swing.
  const swing = walking ? Math.sin(p.walkPhase) * 20 : 8;
  ctx.strokeStyle = "#2c3444"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - 6, feetY - 74 - bob); ctx.lineTo(p.x - 6 + swing, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 8, feetY - 74 - bob); ctx.lineTo(p.x + 8 - swing, feetY - 4); ctx.stroke();
  // Boots.
  ctx.fillStyle = "#241a12";
  ellipse(ctx, p.x - 4 + swing, feetY - 2, 13, 6, "#241a12");
  ellipse(ctx, p.x + 10 - swing, feetY - 2, 13, 6, "#241a12");
  // Long harbour coat.
  const coat = ctx.createLinearGradient(p.x - 36, 0, p.x + 36, 0);
  coat.addColorStop(0, "#1d4258"); coat.addColorStop(0.5, P.playerCoat); coat.addColorStop(1, "#173344");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(p.x - 26, feetY - 168 - bob);
  ctx.quadraticCurveTo(p.x - 38, feetY - 90, p.x - 32, feetY - 52 - bob);
  ctx.lineTo(p.x + 32, feetY - 52 - bob);
  ctx.quadraticCurveTo(p.x + 38, feetY - 90, p.x + 26, feetY - 168 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.brass; // coat buttons
  for (let i = 0; i < 3; i++) ellipse(ctx, p.x + p.facing * 4, feetY - 140 + i * 26 - bob, 3.4, 3.4, P.brassLight);
  // Arms swing opposite the legs; the boat hook rides in hand once taken.
  const armSwing = walking ? Math.sin(p.walkPhase) * 14 : 4;
  ctx.strokeStyle = P.playerCoat; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(p.x - 24, feetY - 156 - bob);
  ctx.lineTo(p.x - 34 - armSwing, feetY - 92 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 24, feetY - 156 - bob);
  ctx.lineTo(p.x + 34 + armSwing, feetY - 92 - bob); ctx.stroke();
  ctx.lineCap = "butt";
  ellipse(ctx, p.x - 34 - armSwing, feetY - 90 - bob, 7, 7, "#d9a37e");
  ellipse(ctx, p.x + 34 + armSwing, feetY - 90 - bob, 7, 7, "#d9a37e");
  if (world.inventory.carried.includes("hook") && !world.flags.clapperFound) {
    ctx.strokeStyle = "#a67c4a"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x + 34 + armSwing, feetY - 90 - bob);
    ctx.lineTo(p.x + 34 + armSwing + p.facing * 26, feetY - 196 - bob);
    ctx.stroke();
    ctx.strokeStyle = P.brass; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x + 34 + armSwing + p.facing * 32, feetY - 204 - bob, 11, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  // Scarf, head, flat cap.
  ctx.fillStyle = P.playerScarf;
  rr(ctx, p.x - 20, feetY - 182 - bob, 40, 16, 7); ctx.fill();
  const flutter = Math.sin(timeMs / 420) * 5;
  ctx.beginPath();
  ctx.moveTo(p.x - p.facing * 14, feetY - 170 - bob);
  ctx.lineTo(p.x - p.facing * (40 + flutter), feetY - 138 - bob);
  ctx.lineTo(p.x - p.facing * 16, feetY - 146 - bob);
  ctx.closePath(); ctx.fill();
  ellipse(ctx, p.x, feetY - 202 - bob, 22, 25, "#e3ac84");
  ctx.fillStyle = "#3a4658";
  ctx.beginPath(); ctx.arc(p.x, feetY - 214 - bob, 23, Math.PI, 0); ctx.fill();
  ctx.fillRect(p.x + (p.facing > 0 ? 2 : -30), feetY - 218 - bob, 28, 6); // cap peak
  ellipse(ctx, p.x + p.facing * 9, feetY - 202 - bob, 3, 4, "#2b2118"); // eye
}

// ------------------------------------------------------------------- bell

function drawBell(ctx, world, timeMs) {
  const cx = 640, topY = 40;
  const swing = world.bellSwing > 0
    ? Math.sin(timeMs / 260) * 0.16 * Math.min(1, world.bellSwing)
    : Math.sin(timeMs / 2400) * 0.012;
  ctx.save();
  ctx.translate(cx, topY);
  ctx.rotate(swing);
  // Beam and yoke.
  ctx.fillStyle = "#2e1f12"; ctx.fillRect(-86, -8, 172, 18);
  ctx.fillStyle = "#3c454e"; ctx.fillRect(-8, 8, 16, 26);
  // The bell body: brass with a salt-green rim, lit from the window.
  const brass = ctx.createLinearGradient(-64, 0, 64, 0);
  brass.addColorStop(0, "#8a6420");
  brass.addColorStop(0.32, P.brass);
  brass.addColorStop(0.52, P.brassLight);
  brass.addColorStop(0.75, "#b9832f");
  brass.addColorStop(1, "#75541a");
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.moveTo(-30, 34);
  ctx.quadraticCurveTo(-58, 70, -62, 128);
  ctx.quadraticCurveTo(-76, 152, -72, 164);
  ctx.lineTo(72, 164);
  ctx.quadraticCurveTo(76, 152, 62, 128);
  ctx.quadraticCurveTo(58, 70, 30, 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,60,10,0.55)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, 118); ctx.quadraticCurveTo(0, 132, 58, 118); ctx.stroke();
  ctx.fillStyle = "rgba(90,140,120,0.5)"; // verdigris at the rim
  ctx.fillRect(-72, 156, 144, 8);
  ellipse(ctx, 0, 166, 72, 10, "#5d4512"); // dark mouth
  if (world.flags.clapperFitted) {
    ellipse(ctx, Math.sin(timeMs / 260) * (world.bellSwing > 0 ? 18 : 2), 176, 13, 15, "#6d5016");
  }
  ctx.restore();
  // The rope, hanging to hand height beside the rug.
  ctx.strokeStyle = "#c9b98d"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx + Math.sin(swing) * 150, topY + 168);
  ctx.quadraticCurveTo(cx + 96, 330, cx + 88, 452);
  ctx.stroke();
  ctx.lineCap = "butt";
  ellipse(ctx, cx + 88, 460, 9, 14, "#a68f5e"); // rope knot
}

// ------------------------------------------------------- plates and tags

function drawNamePlates(ctx, world) {
  ctx.font = "600 16px Georgia, serif";
  ctx.textAlign = "center";
  for (const h of HOTSPOTS) {
    if (!h.plate) continue;
    if (h.id === "hook" && world.flags.hookTaken) continue;
    const label = h.name;
    const w = ctx.measureText(label).width + 26;
    const hovered = world.hoverId === h.id;
    ctx.fillStyle = hovered ? "rgba(58,42,14,0.95)" : "rgba(24,20,14,0.78)";
    rr(ctx, h.plate.x - w / 2, h.plate.y - 15, w, 30, 15); ctx.fill();
    ctx.strokeStyle = hovered ? P.brassLight : "rgba(217,164,65,0.75)";
    ctx.lineWidth = hovered ? 2.5 : 1.5;
    rr(ctx, h.plate.x - w / 2, h.plate.y - 15, w, 30, 15); ctx.stroke();
    ctx.fillStyle = hovered ? "#ffe9b0" : P.parchment;
    ctx.fillText(label, h.plate.x, h.plate.y + 6);
  }
  ctx.textAlign = "left";
}

function drawHoverTag(ctx, world, mouse) {
  const h = HOTSPOTS.find((spot) => spot.id === world.hoverId);
  if (!h) return;
  ctx.strokeStyle = "rgba(244,207,125,0.85)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  rr(ctx, h.rect.x, h.rect.y, h.rect.w, h.rect.h, 12);
  ctx.stroke();
  ctx.setLineDash([]);
  const label = hotspotLabel(world, h.id);
  ctx.font = "600 18px Georgia, serif";
  const w = ctx.measureText(label).width + 30;
  // The tag anchors to the hotspot itself, above it when there is room,
  // so it always reads as that hotspot's name (mouse is only a fallback).
  const centreX = h.rect.x + h.rect.w / 2;
  const tx = Math.max(10, Math.min(STAGE.width - w - 10, centreX - w / 2));
  const ty = h.rect.y >= 58 ? h.rect.y - 50 : h.rect.y + h.rect.h + 12;
  void mouse;
  ctx.fillStyle = "rgba(20,24,36,0.94)";
  rr(ctx, tx, ty, w, 36, 9); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2;
  rr(ctx, tx, ty, w, 36, 9); ctx.stroke();
  ctx.fillStyle = "#ffe9b0";
  ctx.textAlign = "center";
  ctx.fillText(label, tx + w / 2, ty + 24);
  ctx.textAlign = "left";
}

function drawObjective(ctx, world) {
  ctx.font = "italic 17px Georgia, serif";
  const text = "✦ " + world.objective;
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = "rgba(20,24,36,0.82)";
  rr(ctx, 18, 16, w, 38, 10); ctx.fill();
  ctx.strokeStyle = "rgba(217,164,65,0.6)"; ctx.lineWidth = 1.5;
  rr(ctx, 18, 16, w, 38, 10); ctx.stroke();
  ctx.fillStyle = P.parchment;
  ctx.fillText(text, 35, 41);
}

function drawEndingBanner(ctx, world) {
  const alpha = Math.min(1, (world.ferryApproach - 0.55) * 2.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(16,20,32,0.90)";
  rr(ctx, 360, 436, 560, 98, 16); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 3;
  rr(ctx, 360, 436, 560, 98, 16); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "700 38px Georgia, serif";
  ctx.fillText("The Last Ferry Comes In", 640, 486);
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillStyle = P.parchment;
  ctx.fillText("Bell rung, fog beaten, ticket honoured. Click Mara to say goodbye.", 640, 518);
  ctx.restore();
  ctx.textAlign = "left";
}

// ------------------------------------------------------------- bottom UI

function drawDialogueBar(ctx, dialogue) {
  const y = STAGE.dialogueTop;
  ctx.fillStyle = "#171c2b";
  ctx.fillRect(0, y, STAGE.width, STAGE.dialogueBottom - y);
  ctx.fillStyle = P.brass;
  ctx.fillRect(0, y, STAGE.width, 3);
  const line = visibleLine(dialogue);
  // Speaker plate.
  ctx.font = "700 19px Georgia, serif";
  const nameW = ctx.measureText(line.speaker).width + 34;
  ctx.fillStyle = "#2a2138";
  rr(ctx, 26, y + 16, nameW, 36, 9); ctx.fill();
  ctx.strokeStyle = "rgba(217,164,65,0.7)"; ctx.lineWidth = 1.5;
  rr(ctx, 26, y + 16, nameW, 36, 9); ctx.stroke();
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText(line.speaker, 43, y + 41);
  // The line itself, big enough to read in a shrunk screenshot.
  ctx.font = "24px Georgia, serif";
  ctx.fillStyle = P.parchment;
  const lines = wrapText(ctx, line.text, STAGE.width - 90 - nameW);
  lines.forEach((text, i) => ctx.fillText(text, 46 + nameW, y + 40 + i * 30));
  if (!line.complete || dialogue.queue.length > 0) {
    ctx.fillStyle = P.brassLight;
    ctx.font = "16px Georgia, serif";
    ctx.fillText("▼ click", STAGE.width - 92, STAGE.dialogueBottom - 12);
  }
}

function drawStrip(ctx, world) {
  const y = STAGE.stripTop;
  ctx.fillStyle = "#10141f";
  ctx.fillRect(0, y, STAGE.width, STAGE.height - y);
  ctx.fillStyle = "rgba(217,164,65,0.55)";
  ctx.fillRect(0, y, STAGE.width, 2);
  // Verb buttons.
  VERBS.forEach((verb, i) => {
    const r = verbButtonRect(i);
    const active = world.verb === verb.id && !world.inventory.selected;
    ctx.fillStyle = active ? "#6b5322" : "#232a3d";
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = active ? P.brassLight : "rgba(201,185,141,0.45)";
    ctx.lineWidth = active ? 2.5 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    ctx.fillStyle = active ? "#ffe9b0" : P.parchmentDim;
    ctx.font = "700 20px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(verb.label, r.x + r.w / 2, r.y + 27);
    ctx.font = "13px Georgia, serif";
    ctx.fillStyle = active ? "#f4cf7d" : "#8d8168";
    ctx.fillText("key " + verb.key.toUpperCase(), r.x + r.w / 2, r.y + 47);
  });
  ctx.textAlign = "left";
  // Centre: what the cursor will do, or the armed item.
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillStyle = P.parchmentDim;
  const selected = world.inventory.selected;
  const centre = selected
    ? `Using ${ITEMS[selected].name} — click a hotspot`
    : "Inventory";
  ctx.textAlign = "center";
  ctx.fillText(centre, 640, y + 52);
  ctx.textAlign = "left";
  // Inventory slots with painted icons and names.
  const carried = world.inventory.carried;
  carried.forEach((id, i) => {
    const r = inventorySlotRect(i, carried.length);
    const armed = selected === id;
    ctx.fillStyle = armed ? "#4a3a16" : "#1d2436";
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = armed ? P.brassLight : "rgba(217,164,65,0.65)";
    ctx.lineWidth = armed ? 3 : 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    drawItemIcon(ctx, id, r.x + r.w / 2, r.y + 26);
    ctx.fillStyle = armed ? "#ffe9b0" : P.parchment;
    ctx.font = "600 11.5px Georgia, serif";
    ctx.textAlign = "center";
    const short = ITEMS[id].name.replace("Ferry ", "").replace("Brass ", "").replace("Boat ", "");
    ctx.fillText(short, r.x + r.w / 2, r.y + r.h - 6);
    ctx.textAlign = "left";
  });
}

export function drawItemIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === "ticket") {
    ctx.rotate(-0.12);
    ctx.fillStyle = "#e8d9ae"; rr(ctx, -22, -13, 44, 26, 4); ctx.fill();
    ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 2; rr(ctx, -22, -13, 44, 26, 4); ctx.stroke();
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(10, -13); ctx.lineTo(10, 13); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#6b5322"; ctx.font = "700 10px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("FERRY", -6, 1);
    ctx.font = "8px Georgia, serif"; ctx.fillText("TONIGHT", -6, 10);
  } else if (id === "matchbox") {
    ctx.fillStyle = "#a03a30"; rr(ctx, -20, -11, 40, 22, 3); ctx.fill();
    ctx.fillStyle = "#e8d9ae"; rr(ctx, -20, -11, 40, 9, 3); ctx.fill();
    ctx.strokeStyle = "#5d2019"; ctx.lineWidth = 2; rr(ctx, -20, -11, 40, 22, 3); ctx.stroke();
    ellipse(ctx, 0, 6, 7, 5, "#ffb84d");
    ctx.strokeStyle = "#d9b878"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(12, -16); ctx.lineTo(20, -26); ctx.stroke();
    ellipse(ctx, 21, -27, 4, 5, "#ffcf7d");
    ctx.lineCap = "butt";
  } else if (id === "hook") {
    ctx.strokeStyle = "#a67c4a"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14, 18); ctx.lineTo(10, -14); ctx.stroke();
    ctx.strokeStyle = P.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(16, -16, 9, Math.PI * 0.8, Math.PI * 2.1); ctx.stroke();
    ctx.lineCap = "butt";
  } else if (id === "clapper") {
    ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -14, 7, 0, Math.PI * 2); ctx.stroke();
    const brass = ctx.createRadialGradient(-5, 2, 3, 0, 8, 18);
    brass.addColorStop(0, P.brassLight); brass.addColorStop(1, "#8a6420");
    ctx.fillStyle = brass;
    ellipse(ctx, 0, 8, 14, 16, brass);
    ellipse(ctx, -5, 2, 4, 6, "rgba(255,240,200,0.7)");
  }
  ctx.restore();
  ctx.textAlign = "left";
}

function drawVignette(ctx) {
  const v = ctx.createRadialGradient(640, 330, 420, 640, 360, 880);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(5,6,12,0.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, STAGE.width, STAGE.sceneBottom);
}
