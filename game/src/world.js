// world.js — the room, its hotspots, and the story that links them.
// Puzzle chain, told by the room itself:
//   1. light the oil lantern with a match (you cannot read in the gloom),
//   2. read Mara's tide ledger by its light (the clapper fell in the
//      rain barrel at the last storm, and only a boat hook reaches it),
//   3. fish the brass clapper out with the boat hook, fit it to the bell,
//      and ring the last ferry in through the fog.
// Mara remembers every step — and every shortcut you tried first.

import { say, sayLines } from "./dialogue.js";
import { createInventory, hasItem, giveItem, takeItem, ITEMS } from "./inventory.js";
import { sfx } from "./audio.js";

export function createWorld() {
  return {
    flags: {
      lanternLit: false,
      ledgerRead: false,
      hookTaken: false,
      clapperFound: false,
      clapperFitted: false,
      bellRung: false,
      metMara: false,
      triedBellEarly: 0,
      triedBarrelBarehanded: false,
      catPetted: false,
      photoSeen: false,
      gateTried: false,
    },
    inventory: createInventory(),
    player: { x: 520, feetY: 512, targetX: null, facing: 1, walking: false, walkPhase: 0 },
    mara: { x: 905, feetY: 514, mood: "worried" }, // worried | hopeful | joyful
    hoverId: null,
    verb: "use",
    pendingAction: null, // {hotspotId, verb, itemId} once the player arrives
    bellSwing: 0, // seconds of swing left after a toll
    ferryApproach: 0, // 0 = lost in fog, 1 = docked at the pier
    objective: "Ring the last ferry bell before the fog closes the harbour.",
  };
}

// Hotspots in priority order: the first rect containing the cursor wins.
export const HOTSPOTS = [
  { id: "bell",    name: "Brass Ferry Bell", rect: { x: 560, y: 48,  w: 160, h: 190 }, standX: 640,  plate: { x: 640, y: 252 } },
  { id: "mara",    name: "Mara, the Keeper", rect: { x: 848, y: 228, w: 118, h: 286 }, standX: 792,  plate: { x: 907, y: 212 } },
  { id: "ledger",  name: "Tide Ledger",      rect: { x: 1032, y: 348, w: 162, h: 78 }, standX: 1092, plate: { x: 1113, y: 332 } },
  { id: "photo",   name: "Framed Photograph", rect: { x: 1036, y: 138, w: 118, h: 96 }, standX: 1092, plate: null },
  { id: "lantern", name: "Oil Lantern",      rect: { x: 330, y: 248, w: 104, h: 126 }, standX: 392,  plate: { x: 382, y: 232 } },
  { id: "barrel",  name: "Rain Barrel",      rect: { x: 82,  y: 316, w: 162, h: 200 }, standX: 292,  plate: { x: 163, y: 300 } },
  { id: "hook",    name: "Boat Hook",        rect: { x: 248, y: 104, w: 66,  h: 262 }, standX: 322,  plate: { x: 281, y: 88 } },
  { id: "cat",     name: "Biscuit the Cat",  rect: { x: 676, y: 452, w: 142, h: 64 },  standX: 648,  plate: null },
  { id: "gate",    name: "Pier Gate",        rect: { x: 1152, y: 84, w: 118, h: 268 }, standX: 1118, plate: null },
  { id: "window",  name: "Harbour Window",   rect: { x: 424, y: 56,  w: 432, h: 308 }, standX: 640,  plate: null },
];

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) || null;
}

export function hotspotAt(world, px, py) {
  for (const h of HOTSPOTS) {
    if (h.id === "hook" && world.flags.hookTaken) continue;
    const r = h.rect;
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return h;
  }
  return null;
}

export function hotspotLabel(world, id) {
  const f = world.flags;
  switch (id) {
    case "bell": return f.clapperFitted ? "Brass Ferry Bell — ready to ring"
      : f.clapperFound ? "Brass Ferry Bell — fit the clapper"
      : "Brass Ferry Bell — its clapper is missing";
    case "lantern": return f.lanternLit ? "Oil Lantern — burning bright" : "Oil Lantern — unlit";
    case "ledger": return f.ledgerRead ? "Tide Ledger — clapper lost in the rain barrel"
      : f.lanternLit ? "Tide Ledger — readable now" : "Tide Ledger — too dark to read";
    case "barrel": return f.clapperFound ? "Rain Barrel — just rainwater now"
      : "Rain Barrel — something glints below";
    case "mara": return "Mara, the Keeper — talk to her";
    default: return hotspotById(id).name;
  }
}

function objectiveFor(world) {
  const f = world.flags;
  if (f.bellRung) return "The last ferry is coming in. You did it.";
  if (f.clapperFitted) return "Ring the bell — pull the rope!";
  if (f.clapperFound) return "Fit the brass clapper back into the bell.";
  if (f.ledgerRead && hasItem(world.inventory, "hook")) return "Fish the clapper out of the rain barrel with the boat hook.";
  if (f.ledgerRead) return "Take the boat hook from the wall rack.";
  if (f.lanternLit) return "Read the tide ledger on Mara's desk.";
  return "Ring the last ferry bell before the fog closes the harbour.";
}

function refreshObjective(world) {
  world.objective = objectiveFor(world);
}

// The one entry point for every click that lands on a hotspot.
export function interact(world, dialogue, hotspotId, verb, itemId) {
  const f = world.flags;
  const inv = world.inventory;
  if (itemId) return useItemOn(world, dialogue, itemId, hotspotId);
  if (verb === "look") return lookAt(world, dialogue, hotspotId);
  if (verb === "talk") {
    if (hotspotId === "mara") return talkToMara(world, dialogue);
    if (hotspotId === "cat") { sfx.cat(); return sayLines(dialogue, [
      ["You", "Biscuit. Any advice?"],
      ["Biscuit", "Mrrp. (He has seen forty winters of ferries. He is not worried.)"],
    ]); }
    return say(dialogue, "You", "It does not answer. Most furniture doesn't.");
  }
  // verb === "use": the smart default action for each hotspot.
  switch (hotspotId) {
    case "mara": return talkToMara(world, dialogue);
    case "lantern": return lightLantern(world, dialogue);
    case "ledger": return readLedger(world, dialogue);
    case "hook": return takeHook(world, dialogue);
    case "barrel": return searchBarrel(world, dialogue);
    case "bell": return ringBell(world, dialogue);
    case "gate": return tryGate(world, dialogue);
    case "cat":
      f.catPetted = true; sfx.cat();
      return sayLines(dialogue, [
        ["You", "Good cat. Guard the room."],
        ["Mara", "He guards the warm spot, is what he guards. Pet him again and he'll follow you home."],
      ]);
    case "photo": return lookAt(world, dialogue, "photo");
    case "window": return lookAt(world, dialogue, "window");
    default: return undefined;
  }
}

function lightLantern(world, dialogue) {
  const f = world.flags;
  if (f.lanternLit) {
    return say(dialogue, "You", "Burning steady. The whole room looks kinder by lantern light.");
  }
  if (!hasItem(world.inventory, "matchbox")) {
    return say(dialogue, "You", "No matches, no flame. The lantern stays a glass ornament.");
  }
  f.lanternLit = true;
  world.mara.mood = "hopeful";
  sfx.match();
  refreshObjective(world);
  return sayLines(dialogue, [
    ["You", "One match, cupped against the draught… there."],
    ["Mara", "Oh, that's better. Forty years I've kept this room and I still can't read my own ledger by dusk-light. Go on, then — it's on the desk."],
  ]);
}

function readLedger(world, dialogue) {
  const f = world.flags;
  if (!f.lanternLit) {
    return sayLines(dialogue, [
      ["You", "Columns of tides and tonnage, all swimming in the gloom. I need light."],
      ["Mara", "Lantern's on the crate, love. You have matches — I can hear them rattle in your pocket."],
    ]);
  }
  sfx.page();
  if (f.ledgerRead) {
    return say(dialogue, "You",
      "“Storm, Tuesday: bell clapper shook loose, fell in the rain barrel. Too deep to reach by hand.” Still true, worse luck.");
  }
  f.ledgerRead = true;
  refreshObjective(world);
  return sayLines(dialogue, [
    ["You", "“Storm, Tuesday: bell clapper shook loose in the night. Heard it splash — rain barrel, by the wall. Too deep and cold to reach by hand.”"],
    ["Mara", "That's my handwriting and my shame. The boat hook on the rack reaches, if your arms remember how."],
    ["You", "Boat hook, barrel, clapper, bell. Right. One thing at a time."],
  ]);
}

function takeHook(world, dialogue) {
  const f = world.flags;
  if (f.hookTaken) return;
  f.hookTaken = true;
  giveItem(world.inventory, "hook");
  sfx.clank();
  refreshObjective(world);
  if (!f.ledgerRead) {
    return sayLines(dialogue, [
      ["You", "A boat hook. Long, brass-tipped, satisfying to hold."],
      ["Mara", "Mind where you swing that. And whatever you're planning, the ledger on my desk explains this room better than I do."],
    ]);
  }
  return say(dialogue, "You", "Boat hook in hand. Now — the rain barrel, and whatever glints at the bottom of it.");
}

function searchBarrel(world, dialogue) {
  const f = world.flags;
  if (f.clapperFound) {
    return say(dialogue, "You", "Rainwater, a drowned leaf, and my own reflection looking pleased with itself.");
  }
  if (!hasItem(world.inventory, "hook")) {
    f.triedBarrelBarehanded = true;
    sfx.splash();
    return sayLines(dialogue, [
      ["You", "Cold! Cold cold cold. Something metal down there, just past my fingertips."],
      ["Mara", "I wrote it in the ledger, love: too deep by hand. That's what the boat hook is for — if you'd read first and splashed second."],
    ]);
  }
  return fishClapper(world, dialogue);
}

function fishClapper(world, dialogue) {
  const f = world.flags;
  f.clapperFound = true;
  giveItem(world.inventory, "clapper");
  sfx.splash();
  setTimeout(() => sfx.clank(), 450);
  refreshObjective(world);
  const lines = [
    ["You", "Hook under… steady… got it. One brass clapper, dripping and green at the edges."],
  ];
  if (f.triedBarrelBarehanded) {
    lines.push(["Mara", "There she is! And your sleeve's still wet from the first attempt, I see. We learn, we drip, we carry on."]);
  } else {
    lines.push(["Mara", "There she is! First try, too. Your grandfather fished that same clapper out in '89, you know."]);
  }
  lines.push(["You", "Now she goes home. Up into the bell with you."]);
  return sayLines(dialogue, lines);
}

function ringBell(world, dialogue) {
  const f = world.flags;
  if (f.bellRung) {
    world.bellSwing = 3;
    sfx.bell();
    return say(dialogue, "Mara", "Once more for luck, then. Listen — she's answering. That horn means she's seen our light.");
  }
  if (!f.clapperFitted) {
    if (hasItem(world.inventory, "clapper")) return fitClapper(world, dialogue);
    f.triedBellEarly += 1;
    sfx.locked();
    if (f.triedBellEarly === 1) {
      return sayLines(dialogue, [
        ["You", "The rope pulls, the bell sways… and says nothing at all. Hollow."],
        ["Mara", "No clapper, no voice, love. She lost it in Tuesday's storm. It's all in my ledger — if someone would light the lantern and read it."],
      ]);
    }
    return say(dialogue, "Mara",
      `That's ${f.triedBellEarly} times you've asked a voiceless bell to sing. Lantern, ledger, hook, barrel — in that order, and she'll sing for you.`);
  }
  // The toll.
  f.bellRung = true;
  world.bellSwing = 6;
  world.mara.mood = "joyful";
  sfx.bell();
  setTimeout(() => { sfx.bell(); sfx.ferryHorn(); }, 1600);
  refreshObjective(world);
  return sayLines(dialogue, [
    ["You", "Clapper seated, rope in both hands… now. NOW."],
    ["Mara", "THERE she is! Oh, listen to her. Forty years and that sound still puts my heart in my throat."],
    ["You", "Lights in the fog — she's turning. She's coming in."],
    ["Mara", "Last ferry of the season, and she'll dock because of you. Keep your ticket dry, love. You've earned the crossing."],
  ]);
}

function fitClapper(world, dialogue) {
  const f = world.flags;
  f.clapperFitted = true;
  takeItem(world.inventory, "clapper");
  sfx.clank();
  refreshObjective(world);
  return sayLines(dialogue, [
    ["You", "Up on the crate, hook the loop over the pin… seated. The bell has her voice back."],
    ["Mara", "Then don't keep her waiting, love. Pull that rope like the fog owes you money."],
  ]);
}

function tryGate(world, dialogue) {
  const f = world.flags;
  sfx.locked();
  if (!f.gateTried) {
    f.gateTried = true;
    return sayLines(dialogue, [
      ["You", "Locked. And the pier beyond it is already white with fog."],
      ["Mara", "Gate stays locked till the ferry docks — harbour rules, older than me. The bell is how we open it, in every way that matters."],
    ]);
  }
  return say(dialogue, "You", "Still locked. The bell first, then the gate, then the ferry. In that order.");
}

export function talkToMara(world, dialogue) {
  const f = world.flags;
  if (!f.metMara) {
    f.metMara = true;
    return sayLines(dialogue, [
      ["Mara", "You're the last passenger, then. I'm Mara — I keep this room, this bell, and Biscuit, in that order of difficulty."],
      ["You", "The ferry's due at dusk. Why isn't the bell ringing?"],
      ["Mara", "Because Tuesday's storm stole her clapper, and the fog is stealing the harbour. Everything you need is in this room, love. Start with light — I keep the lantern on the crate."],
    ]);
  }
  if (f.bellRung) {
    return say(dialogue, "Mara", "Hear that horn? She's docking. Forty seasons I've rung her in, and this is the one I'll tell stories about.");
  }
  if (f.clapperFitted) return say(dialogue, "Mara", "She's whole again. Pull the rope, love — the fog won't wait for a speech.");
  if (f.clapperFound) return say(dialogue, "Mara", "That's her clapper in your hand, green edges and all. Up into the bell with it, then pull.");
  if (f.ledgerRead && hasItem(world.inventory, "hook")) {
    return say(dialogue, "Mara", "Hook in hand, clapper in the barrel. Fish gently — she's brass, not a trout.");
  }
  if (f.ledgerRead) return say(dialogue, "Mara", "The boat hook, love — on the wall rack, where it's hung since before you were born.");
  if (f.lanternLit) return say(dialogue, "Mara", "Lantern's lit, ledger's on the desk. My handwriting's better than my memory, read it.");
  if (f.triedBellEarly > 0) {
    return say(dialogue, "Mara", "You've pulled the rope and heard the silence. Now light the lantern and read why. Crate, matches, ledger.");
  }
  return say(dialogue, "Mara", "Fog's thickening, love. Lantern first — everything in this room is easier to solve when you can see it.");
}

function lookAt(world, dialogue, id) {
  const f = world.flags;
  switch (id) {
    case "bell":
      return say(dialogue, "You", f.clapperFitted
        ? "Brass, salt-green at the rim, rope worn smooth by forty years of hands. Ready."
        : "A great brass bell, and inside it — nothing. A bell without a clapper is just a hat for the wind.");
    case "mara":
      return say(dialogue, "You", "Mara: silver bun, harbour scarf, eyes that have read every tide since before I was born. She misses nothing in this room.");
    case "ledger":
      return say(dialogue, "You", f.lanternLit
        ? "Mara's tide ledger: forty years of arrivals, storms, and small disasters, all in pencil."
        : "A fat ledger on the desk. In this gloom it could be a cookbook for all I can tell.");
    case "lantern":
      return say(dialogue, "You", f.lanternLit
        ? "The lantern throws a warm pool over the desk, the barrel, and Biscuit's favourite corner."
        : "An oil lantern, trimmed and full. It only wants a match — and I happen to carry some.");
    case "barrel":
      return say(dialogue, "You", f.clapperFound
        ? "Just rainwater now, mirroring the window."
        : "A rain barrel under the gutter pipe. Something at the bottom catches what little light there is.");
    case "hook":
      return say(dialogue, "You", "A boat hook on its rack: ash pole, brass tip, made for reaching what hands cannot.");
    case "cat":
      return say(dialogue, "You", "Biscuit, asleep on the rug with one ear on duty. Harbour cats hear ferries before anyone.");
    case "gate":
      return say(dialogue, "You", "The pier gate, chained and padlocked. Beyond it: fog, water, and somewhere out there, my ferry.");
    case "photo":
      f.photoSeen = true;
      return sayLines(dialogue, [
        ["You", "A photograph: a younger Mara, laughing, one hand on this same bell rope."],
        ["Mara", "Nineteen eighty-nine. Your grandfather took that. He fished the clapper out of that barrel once, too — runs in the family, apparently."],
      ]);
    case "window":
      return say(dialogue, "You", f.bellRung
        ? "Ferry lights, growing through the fog, turning toward our bell like a moth to a porch lamp."
        : "Dusk over the harbour: orange water, white fog shouldering in, and no ferry lights anywhere. Yet.");
    default:
      return say(dialogue, "You", "Nothing special.");
  }
}

function useItemOn(world, dialogue, itemId, hotspotId) {
  const f = world.flags;
  const item = ITEMS[itemId];
  if (itemId === "matchbox" && hotspotId === "lantern") return lightLantern(world, dialogue);
  if (itemId === "hook" && hotspotId === "barrel") {
    if (f.clapperFound) return say(dialogue, "You", "The hook stirs the rainwater. Nothing left down there but reflections.");
    return fishClapper(world, dialogue);
  }
  if (itemId === "clapper" && hotspotId === "bell") return fitClapper(world, dialogue);
  if (itemId === "ticket" && hotspotId === "mara") {
    return sayLines(dialogue, [
      ["You", "One ticket, tonight's crossing. Still good?"],
      ["Mara", "Good as gold — if there's a ferry to honour it. Ring her in, love, and I'll punch it myself."],
    ]);
  }
  if (itemId === "ticket" && hotspotId === "gate") {
    return say(dialogue, "You", "Waving a ticket at a padlock. The padlock remains unmoved. The bell is the way through.");
  }
  if (hotspotId === "mara") {
    return say(dialogue, "Mara", `Put the ${item.name.toLowerCase()} away, love. You'll know the moment it's wanted — this room tells you, if you listen.`);
  }
  return say(dialogue, "You", `The ${item.name.toLowerCase()} doesn't belong there. This room has an order to it; I can feel it.`);
}

export function examineItem(dialogue, itemId) {
  const item = ITEMS[itemId];
  if (item) say(dialogue, "You", `${item.name}. ${item.blurb}`);
}
