// The ash-tower map: 14 floors of branching rooms ending in the boss.
// Every node links forward to 1-2 nodes on the next floor; a path from
// the entrance to the boss always exists because links are built from
// each node to its nearest neighbours on the floor above.
export const NODE_KINDS = {
  fight:    { icon: '⚔', label: 'Fight', hint: 'Battle for gold and a card' },
  elite:    { icon: '💀', label: 'Elite', hint: 'A hard fight, a relic reward' },
  rest:     { icon: '🔥', label: 'Rest Site', hint: 'Heal, or upgrade a card' },
  shop:     { icon: '🪙', label: 'Shop', hint: 'Spend gold on cards and relics' },
  event:    { icon: '❓', label: 'Event', hint: 'Something strange waits' },
  treasure: { icon: '🧰', label: 'Treasure', hint: 'A free relic or gold' },
  boss:     { icon: '🐉', label: 'The Ash Wyrm', hint: 'End the climb, or be ended' },
};

export function generateMap(rng, floors = 14) {
  const rows = [];
  for (let floor = 0; floor < floors; floor++) {
    const isBoss = floor === floors - 1;
    const count = isBoss ? 1 : floor === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let kind = 'fight';
      if (isBoss) kind = 'boss';
      else if (floor === floors - 2) kind = 'rest';
      else if (floor > 0) {
        kind = rng.weighted([
          { kind: 'fight', weight: 46 },
          { kind: 'elite', weight: floor >= 4 ? 13 : 0 },
          { kind: 'rest', weight: 12 },
          { kind: 'shop', weight: 10 },
          { kind: 'event', weight: 13 },
          { kind: 'treasure', weight: 6 },
        ]).kind;
      }
      row.push({
        id: `f${floor}n${i}`, floor, index: i, kind,
        x: count === 1 ? 0.5 : 0.12 + (0.76 * i) / (count - 1) + rng.next() * 0.04 - 0.02,
        links: [], visited: false,
      });
    }
    rows.push(row);
  }
  for (let floor = 0; floor < floors - 1; floor++) {
    const here = rows[floor];
    const above = rows[floor + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.links.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.links.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const target of above) {
      if (!here.some((n) => n.links.includes(target.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.links.push(target.id);
      }
    }
  }
  return rows;
}

export function nodeById(rows, id) {
  for (const row of rows) for (const node of row) if (node.id === id) return node;
  return null;
}

export function reachableFrom(rows, currentId) {
  if (!currentId) return rows[0].map((n) => n.id);
  const current = nodeById(rows, currentId);
  return current ? [...current.links] : [];
}
