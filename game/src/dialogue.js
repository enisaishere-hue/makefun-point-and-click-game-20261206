// dialogue.js — the spoken-line queue: typewriter reveal, speaker names,
// and a memory of the last line so the bar is never blank in a screenshot.

import { TIMING } from "./config.js";

export function createDialogue() {
  return {
    queue: [], // [{speaker, text}]
    current: null, // line being shown
    shownChars: 0,
    charTimer: 0,
    holdTimer: 0,
    lastLine: {
      speaker: "Mara",
      text: "Fog's coming in, love. If that bell doesn't ring, the last ferry sails straight past us.",
    },
  };
}

export function say(dialogue, speaker, text) {
  dialogue.queue.push({ speaker, text });
}

export function sayLines(dialogue, lines) {
  for (const [speaker, text] of lines) say(dialogue, speaker, text);
}

export function isSpeaking(dialogue) {
  return dialogue.current !== null || dialogue.queue.length > 0;
}

// Clicking during a line first completes it, then skips to the next.
export function advanceDialogue(dialogue) {
  if (!dialogue.current) return false;
  if (dialogue.shownChars < dialogue.current.text.length) {
    dialogue.shownChars = dialogue.current.text.length;
    dialogue.holdTimer = 0;
    return true;
  }
  dialogue.lastLine = dialogue.current;
  dialogue.current = null;
  return true;
}

export function updateDialogue(dialogue, dtMs) {
  if (!dialogue.current) {
    if (dialogue.queue.length === 0) return;
    dialogue.current = dialogue.queue.shift();
    dialogue.shownChars = 0;
    dialogue.charTimer = 0;
    dialogue.holdTimer = 0;
  }
  const line = dialogue.current;
  if (dialogue.shownChars < line.text.length) {
    dialogue.charTimer += dtMs;
    while (dialogue.charTimer >= TIMING.typewriterMs &&
           dialogue.shownChars < line.text.length) {
      dialogue.charTimer -= TIMING.typewriterMs;
      dialogue.shownChars += 1;
    }
    return;
  }
  dialogue.holdTimer += dtMs;
  if (dialogue.holdTimer >= TIMING.lineHoldMs && dialogue.queue.length > 0) {
    dialogue.lastLine = line;
    dialogue.current = null;
  }
}

export function visibleLine(dialogue) {
  if (dialogue.current) {
    return {
      speaker: dialogue.current.speaker,
      text: dialogue.current.text.slice(0, dialogue.shownChars),
      complete: dialogue.shownChars >= dialogue.current.text.length,
    };
  }
  return { speaker: dialogue.lastLine.speaker, text: dialogue.lastLine.text, complete: true };
}
