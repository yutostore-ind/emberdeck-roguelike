// Emberdeck — Climb of the Ash Tower.
// A roguelike deckbuilder: draft cards, read enemy intents, choose your
// road up a 14-floor branching map, and face Vesskar, the Ash Wyrm.
// This file owns the run state machine; combat rules live in
// combat-engine.js, data in card-library / enemy-bestiary / relic-vault,
// the map in map-generator.js and every pixel in render-views.js.
import { makeRng, seedFromText } from './seeded-random.js';
import { CARDS, STARTER_DECK, cardDef, rewardPool } from './card-library.js';
import { encounterFor } from './enemy-bestiary.js';
import { RELICS, POTIONS, unownedRelics } from './relic-vault.js';
import { generateMap, nodeById, reachableFrom } from './map-generator.js';
import { makeCard, startCombat, playCard, endTurn, usePotion, canPlay } from './combat-engine.js';
import { cardHtml, fighterHtml, topbarHtml, mapHtml, creatureArt } from './render-views.js';
import { sfx, setMuted, isMuted } from './audio-synth.js';

const stage = document.getElementById('stage');
const topbar = document.getElementById('topbar');
const toastEl = document.getElementById('toast');
const modalRoot = document.getElementById('modal-root');

let run = null;        // the current climb
let combat = null;     // active fight, if any
let screen = 'title';  // title | map | combat | reward | shop | rest | event | treasure | end
let selectedUid = null;
let armedPotion = null;
let pendingReward = null;
let shopStock = null;
let currentEvent = null;
let toastTimer = null;

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function newRun(seed) {
  const rng = makeRng(seed);
  run = {
    seed, rng,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    hp: 80, maxHp: 80, gold: 99,
    relics: [], potions: ['fire'],
    map: generateMap(rng), currentId: null, floor: 0,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 },
    phoenixUsed: false, muted: isMuted(),
  };
  combat = null;
  screen = 'map';
  return run;
}

function renderTopbar() {
  topbar.innerHTML = topbarHtml(run);
  const deckBtn = document.getElementById('deck-btn');
  if (deckBtn) deckBtn.onclick = () => { sfx.click(); showDeck(); };
  const mapBtn = document.getElementById('map-btn');
  if (mapBtn) mapBtn.onclick = () => { sfx.click(); if (screen !== 'combat') showMap(); else toast('Finish the fight first — the tower waits.'); };
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.onclick = () => { setMuted(!isMuted()); run.muted = isMuted(); renderTopbar(); };
  topbar.querySelectorAll('[data-potion]').forEach((btn) => {
    btn.onclick = () => armPotion(Number(btn.dataset.potion), btn);
  });
}

function showTitle() {
  screen = 'title';
  run = null;
  renderTopbar();
  stage.innerHTML = `<div class="screen">
    ${creatureArt('wyrm', 170)}
    <h1>EMBERDECK</h1>
    <p class="lede">Climb the Ash Tower with a deck of ember cards. Read every enemy's
    intent, draft the card that breaks the next fight, choose your road room by room —
    and at the top, Vesskar the Ash Wyrm is waiting.</p>
    <div class="howto">
      <div><b>⚔ Fight</b>3 Energy a turn, draw 5. Enemy intents show exactly what hits you next.</div>
      <div><b>🃏 Draft</b>Win fights, pick 1 of 3 cards, find relics and potions, upgrade at rest sites.</div>
      <div><b>🗺 Climb</b>14 floors of branching rooms — elites, shops, events — ending at the boss.</div>
    </div>
    <button class="bigbtn" id="start-btn">🔥 Begin the Climb</button>
    <p class="lede" style="font-size:15px">Mouse: click a card, then a target. Keys: 1–9 play, E end turn, D deck, M map.</p>
  </div>`;
  document.getElementById('start-btn').onclick = () => {
    sfx.win();
    newRun(seedFromText(String(Date.now())));
    toast('Floor 1 — choose your first room.');
    showMap();
  };
}

function showMap() {
  screen = 'map';
  combat = null;
  renderTopbar();
  const available = reachableFrom(run.map, run.currentId);
  stage.innerHTML = mapHtml(run.map, run.currentId, available);
  stage.querySelectorAll('.map-node.available').forEach((btn) => {
    btn.onclick = () => enterNode(btn.dataset.node);
  });
}

function enterNode(nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return;
  node.visited = true;
  run.currentId = nodeId;
  run.floor = node.floor;
  sfx.click();
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') startFight(node);
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'shop') showShop();
  else if (node.kind === 'event') showEvent();
  else if (node.kind === 'treasure') showTreasure();
}

function startFight(node) {
  const enemyIds = encounterFor(node.kind, node.floor + 1, run.rng);
  combat = startCombat({
    deck: run.deck, enemyIds, floor: node.floor + 1, rng: run.rng,
    relics: run.relics, playerHp: run.hp, playerMaxHp: run.maxHp,
  });
  combat.nodeKind = node.kind;
  selectedUid = null;
  armedPotion = null;
  screen = 'combat';
  renderCombat();
}

// Total attack damage the shown intents will deal if you end turn now,
// so the End Turn button itself teaches the block-or-bleed decision.
function incomingDamage() {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || !enemy.intent || enemy.intent.kind !== 'attack') continue;
    let dmg = enemy.intent.dmg + enemy.strength;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    total += Math.max(0, dmg) * (enemy.intent.hits || 1);
  }
  return total;
}

function heroFighter() {
  return { uid: 'hero', name: 'You, the Ember Knight', art: 'hero', ...combat.player };
}

function renderCombat(floats = []) {
  renderTopbar();
  const p = combat.player;
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const targeting = selectedUid !== null || armedPotion !== null;
  const hand = combat.hand.map((instance, i) => {
    const playable = canPlay(combat, instance);
    return cardHtml(instance, {
      keyHint: i + 1,
      classes: `${playable ? 'playable' : 'unplayable'} ${instance.uid === selectedUid ? 'selected' : ''}`,
    });
  }).join('');
  stage.innerHTML = `<div class="combat">
    <div class="turn-banner">⚔ ${combat.nodeKind === 'boss' ? 'Vesskar, the Ash Wyrm' : combat.nodeKind === 'elite' ? 'Elite fight' : 'Fight'} · Turn ${combat.turn} · Floor ${combat.floor}/14</div>
    <div class="combat-log">${combat.log.slice(-6).map((line) => `<div>${line}</div>`).join('')}</div>
    <div class="arena">
      ${fighterHtml(heroFighter(), { isPlayer: true, size: 205 })}
      <div class="enemies">${combat.enemies.map((e) => fighterHtml(e, { intent: e.hp > 0, targetable: targeting && e.hp > 0, size: e.tier === 'boss' ? 260 : 195 })).join('')}</div>
    </div>
    <div class="handbar">
      <div class="pile"><div class="stack">🂠</div>Draw<br><b>${combat.drawPile.length}</b></div>
      <div class="energy-orb"><div>${p.energy}/${p.maxEnergy}<small>ENERGY</small></div></div>
      <div class="hand">${hand || '<p style="color:var(--muted)">Hand empty — end your turn.</p>'}</div>
      <div class="pile"><div class="stack">♻</div>Discard<br><b>${combat.discardPile.length}</b><br>Exhaust ${combat.exhaustPile.length}</div>
      <button class="endturn" id="end-turn" ${combat.over ? 'disabled' : ''}>End Turn ⏭<br><small>(E) · incoming ${incomingDamage()}${p.block ? ` vs 🛡${p.block}` : ''}</small></button>
    </div>
  </div>`;
  stage.querySelectorAll('.hand .card.playable').forEach((el) => {
    el.onclick = () => clickCard(Number(el.dataset.uid));
  });
  stage.querySelectorAll('.fighter.targetable').forEach((el) => {
    el.onclick = () => clickTarget(el.dataset.uid);
  });
  const endBtn = document.getElementById('end-turn');
  if (endBtn) endBtn.onclick = doEndTurn;
  spawnFloats(floats);
  if (alive.length === 0 || combat.over) setTimeout(finishCombat, 650);
}

function spawnFloats(floats) {
  for (const f of floats) {
    const el = stage.querySelector(`.fighter[data-uid="${f.target}"]`);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const span = document.createElement('div');
    span.className = `float-num ${f.cls || ''}`;
    span.textContent = f.text;
    span.style.left = `${rect.left - stageRect.left + rect.width / 2 - 20 + (Math.random() * 30 - 15)}px`;
    span.style.top = `${rect.top - stageRect.top + 30}px`;
    stage.appendChild(span);
    el.classList.add('shake');
    setTimeout(() => span.remove(), 1050);
  }
}

function eventsToFloats(events) {
  const floats = [];
  for (const ev of events) {
    if (ev.type === 'hit' && ev.amount > 0) { floats.push({ target: ev.target, text: `-${ev.amount}` }); run.stats.damageDealt += ev.amount; }
    if (ev.type === 'hit' && ev.blocked > 0) floats.push({ target: ev.target, text: `🛡${ev.blocked}`, cls: 'blocked' });
    if (ev.type === 'hurt' && ev.amount > 0) floats.push({ target: 'hero', text: `-${ev.amount}`, cls: 'hurt' });
    if (ev.type === 'hurt' && ev.blocked > 0) floats.push({ target: 'hero', text: `🛡${ev.blocked}`, cls: 'blocked' });
    if (ev.type === 'poison') floats.push({ target: ev.target, text: `☠-${ev.amount}`, cls: 'poison' });
  }
  return floats;
}

function clickCard(uid) {
  const instance = combat.hand.find((c) => c.uid === uid);
  if (!instance || !canPlay(combat, instance)) return;
  const def = cardDef(instance);
  const alive = combat.enemies.filter((e) => e.hp > 0);
  if (def.target === 'enemy' && alive.length > 1) {
    selectedUid = selectedUid === uid ? null : uid;
    armedPotion = null;
    sfx.click();
    renderCombat();
    if (selectedUid) toast(`Choose a target for ${def.name}.`);
    return;
  }
  doPlay(uid, alive[0]?.uid);
}

function clickTarget(enemyUid) {
  if (armedPotion !== null) {
    const potionId = run.potions[armedPotion];
    combat.events = [];
    const result = usePotion(combat, potionId, enemyUid);
    if (result.ok) {
      run.potions.splice(armedPotion, 1);
      sfx.poison();
      toast(`Used ${POTIONS[potionId].name}.`);
    }
    armedPotion = null;
    renderCombat(eventsToFloats(combat.events));
    return;
  }
  if (selectedUid !== null) doPlay(selectedUid, enemyUid);
}

function doPlay(uid, targetUid) {
  combat.events = [];
  const result = playCard(combat, uid, targetUid);
  selectedUid = null;
  if (!result.ok) { toast('Cannot play that card.'); renderCombat(); return; }
  run.stats.cardsPlayed += 1;
  sfx.playCard();
  if (combat.events.some((e) => e.type === 'hit')) sfx.hit();
  if (combat.events.some((e) => e.type === 'die')) sfx.die();
  renderCombat(eventsToFloats(combat.events));
}

function doEndTurn() {
  if (!combat || combat.over) return;
  selectedUid = null;
  armedPotion = null;
  combat.events = [];
  sfx.endTurn();
  endTurn(combat);
  run.stats.turns += 1;
  if (combat.events.some((e) => e.type === 'hurt' && e.amount > 0)) sfx.hurt();
  if (combat.events.some((e) => e.type === 'poison')) sfx.poison();
  renderCombat(eventsToFloats(combat.events));
}

function armPotion(index, btn) {
  if (screen !== 'combat' || !combat) { toast('Potions are for combat.'); return; }
  const potionId = run.potions[index];
  if (POTIONS[potionId].target === 'enemy' && combat.enemies.filter((e) => e.hp > 0).length > 1) {
    armedPotion = armedPotion === index ? null : index;
    selectedUid = null;
    renderCombat();
    if (armedPotion !== null) toast(`Choose a target for ${POTIONS[potionId].name}.`);
    return;
  }
  combat.events = [];
  const result = usePotion(combat, potionId, combat.enemies.find((e) => e.hp > 0)?.uid);
  if (result.ok) {
    run.potions.splice(index, 1);
    sfx.heal();
    toast(`Used ${POTIONS[potionId].name}.`);
  }
  renderCombat(eventsToFloats(combat.events));
}

function finishCombat() {
  if (!combat || screen !== 'combat') return;
  run.hp = combat.player.hp;
  const kind = combat.nodeKind;
  if (!combat.won) {
    if (run.relics.includes('phoenixdown') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      toast('🪶 Phoenix Down! You rise from the ash at 30% HP.');
      sfx.heal();
      showMap();
      return;
    }
    showEnd(false);
    return;
  }
  run.stats.fights += 1;
  if (kind === 'elite') run.stats.elites += 1;
  if (run.relics.includes('emberheart')) run.hp = Math.min(run.maxHp, run.hp + 6);
  if (kind === 'boss') { showEnd(true); return; }
  const goldBase = kind === 'elite' ? run.rng.int(35, 55) : run.rng.int(14, 30);
  const gold = Math.round(goldBase * (run.relics.includes('goldtooth') ? 1.25 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  const pool = rewardPool();
  const choices = [];
  while (choices.length < 3) {
    const pick = run.rng.weighted(pool);
    if (!choices.includes(pick.id)) choices.push(pick.id);
  }
  pendingReward = {
    gold, choices,
    relic: kind === 'elite' ? run.rng.pick(unownedRelics(run.relics)) : null,
    potion: run.rng.chance(0.35) && run.potions.length < 3 ? run.rng.pick(Object.keys(POTIONS)) : null,
  };
  sfx.gold();
  showReward();
}

function showReward() {
  screen = 'reward';
  renderTopbar();
  const r = pendingReward;
  stage.innerHTML = `<div class="screen">
    <h2>🏆 Victory!</h2>
    <p class="lede">You take <b style="color:var(--gold)">🪙 ${r.gold} gold</b>${r.relic ? ` and the relic <b>${RELICS[r.relic].icon} ${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text.replace(/\.$/, '')}` : ''}${r.potion ? `, plus a <b>${POTIONS[r.potion].icon} ${POTIONS[r.potion].name}</b>` : ''}.<br>Draft one card into your deck:</p>
    <div class="reward-cards">${r.choices.map((id) => cardHtml(makeCard(id))).join('')}</div>
    <button class="ghostbtn" id="skip-reward">Skip — keep the deck lean</button>
  </div>`;
  stage.querySelectorAll('.reward-cards .card').forEach((el, i) => {
    el.onclick = () => {
      run.deck.push(makeCard(r.choices[i]));
      toast(`Added ${CARDS[r.choices[i]].name} to your deck (${run.deck.length} cards).`);
      claimRewardExtras();
    };
  });
  document.getElementById('skip-reward').onclick = claimRewardExtras;
}

function claimRewardExtras() {
  const r = pendingReward;
  if (r.relic && !run.relics.includes(r.relic)) run.relics.push(r.relic);
  if (r.potion && run.potions.length < 3) run.potions.push(r.potion);
  pendingReward = null;
  sfx.click();
  showMap();
}

function showRest() {
  screen = 'rest';
  renderTopbar();
  const heal = Math.ceil(run.maxHp * 0.3);
  stage.innerHTML = `<div class="screen">
    <h2>🔥 Rest Site</h2>
    <p class="lede">A brazier still burns on floor ${run.floor + 1}. The tower lets you breathe — once.</p>
    <div class="choice-row">
      <button class="choice" id="rest-heal"><b>😴 Rest</b>Heal ${heal} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + heal)}).</button>
      <button class="choice" id="rest-upgrade"><b>⚒ Smith</b>Upgrade a card in your deck — bigger numbers, forever.</button>
    </div>
  </div>`;
  document.getElementById('rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + heal);
    sfx.heal();
    toast(`Rested. HP ${run.hp}/${run.maxHp}.`);
    showMap();
  };
  document.getElementById('rest-upgrade').onclick = () => pickCardFromDeck('Upgrade which card?', (instance) => {
    instance.upgraded = true;
    sfx.gold();
    toast(`${CARDS[instance.id].name} upgraded!`);
    closeModal();
    showMap();
  }, (instance) => !instance.upgraded && CARDS[instance.id].rarity !== 'curse');
}

function showShop() {
  screen = 'shop';
  if (!shopStock) {
    const pool = rewardPool();
    const cards = [];
    while (cards.length < 3) {
      const pick = run.rng.weighted(pool);
      if (!cards.some((c) => c.id === pick.id)) {
        const rarity = CARDS[pick.id].rarity;
        cards.push({ id: pick.id, price: rarity === 'rare' ? 150 : rarity === 'uncommon' ? 85 : 50 });
      }
    }
    shopStock = {
      cards,
      relic: unownedRelics(run.relics).length ? { id: run.rng.pick(unownedRelics(run.relics)), price: 160 } : null,
      potion: { id: run.rng.pick(Object.keys(POTIONS)), price: 45 },
      removePrice: 75,
    };
  }
  renderTopbar();
  const s = shopStock;
  stage.innerHTML = `<div class="screen">
    <h2>🪙 The Ash Peddler</h2>
    <p class="lede">"Cards, relics, potions — everything the tower took from the last climber. You have <b style="color:var(--gold)">${run.gold} gold</b>."</p>
    <div class="shop-grid">
      ${s.cards.map((item, i) => item.sold ? '' : `<div class="shop-item">${cardHtml(makeCard(item.id))}<div class="price">🪙 ${item.price}</div><button class="buy" data-buy-card="${i}" ${run.gold < item.price ? 'disabled' : ''}>Buy</button></div>`).join('')}
      ${s.relic && !s.relic.sold ? `<div class="shop-item"><div class="panel" style="width:190px"><div style="font-size:52px">${RELICS[s.relic.id].icon}</div><b>${RELICS[s.relic.id].name}</b><p style="color:var(--muted);font-size:14px;margin-top:6px">${RELICS[s.relic.id].text}</p></div><div class="price">🪙 ${s.relic.price}</div><button class="buy" id="buy-relic" ${run.gold < s.relic.price ? 'disabled' : ''}>Buy relic</button></div>` : ''}
      ${!s.potion.sold ? `<div class="shop-item"><div class="panel" style="width:190px"><div style="font-size:52px">${POTIONS[s.potion.id].icon}</div><b>${POTIONS[s.potion.id].name}</b><p style="color:var(--muted);font-size:14px;margin-top:6px">${POTIONS[s.potion.id].text}</p></div><div class="price">🪙 ${s.potion.price}</div><button class="buy" id="buy-potion" ${run.gold < s.potion.price || run.potions.length >= 3 ? 'disabled' : ''}>Buy potion</button></div>` : ''}
    </div>
    <div class="choice-row">
      <button class="choice" id="shop-remove" ${run.gold < s.removePrice ? 'disabled style="opacity:.45"' : ''}><b>✂ Card Removal — 🪙 ${s.removePrice}</b>Thin the deck: remove one card forever.</button>
      <button class="bigbtn" id="shop-leave">Leave the shop →</button>
    </div>
  </div>`;
  stage.querySelectorAll('[data-buy-card]').forEach((btn) => {
    btn.onclick = () => {
      const item = s.cards[Number(btn.dataset.buyCard)];
      run.gold -= item.price;
      item.sold = true;
      run.deck.push(makeCard(item.id));
      sfx.gold();
      toast(`Bought ${CARDS[item.id].name}.`);
      showShop();
    };
  });
  const buyRelic = document.getElementById('buy-relic');
  if (buyRelic) buyRelic.onclick = () => { run.gold -= s.relic.price; run.relics.push(s.relic.id); s.relic.sold = true; sfx.gold(); showShop(); };
  const buyPotion = document.getElementById('buy-potion');
  if (buyPotion) buyPotion.onclick = () => { run.gold -= s.potion.price; run.potions.push(s.potion.id); s.potion.sold = true; sfx.gold(); showShop(); };
  document.getElementById('shop-remove').onclick = () => pickCardFromDeck('Remove which card?', (instance) => {
    run.gold -= s.removePrice;
    run.deck = run.deck.filter((c) => c.uid !== instance.uid);
    sfx.click();
    toast(`Removed ${CARDS[instance.id].name}. Deck: ${run.deck.length} cards.`);
    closeModal();
    showShop();
  });
  document.getElementById('shop-leave').onclick = () => { shopStock = null; showMap(); };
}

const EVENTS = [
  {
    title: '🕯 The Whispering Shrine',
    text: 'A shrine of black candles hums your name. An offering bowl waits, and something in the smoke is listening.',
    choices: [
      { label: 'Offer 8 HP', detail: 'Gain a random relic.', apply: () => { run.hp = Math.max(1, run.hp - 8); const pool = unownedRelics(run.relics); if (pool.length) { const id = run.rng.pick(pool); run.relics.push(id); return `The smoke takes its tithe and leaves ${RELICS[id].icon} ${RELICS[id].name}.`; } return 'The smoke takes its tithe. Nothing answers.'; } },
      { label: 'Pray quietly', detail: 'Heal 12 HP.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 12); return 'Warmth, for once. +12 HP.'; } },
      { label: 'Walk away', detail: 'Nothing happens.', apply: () => 'The candles gutter as you pass.' },
    ],
  },
  {
    title: '📚 The Fallen Climber',
    text: 'A previous climber\'s pack, long cold. Their deck is still fanned in their hand — good cards, bad luck.',
    choices: [
      { label: 'Take their best card', detail: 'Add a random rare card.', apply: () => { const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare'); const id = run.rng.pick(rares); run.deck.push(makeCard(id)); return `You take ${CARDS[id].name}. They would have wanted it used.`; } },
      { label: 'Take their gold', detail: 'Gain 90 gold, gain a Curse.', apply: () => { run.gold += 90; run.deck.push(makeCard('curse')); return '90 gold — and Ashen Regret joins your deck.'; } },
      { label: 'Bury them', detail: 'Heal 8 HP, upgrade a random card.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 8); const up = run.deck.filter((c) => !c.upgraded); if (up.length) run.rng.pick(up).upgraded = true; return 'A small kindness. The tower notices.'; } },
    ],
  },
  {
    title: '🎲 The Gambler\'s Ember',
    text: 'A grinning ember spirit flips a coin of solid fire. "Double or ash, climber?"',
    choices: [
      { label: 'Bet 50 gold', detail: '50%: win 110 gold. Else lose the bet.', apply: () => { if (run.gold < 50) return 'You cannot cover the bet. The spirit shrugs.'; run.gold -= 50; if (run.rng.chance(0.5)) { run.gold += 110; return 'Heads! +110 gold.'; } return 'Ash. The coin eats your 50 gold.'; } },
      { label: 'Bet your blood', detail: 'Lose 10 HP, gain 2 potions.', apply: () => { run.hp = Math.max(1, run.hp - 10); for (let i = 0; i < 2 && run.potions.length < 3; i++) run.potions.push(run.rng.pick(Object.keys(POTIONS))); return 'It drinks, and pays in bottles.'; } },
      { label: 'Decline', detail: 'Keep climbing.', apply: () => '"Coward," it says, fondly.' },
    ],
  },
];

function showEvent() {
  screen = 'event';
  currentEvent = run.rng.pick(EVENTS);
  renderTopbar();
  stage.innerHTML = `<div class="screen">
    <h2>${currentEvent.title}</h2>
    <p class="lede">${currentEvent.text}</p>
    <div class="choice-row">${currentEvent.choices.map((c, i) => `<button class="choice" data-event="${i}"><b>${c.label}</b>${c.detail}</button>`).join('')}</div>
  </div>`;
  stage.querySelectorAll('[data-event]').forEach((btn) => {
    btn.onclick = () => {
      const message = currentEvent.choices[Number(btn.dataset.event)].apply();
      sfx.heal();
      toast(message);
      showMap();
    };
  });
}

function showTreasure() {
  screen = 'treasure';
  renderTopbar();
  const pool = unownedRelics(run.relics);
  const relic = pool.length ? run.rng.pick(pool) : null;
  stage.innerHTML = `<div class="screen">
    <div style="font-size:90px">🧰</div>
    <h2>Treasure Room</h2>
    <p class="lede">${relic ? `Inside the chest: <b>${RELICS[relic].icon} ${RELICS[relic].name}</b> — ${RELICS[relic].text}` : 'Inside the chest: a satisfying pile of gold.'}</p>
    <button class="bigbtn" id="take-treasure">${relic ? 'Take the relic' : 'Take 80 gold'}</button>
  </div>`;
  document.getElementById('take-treasure').onclick = () => {
    if (relic) run.relics.push(relic); else { run.gold += 80; run.stats.goldEarned += 80; }
    sfx.gold();
    showMap();
  };
}

function showEnd(won) {
  screen = 'end';
  renderTopbar();
  if (won) sfx.win(); else sfx.lose();
  const s = run.stats;
  stage.innerHTML = `<div class="screen">
    ${creatureArt(won ? 'hero' : 'wyrm', 180)}
    <h1 style="font-size:52px">${won ? '🏆 THE TOWER FALLS' : '💀 ASHES TO ASHES'}</h1>
    <p class="lede">${won
      ? 'Vesskar, the Ash Wyrm, collapses into embers. Dawn comes up over a tower that no longer burns. Your deck did that.'
      : `The climb ends on floor ${run.floor + 1}. The tower keeps your cards — draft leaner, block the big intents, and climb again.`}</p>
    <div class="stats-grid">
      <div><b>${s.fights}</b>fights won</div>
      <div><b>${s.elites}</b>elites slain</div>
      <div><b>${run.deck.length}</b>cards drafted</div>
      <div><b>${s.cardsPlayed}</b>cards played</div>
      <div><b>${s.damageDealt}</b>damage dealt</div>
      <div><b>${run.gold}</b>gold held</div>
    </div>
    <button class="bigbtn" id="again-btn">🔥 Climb Again</button>
  </div>`;
  document.getElementById('again-btn').onclick = () => { newRun(seedFromText(String(Date.now()))); showMap(); };
}

function showDeck() {
  if (!run) return;
  modalRoot.innerHTML = `<div class="modal-back"><div class="modal">
    <h2>🃏 Your Deck — ${run.deck.length} cards</h2>
    <div class="deck-grid">${run.deck.map((c) => cardHtml(c)).join('')}</div>
    <button class="bigbtn" id="close-modal">Close</button>
  </div></div>`;
  document.getElementById('close-modal').onclick = closeModal;
  modalRoot.querySelector('.modal-back').onclick = (e) => { if (e.target.classList.contains('modal-back')) closeModal(); };
}

function pickCardFromDeck(title, onPick, filter = () => true) {
  modalRoot.innerHTML = `<div class="modal-back"><div class="modal">
    <h2>${title}</h2>
    <div class="deck-grid">${run.deck.filter(filter).map((c) => cardHtml(c, { classes: 'pickable' })).join('')}</div>
    <button class="ghostbtn" id="close-modal">Cancel</button>
  </div></div>`;
  document.getElementById('close-modal').onclick = closeModal;
  modalRoot.querySelectorAll('.card.pickable').forEach((el) => {
    el.onclick = () => onPick(run.deck.find((c) => c.uid === Number(el.dataset.uid)));
  });
}

function closeModal() { modalRoot.innerHTML = ''; }

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { closeModal(); selectedUid = null; armedPotion = null; if (screen === 'combat') renderCombat(); return; }
  if (!run) return;
  if (event.key.toLowerCase() === 'd') { showDeck(); return; }
  if (event.key.toLowerCase() === 'm' && screen !== 'combat') { showMap(); return; }
  if (screen !== 'combat' || !combat || combat.over) return;
  if (event.key.toLowerCase() === 'e' || event.key === ' ') { event.preventDefault(); doEndTurn(); return; }
  const n = Number(event.key);
  if (n >= 1 && n <= combat.hand.length) clickCard(combat.hand[n - 1].uid);
});

// ---- demo scenes for screenshots: real states reached by game rules ----
function demoSetup(seed) {
  newRun(seed);
  // A mid-run deck and relics, as if drafted over eight floors.
  run.deck = ['strike', 'strike', 'guard', 'guard', 'cleave', 'venom', 'jab', 'shrug', 'heavy', 'whetstone', 'poisoncloud', 'adrenaline', 'uppercut', 'ironwall']
    .map((id, i) => makeCard(id, i === 8 || i === 0));
  run.relics = ['emberheart', 'warbanner', 'lantern', 'thornmail'];
  run.potions = ['fire', 'block', 'energy'];
  run.gold = 214;
  run.hp = 54;
  // Walk a legal path up the map so visited rooms and links are real.
  let available = reachableFrom(run.map, null);
  for (let step = 0; step < 7 && available.length; step++) {
    const node = nodeById(run.map, available[Math.min(1, available.length - 1)]);
    node.visited = true;
    run.currentId = node.id;
    run.floor = node.floor;
    available = reachableFrom(run.map, run.currentId);
  }
  return available;
}

function demoScene(name, seed) {
  const available = demoSetup(seed);
  if (name === 'map') { showMap(); return; }
  if (name === 'reward') {
    pendingReward = { gold: 46, choices: ['execution', 'catalyst', 'aegis'], relic: 'hourglass', potion: 'strength' };
    run.floor = 7;
    showReward();
    return;
  }
  const kind = name === 'boss' ? 'boss' : 'fight';
  const enemyIds = name === 'boss' ? ['ashwyrm'] : ['ashknight', 'spitter'];
  combat = startCombat({
    deck: run.deck, enemyIds, floor: name === 'boss' ? 14 : 8, rng: run.rng,
    relics: run.relics, playerHp: run.hp, playerMaxHp: run.maxHp,
  });
  combat.nodeKind = kind;
  run.floor = name === 'boss' ? 13 : 7;
  // Play two real cards so Block, Poison and Energy tell the story.
  const guard = combat.hand.find((c) => c.id === 'guard' || c.id === 'shrug' || c.id === 'ironwall');
  if (guard) playCard(combat, guard.uid);
  const venom = combat.hand.find((c) => c.id === 'venom');
  if (venom) playCard(combat, venom.uid, combat.enemies[0].uid);
  combat.log.push(name === 'boss' ? 'Vesskar coils above the ash.' : 'The knight raises its rusty blade.');
  screen = 'combat';
  renderCombat();
}

const params = new URLSearchParams(location.search);
if (params.has('demo')) {
  demoScene(params.get('demo'), Number(params.get('seed') || 777001));
} else {
  showTitle();
}

// Small handle for automated play tests.
window.__emberdeck = {
  get screen() { return screen; },
  get run() { return run; },
  get combat() { return combat; },
  newRun, showMap, enterNode, clickCard, doEndTurn,
};
