// Relics (run-long passives) and potions (one-shot combat drinks).
export const RELICS = {
  emberheart: { name: 'Ember Heart', icon: '♥', text: 'Heal 6 HP after every combat.' },
  warbanner:  { name: 'War Banner', icon: '⚑', text: 'Start each combat with 1 Strength.' },
  ironboots:  { name: 'Iron Boots', icon: '🥾', text: 'Start each combat with 8 Block.' },
  lantern:    { name: 'Seer\'s Lantern', icon: '🏮', text: 'Draw 1 extra card on turn 1.' },
  goldtooth:  { name: 'Gold Tooth', icon: '🦷', text: 'Gain 25% more gold.' },
  thornmail:  { name: 'Thornmail', icon: '🌵', text: 'Attackers take 3 damage back.' },
  phoenixdown:{ name: 'Phoenix Down', icon: '🪶', text: 'Once per run, revive at 30% HP instead of dying.' },
  whetstoneR: { name: 'Master Whetstone', icon: '🪨', text: 'Your first Attack each combat deals +8 damage.' },
  bloodvial:  { name: 'Blood Vial', icon: '🧪', text: 'Start each combat healing 2 HP.' },
  hourglass:  { name: 'Cracked Hourglass', icon: '⏳', text: 'Every 3rd turn, gain 1 extra Energy.' },
};

export const POTIONS = {
  fire:    { name: 'Fire Potion', icon: '🔥', text: 'Deal 20 damage to an enemy.', target: 'enemy' },
  block:   { name: 'Stone Potion', icon: '🪨', text: 'Gain 12 Block.', target: 'self' },
  energy:  { name: 'Spark Potion', icon: '⚡', text: 'Gain 2 Energy.', target: 'self' },
  draw:    { name: 'Swift Potion', icon: '💨', text: 'Draw 3 cards.', target: 'self' },
  strength:{ name: 'Giant Potion', icon: '💪', text: 'Gain 2 Strength.', target: 'self' },
  poison:  { name: 'Venom Potion', icon: '☠', text: 'Apply 8 Poison to an enemy.', target: 'enemy' },
};

export function unownedRelics(owned) {
  return Object.keys(RELICS).filter((id) => !owned.includes(id));
}
