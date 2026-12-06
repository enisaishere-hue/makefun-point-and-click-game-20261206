// shots.js — deterministic staging for the maker's screenshots.
// ?shot=cover | lantern | clapper | ending puts the room into a real,
// reachable game state (the same flags and inventory play produces) so
// screenshots show the game itself at four honest moments. Normal play
// never passes a shot parameter and starts at the beginning.

import { giveItem } from "./inventory.js";
import { sayLines } from "./dialogue.js";

export function applyShotStaging(world, dialogue, search) {
  const shot = new URLSearchParams(search).get("shot");
  if (!shot) return null;
  const f = world.flags;
  if (shot === "cover") {
    // Opening moment, mid-conversation: Mara's warning in the dialogue
    // bar, two objects in the strip, the voiceless bell overhead.
    f.metMara = true;
    world.player.x = 498;
    world.player.facing = 1;
    world.hoverId = "bell";
    sayLines(dialogue, [[
      "Mara",
      "Fog's coming in, love. If that bell doesn't ring, the last ferry sails straight past us.",
    ]]);
  } else if (shot === "lantern") {
    f.metMara = true;
    f.lanternLit = true;
    world.mara.mood = "hopeful";
    world.player.x = 470;
    world.player.facing = 1;
    world.hoverId = "ledger";
    world.objective = "Read the tide ledger on Mara's desk.";
    sayLines(dialogue, [[
      "Mara",
      "Oh, that's better. Forty years I've kept this room and I still can't read my own ledger by dusk-light.",
    ]]);
  } else if (shot === "clapper") {
    f.metMara = true;
    f.lanternLit = true;
    f.ledgerRead = true;
    f.hookTaken = true;
    f.clapperFound = true;
    giveItem(world.inventory, "hook");
    giveItem(world.inventory, "clapper");
    world.inventory.selected = "clapper";
    world.mara.mood = "hopeful";
    world.player.x = 360;
    world.player.facing = 1;
    world.hoverId = "bell";
    world.objective = "Fit the brass clapper back into the bell.";
    sayLines(dialogue, [[
      "You",
      "Hook under… steady… got it. One brass clapper, dripping and green at the edges.",
    ]]);
  } else if (shot === "ending") {
    f.metMara = true;
    f.lanternLit = true;
    f.ledgerRead = true;
    f.hookTaken = true;
    f.clapperFound = true;
    f.clapperFitted = true;
    f.bellRung = true;
    giveItem(world.inventory, "hook");
    world.mara.mood = "joyful";
    world.player.x = 548;
    world.player.facing = 1;
    world.bellSwing = 0.55;
    world.ferryApproach = 0.92;
    world.objective = "The last ferry is coming in. You did it.";
    sayLines(dialogue, [[
      "Mara",
      "THERE she is! Oh, listen to her. Last ferry of the season — and she'll dock because of you.",
    ]]);
  } else {
    return null;
  }
  // Screenshots want the whole line visible, not a typewriter mid-word.
  dialogue.current = dialogue.queue.shift() || null;
  if (dialogue.current) dialogue.shownChars = dialogue.current.text.length;
  return shot;
}
