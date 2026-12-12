// The combat engine: pure turn logic, no DOM. The browser renders this
// state and node tests simulate whole fights against it headlessly.
// Rules: 3 Energy, draw 5, Block fades at your turn start, Poison ticks
// at the owner's turn start, Weak cuts attack damage 25%, Vulnerable
// adds 50% to damage taken. Enemy intents are chosen before your turn.
import { cardDef } from './card-library.js';
import { ENEMIES } from './enemy-bestiary.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}

export function startCombat({ deck, enemyIds, floor, rng, relics = [], playerHp, playerMaxHp }) {
  const scale = 1 + Math.max(0, floor - 1) * 0.02;
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.tier === 'boss' ? 1 : scale));
    return {
      uid: `e${i}`, id, name: def.name, art: def.art, tier: def.tier,
      hp, maxHp: hp, block: 0, strength: 0, poison: 0, weak: 0, vuln: 0,
      intent: null, lastMove: null,
    };
  });
  const combat = {
    floor, turn: 0, over: false, won: false, attacksThisTurn: 0,
    firstAttackBonus: relics.includes('whetstoneR') ? 8 : 0,
    player: {
      hp: playerHp, maxHp: playerMaxHp, block: 0, energy: 0, maxEnergy: 3,
      strength: relics.includes('warbanner') ? 1 : 0, dexterity: 0,
      poison: 0, weak: 0, vuln: 0, regen: 0, strengthPerTurn: 0,
    },
    enemies,
    drawPile: rng.shuffle(deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    log: [], events: [], relics: [...relics], rng,
  };
  if (relics.includes('ironboots')) combat.player.block += 8;
  if (relics.includes('bloodvial')) combat.player.hp = Math.min(playerMaxHp, combat.player.hp + 2);
  for (const e of enemies) chooseIntent(combat, e);
  beginPlayerTurn(combat, relics.includes('lantern') ? 6 : 5);
  return combat;
}

export function chooseIntent(combat, enemy) {
  const moves = ENEMIES[enemy.id].moves;
  // Avoid the same heavy move twice in a row so intents stay readable.
  let move = combat.rng.weighted(moves);
  if (move === enemy.lastMove && moves.length > 1 && combat.rng.chance(0.7)) {
    move = combat.rng.weighted(moves.filter((m) => m !== move));
  }
  enemy.intent = move;
  enemy.lastMove = move;
}

function drawCards(combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(combat, draw = 5) {
  const p = combat.player;
  combat.turn += 1;
  combat.attacksThisTurn = 0;
  if (p.poison > 0) { hurtPlayer(combat, p.poison, true); p.poison -= 1; }
  if (p.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen);
  if (p.strengthPerTurn > 0) p.strength += p.strengthPerTurn;
  p.block = combat.turn === 1 ? p.block : 0;
  p.energy = p.maxEnergy + (combat.relics.includes('hourglass') && combat.turn % 3 === 0 ? 1 : 0);
  if (p.weak > 0) p.weak -= 1;
  if (p.vuln > 0) p.vuln -= 1;
  drawCards(combat, draw);
  combat.events.push({ type: 'turn', turn: combat.turn });
}

export function damageEnemy(combat, enemy, raw) {
  let amount = raw;
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp -= amount;
  combat.events.push({ type: 'hit', target: enemy.uid, amount, blocked });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    combat.events.push({ type: 'die', target: enemy.uid });
    combat.log.push(`${enemy.name} crumbles to ash.`);
  }
  checkEnd(combat);
  return amount;
}

export function hurtPlayer(combat, raw, ignoreBlock = false) {
  const p = combat.player;
  let amount = raw;
  if (!ignoreBlock && p.vuln > 0) amount = Math.floor(amount * 1.5);
  let blocked = 0;
  if (!ignoreBlock) {
    blocked = Math.min(p.block, amount);
    p.block -= blocked;
    amount -= blocked;
  }
  p.hp -= amount;
  combat.events.push({ type: 'hurt', amount, blocked });
  if (p.hp <= 0) { p.hp = 0; combat.over = true; combat.won = false; }
  return amount;
}

function checkEnd(combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    combat.won = true;
  }
}

export function canPlay(combat, instance) {
  const def = cardDef(instance);
  return !combat.over && !def.fx.unplayable && def.cost <= combat.player.energy;
}

export function playCard(combat, uid, targetUid = null) {
  const index = combat.hand.findIndex((c) => c.uid === uid);
  if (index === -1 || combat.over) return { ok: false, reason: 'not-in-hand' };
  const instance = combat.hand[index];
  const def = cardDef(instance);
  const p = combat.player;
  if (def.fx.unplayable) return { ok: false, reason: 'unplayable' };
  if (def.cost > p.energy) return { ok: false, reason: 'energy' };
  const alive = combat.enemies.filter((e) => e.hp > 0);
  let target = alive.find((e) => e.uid === targetUid) || alive[0];
  if (def.target === 'enemy' && !target) return { ok: false, reason: 'no-target' };

  p.energy -= def.cost;
  combat.hand.splice(index, 1);
  const f = def.fx;
  if (f.selfDmg) hurtPlayer(combat, f.selfDmg, true);
  if (def.type === 'attack') combat.attacksThisTurn += 1;

  const targets = def.target === 'all' && !f.randomHits ? alive : def.target === 'enemy' ? [target] : [];
  if (f.dmg || f.dmgPerAttack) {
    let base = f.dmgPerAttack ? f.dmgPerAttack * Math.max(0, combat.attacksThisTurn - 1) : f.dmg;
    base += p.strength;
    if (combat.firstAttackBonus && def.type === 'attack') { base += combat.firstAttackBonus; combat.firstAttackBonus = 0; }
    if (p.weak > 0) base = Math.floor(base * 0.75);
    const hits = f.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (f.randomHits) {
        const pool = combat.enemies.filter((e) => e.hp > 0);
        if (pool.length) damageEnemy(combat, combat.rng.pick(pool), Math.max(0, base));
      } else {
        for (const e of targets) if (e.hp > 0) damageEnemy(combat, e, Math.max(0, base));
      }
    }
  }
  for (const e of targets) {
    if (e.hp <= 0) continue;
    if (f.poison) e.poison += f.poison;
    if (f.poisonDouble) e.poison *= 2;
    if (f.poisonTriple) e.poison *= 3;
    if (f.weak) e.weak += f.weak;
    if (f.vuln) e.vuln += f.vuln;
  }
  if (f.block) p.block += f.block + p.dexterity;
  if (f.strength) p.strength += f.strength;
  if (f.strengthPerTurn) p.strengthPerTurn += f.strengthPerTurn;
  if (f.dexterity) p.dexterity += f.dexterity;
  if (f.regen) p.regen += f.regen;
  if (f.energy) p.energy += f.energy;
  if (f.heal) p.hp = Math.min(p.maxHp, p.hp + f.heal);
  if (f.draw) drawCards(combat, f.draw);

  if (def.type === 'power' || f.exhaustSelf) combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  combat.log.push(`Played ${def.name}${def.upgraded ? '+' : ''}.`);
  combat.events.push({ type: 'play', card: def.id, name: def.name });
  checkEnd(combat);
  return { ok: true, def };
}

export function usePotion(combat, potionId, targetUid = null) {
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const target = alive.find((e) => e.uid === targetUid) || alive[0];
  const p = combat.player;
  if (potionId === 'fire' && target) damageEnemy(combat, target, 20);
  else if (potionId === 'poison' && target) target.poison += 8;
  else if (potionId === 'block') p.block += 12;
  else if (potionId === 'energy') p.energy += 2;
  else if (potionId === 'draw') drawCards(combat, 3);
  else if (potionId === 'strength') p.strength += 2;
  else return { ok: false };
  combat.events.push({ type: 'potion', potion: potionId });
  checkEnd(combat);
  return { ok: true };
}

export function endTurn(combat) {
  if (combat.over) return combat;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || combat.over) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      combat.events.push({ type: 'poison', target: enemy.uid, amount: enemy.poison });
      enemy.poison -= 1;
      if (enemy.hp <= 0) { enemy.hp = 0; combat.events.push({ type: 'die', target: enemy.uid }); continue; }
    }
    enemy.block = 0;
    const m = enemy.intent;
    if (m) {
      if (m.kind === 'attack') {
        let dmg = m.dmg + enemy.strength;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        for (let h = 0; h < (m.hits || 1); h++) {
          hurtPlayer(combat, Math.max(0, dmg));
          if (combat.relics.includes('thornmail') && enemy.hp > 0) damageEnemy(combat, enemy, 3);
          if (combat.over) break;
        }
        if (m.poison) combat.player.poison += m.poison;
        if (m.weak) combat.player.weak += m.weak;
      } else if (m.kind === 'defend') {
        enemy.block += m.block || 0;
        if (m.strength) enemy.strength += m.strength;
      } else if (m.kind === 'buff') {
        if (m.strength) enemy.strength += m.strength;
        if (m.block) enemy.block += m.block;
      } else if (m.kind === 'debuff') {
        if (m.weak) combat.player.weak += m.weak;
        if (m.vuln) combat.player.vuln += m.vuln;
      }
      combat.log.push(`${enemy.name}: ${m.label}.`);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.hp > 0) chooseIntent(combat, enemy);
  }
  checkEnd(combat);
  if (!combat.over) beginPlayerTurn(combat);
  return combat;
}
