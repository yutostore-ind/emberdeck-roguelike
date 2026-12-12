// The card library: every card Emberdeck can deal, as data.
// Effects are plain numbers the combat engine interprets; `up` is merged
// over the base card when it is upgraded at a rest site or by an event.
// target: 'enemy' | 'all' | 'self' | 'none'. rarity drives reward odds.
export const CARDS = {
  strike:    { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'sword',  fx: { dmg: 6 }, up: { dmg: 9 } },
  guard:     { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: 'shield', fx: { block: 6 }, up: { block: 9 } },
  cleave:    { name: 'Wide Cleave', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: 'axe', fx: { dmg: 5 }, up: { dmg: 8 } },
  jab:       { name: 'Twin Jab', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'dagger', fx: { dmg: 4, hits: 2 }, up: { dmg: 6 } },
  pommel:    { name: 'Pommel Tap', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'hammer', fx: { dmg: 7, draw: 1 }, up: { dmg: 10, draw: 1 } },
  shrug:     { name: 'Shrug It Off', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'shield', fx: { block: 8, draw: 1 }, up: { block: 11, draw: 1 } },
  venom:     { name: 'Venom Dart', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'dart', fx: { dmg: 3, poison: 4 }, up: { dmg: 4, poison: 7 } },
  trip:      { name: 'Tripwire', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'wire', fx: { weak: 2, vuln: 1 }, up: { weak: 3, vuln: 2 } },
  surge:     { name: 'Second Wind', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'wind', fx: { energy: 1, exhaustSelf: true }, up: { energy: 2 } },
  flex:      { name: 'Forge Muscle', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'flame', fx: { strength: 2, exhaustSelf: true }, up: { strength: 4 } },
  ironwall:  { name: 'Iron Wall', cost: 2, type: 'skill', rarity: 'common', target: 'self', icon: 'wall', fx: { block: 14 }, up: { block: 19 } },
  bloodlet:  { name: 'Blood Price', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'drop', fx: { selfDmg: 3, draw: 2, energy: 1 }, up: { selfDmg: 2, draw: 3, energy: 1 } },
  heavy:     { name: 'Falling Anvil', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'anvil', fx: { dmg: 18 }, up: { dmg: 25 } },
  whirl:     { name: 'Cinder Whirl', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: 'whirl', fx: { dmg: 9, hits: 1 }, up: { dmg: 13 } },
  poisoncloud:{ name: 'Soot Cloud', cost: 2, type: 'skill', rarity: 'uncommon', target: 'all', icon: 'cloud', fx: { poison: 6 }, up: { poison: 9 } },
  bulwark:   { name: 'Bulwark Stance', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'tower', fx: { dexterity: 2 }, up: { dexterity: 3 } },
  whetstone: { name: 'Whetstone', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'stone', fx: { strength: 2 }, up: { strength: 3 } },
  adrenaline:{ name: 'Adrenaline Rush', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'bolt', fx: { draw: 2, energy: 1, exhaustSelf: true }, up: { draw: 3, energy: 1 } },
  uppercut:  { name: 'Uppercut', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'fist', fx: { dmg: 12, weak: 2, vuln: 2 }, up: { dmg: 16, weak: 2, vuln: 2 } },
  leech:     { name: 'Leech Blade', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'leech', fx: { dmg: 10, heal: 4 }, up: { dmg: 14, heal: 6 } },
  anticipate:{ name: 'Anticipate', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'eye', fx: { block: 6, draw: 2 }, up: { block: 9, draw: 2 } },
  catalyst:  { name: 'Catalyst', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'flask', fx: { poisonDouble: true, exhaustSelf: true }, up: { poisonTriple: true, exhaustSelf: true } },
  offering:  { name: 'Burning Offering', cost: 0, type: 'skill', rarity: 'rare', target: 'self', icon: 'offer', fx: { selfDmg: 6, energy: 2, draw: 3, exhaustSelf: true }, up: { selfDmg: 6, energy: 2, draw: 5 } },
  execution: { name: 'Executioner', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'scythe', fx: { dmg: 24, vuln: 3 }, up: { dmg: 32, vuln: 3 } },
  phoenix:   { name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'phoenix', fx: { regen: 3, strength: 1 }, up: { regen: 5, strength: 1 } },
  barrage:   { name: 'Ember Barrage', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'barrage', fx: { dmg: 5, hits: 3, randomHits: true }, up: { dmg: 7, hits: 3 } },
  aegis:     { name: 'Aegis of Dawn', cost: 2, type: 'skill', rarity: 'rare', target: 'self', icon: 'aegis', fx: { block: 16, dexterity: 1 }, up: { block: 22, dexterity: 1 } },
  demonform: { name: 'Kindle the Beast', cost: 3, type: 'power', rarity: 'rare', target: 'self', icon: 'beast', fx: { strengthPerTurn: 3 }, up: { strengthPerTurn: 4 } },
  finisher:  { name: 'Finishing Flourish', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'flourish', fx: { dmgPerAttack: 6 }, up: { dmgPerAttack: 9 } },
  mindstorm: { name: 'Mindstorm', cost: 1, type: 'skill', rarity: 'rare', target: 'self', icon: 'storm', fx: { draw: 3, energy: 1 }, up: { draw: 4, energy: 1 } },
  curse:     { name: 'Ashen Regret', cost: -1, type: 'curse', rarity: 'curse', target: 'none', icon: 'curse', fx: { unplayable: true }, up: {} },
  wound:     { name: 'Wound', cost: -1, type: 'status', rarity: 'status', target: 'none', icon: 'wound', fx: { unplayable: true }, up: {} },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'cleave', 'venom',
];

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!base) throw new Error(`unknown card ${instance.id}`);
  const fx = instance.upgraded ? { ...base.fx, ...base.up } : { ...base.fx };
  return { ...base, fx, upgraded: !!instance.upgraded, uid: instance.uid, id: instance.id };
}

export function cardText(def) {
  const f = def.fx;
  const parts = [];
  if (f.unplayable) return 'Unplayable. It only weighs your hand down.';
  if (f.selfDmg) parts.push(`Lose ${f.selfDmg} HP.`);
  if (f.dmgPerAttack) parts.push(`Deal ${f.dmgPerAttack} damage for each Attack played this turn.`);
  else if (f.dmg) parts.push(`Deal ${f.dmg}${f.hits > 1 ? ` damage ${f.hits} times` : ' damage'}${def.target === 'all' && !f.randomHits ? ' to ALL enemies' : ''}${f.randomHits ? ' to random enemies' : ''}.`);
  if (f.block) parts.push(`Gain ${f.block} Block.`);
  if (f.poison) parts.push(`Apply ${f.poison} Poison${def.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (f.poisonDouble) parts.push('Double the target\'s Poison.');
  if (f.poisonTriple) parts.push('Triple the target\'s Poison.');
  if (f.weak) parts.push(`Apply ${f.weak} Weak.`);
  if (f.vuln) parts.push(`Apply ${f.vuln} Vulnerable.`);
  if (f.strength) parts.push(`Gain ${f.strength} Strength.`);
  if (f.strengthPerTurn) parts.push(`At the start of your turn, gain ${f.strengthPerTurn} Strength.`);
  if (f.dexterity) parts.push(`Gain ${f.dexterity} Dexterity.`);
  if (f.regen) parts.push(`Heal ${f.regen} HP at the start of your turn.`);
  if (f.draw) parts.push(`Draw ${f.draw} card${f.draw > 1 ? 's' : ''}.`);
  if (f.energy) parts.push(`Gain ${f.energy} Energy.`);
  if (f.heal) parts.push(`Heal ${f.heal} HP.`);
  if (f.exhaustSelf) parts.push('Exhaust.');
  return parts.join(' ');
}

export function rewardPool() {
  return Object.entries(CARDS)
    .filter(([, c]) => ['common', 'uncommon', 'rare'].includes(c.rarity))
    .map(([id, c]) => ({ id, weight: c.rarity === 'common' ? 60 : c.rarity === 'uncommon' ? 32 : 8 }));
}
