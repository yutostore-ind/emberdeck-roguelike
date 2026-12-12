// The bestiary: original ash-tower creatures, their moves and intents.
// A move is data the combat engine executes; the intent icon and number
// shown to the player always come from the move the enemy will really make.
export const ENEMIES = {
  sootling: {
    name: 'Sootling', art: 'blob', hp: [24, 30], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 5, weight: 3, label: 'Bite' },
      { kind: 'attack', dmg: 3, hits: 2, weight: 2, label: 'Double Nibble' },
      { kind: 'buff', strength: 2, weight: 1, label: 'Puff Up' },
    ],
  },
  cinderbat: {
    name: 'Cinder Bat', art: 'bat', hp: [18, 24], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 4, weight: 3, label: 'Swoop' },
      { kind: 'debuff', weak: 2, weight: 2, label: 'Screech' },
      { kind: 'attack', dmg: 7, weight: 1, label: 'Dive Bomb' },
    ],
  },
  ashknight: {
    name: 'Ashen Knight', art: 'knight', hp: [34, 42], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Rusty Slash' },
      { kind: 'defend', block: 10, weight: 2, label: 'Raise Shield' },
      { kind: 'attack', dmg: 10, weight: 1, label: 'Overhead Chop' },
    ],
  },
  spitter: {
    name: 'Gloam Spitter', art: 'spider', hp: [28, 34], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 3, poison: 3, weight: 3, label: 'Venom Spit' },
      { kind: 'attack', dmg: 6, weight: 2, label: 'Lunge' },
      { kind: 'debuff', vuln: 2, weight: 1, label: 'Acid Mist' },
    ],
  },
  cultist: {
    name: 'Ember Cultist', art: 'cultist', hp: [30, 38], tier: 'normal',
    moves: [
      { kind: 'buff', strength: 3, weight: 2, label: 'Chant' },
      { kind: 'attack', dmg: 6, weight: 3, label: 'Hex Bolt' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 1, label: 'Twin Hex' },
    ],
  },
  golem: {
    name: 'Kiln Golem', art: 'golem', hp: [54, 64], tier: 'elite',
    moves: [
      { kind: 'attack', dmg: 11, weight: 3, label: 'Kiln Slam' },
      { kind: 'defend', block: 16, weight: 2, label: 'Harden Shell' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Ember Shower' },
      { kind: 'buff', strength: 3, weight: 1, label: 'Stoke the Kiln' },
    ],
  },
  wraith: {
    name: 'Bell Wraith', art: 'wraith', hp: [46, 54], tier: 'elite',
    moves: [
      { kind: 'attack', dmg: 9, weak: 1, weight: 3, label: 'Tolling Strike' },
      { kind: 'debuff', weak: 2, vuln: 2, weight: 2, label: 'Funeral Peal' },
      { kind: 'attack', dmg: 5, hits: 3, weight: 2, label: 'Chime Blades' },
    ],
  },
  thornmother: {
    name: 'Thornmother', art: 'thorn', hp: [50, 58], tier: 'elite',
    moves: [
      { kind: 'attack', dmg: 6, poison: 4, weight: 3, label: 'Thorn Lash' },
      { kind: 'defend', block: 12, strength: 2, weight: 2, label: 'Briar Cocoon' },
      { kind: 'attack', dmg: 13, weight: 1, label: 'Impale' },
    ],
  },
  ashwyrm: {
    name: 'Vesskar, the Ash Wyrm', art: 'wyrm', hp: [138, 138], tier: 'boss',
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Ash Breath' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Tail Sweep' },
      { kind: 'buff', strength: 3, block: 14, weight: 2, label: 'Coil and Kindle' },
      { kind: 'debuff', weak: 2, vuln: 2, weight: 1, label: 'Smoke Veil' },
      { kind: 'attack', dmg: 19, weight: 1, label: 'Devouring Flame' },
    ],
  },
};

// Encounter tables by node kind and act depth (floor 1..15).
export function encounterFor(kind, floor, rng) {
  if (kind === 'boss') return ['ashwyrm'];
  if (kind === 'elite') return [rng.pick(['golem', 'wraith', 'thornmother'])];
  const early = [['sootling'], ['cinderbat', 'cinderbat'], ['sootling', 'cinderbat'], ['cultist']];
  const mid = [['ashknight'], ['spitter', 'sootling'], ['cultist', 'cinderbat'], ['ashknight', 'cinderbat'], ['spitter', 'spitter']];
  const late = [['ashknight', 'cultist'], ['spitter', 'ashknight'], ['cultist', 'cultist'], ['ashknight', 'spitter', 'cinderbat']];
  const table = floor <= 4 ? early : floor <= 9 ? mid : late;
  return rng.pick(table);
}

export function intentOf(enemy) {
  const m = enemy.intent;
  if (!m) return { icon: '?', text: '…' };
  const dmg = m.dmg ? Math.max(0, Math.floor((m.dmg + (enemy.strength || 0)) * (enemy.weak > 0 ? 0.75 : 1))) : 0;
  if (m.kind === 'attack') return { icon: '⚔', text: `${dmg}${m.hits > 1 ? `×${m.hits}` : ''}`, label: m.label, danger: dmg * (m.hits || 1) };
  if (m.kind === 'defend') return { icon: '🛡', text: `${m.block}`, label: m.label, danger: 0 };
  if (m.kind === 'buff') return { icon: '⬆', text: `+${m.strength || 0} STR`, label: m.label, danger: 0 };
  return { icon: '☠', text: 'debuff', label: m.label, danger: 0 };
}
