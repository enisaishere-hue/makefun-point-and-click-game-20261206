// inventory.js — the objects the player carries, drawn in the bottom strip.
// Two objects from the first frame (ferry ticket, matchbox); the boat hook
// and the brass clapper are earned by solving the room, in story order.

export const ITEMS = {
  ticket: {
    id: "ticket",
    name: "Ferry Ticket",
    blurb: "One crossing, tonight only. The ink is already feathering in the damp.",
  },
  matchbox: {
    id: "matchbox",
    name: "Matchbox",
    blurb: "Three dry matches left. Mara keeps hers by the stove, wherever that is.",
  },
  hook: {
    id: "hook",
    name: "Boat Hook",
    blurb: "Long, brass-tipped, made for fishing things out of dark water.",
  },
  clapper: {
    id: "clapper",
    name: "Brass Clapper",
    blurb: "Heavy as a plum, green at the edges. It wants its bell back.",
  },
};

export function createInventory() {
  return {
    carried: ["ticket", "matchbox"],
    selected: null, // item id armed for "use X on hotspot", or null
  };
}

export function hasItem(inv, id) {
  return inv.carried.includes(id);
}

export function giveItem(inv, id) {
  if (!hasItem(inv, id)) inv.carried.push(id);
}

export function takeItem(inv, id) {
  inv.carried = inv.carried.filter((held) => held !== id);
  if (inv.selected === id) inv.selected = null;
}

export function selectItem(inv, id) {
  inv.selected = inv.selected === id ? null : id;
  return inv.selected;
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
