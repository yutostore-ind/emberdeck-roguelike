// Rendering: DOM views for every screen plus the hand-drawn SVG
// creature art. All art is code — no image files, no network.
import { cardDef, cardText } from './card-library.js';
import { intentOf } from './enemy-bestiary.js';
import { RELICS, POTIONS } from './relic-vault.js';
import { NODE_KINDS } from './map-generator.js';

export const CARD_ICONS = {
  sword: '🗡', shield: '🛡', axe: '🪓', dagger: '🔪', hammer: '🔨', dart: '🎯',
  wire: '🪤', wind: '💨', flame: '🔥', wall: '🧱', drop: '🩸', anvil: '⚒',
  whirl: '🌀', cloud: '🌫', tower: '🏰', stone: '🪨', bolt: '⚡', fist: '👊',
  leech: '🦟', eye: '👁', flask: '🧪', offer: '🕯', scythe: '☠', phoenix: '🦅',
  barrage: '☄', aegis: '🌅', beast: '🐺', flourish: '🎭', storm: '🌩',
  curse: '🌑', wound: '🩹',
};

// Original SVG creatures, one silhouette family per archetype.
export function creatureArt(art, size = 190) {
  const bodies = {
    hero: `<path d="M100 18 L128 52 L124 128 L142 178 L112 178 L104 138 L96 138 L88 178 L58 178 L76 128 L72 52 Z" fill="#3d5a73"/>
      <path d="M72 52 L100 34 L128 52 L124 92 L76 92 Z" fill="#54748f"/>
      <circle cx="100" cy="40" r="17" fill="#e8b98a"/>
      <path d="M83 36 Q100 12 117 36 L112 24 Q100 16 88 24 Z" fill="#c9562c"/>
      <path d="M128 60 L168 22 L176 30 L138 78 Z" fill="#cfd8de"/>
      <path d="M60 66 Q34 96 46 132 L72 124 L70 76 Z" fill="#8a4a2b"/>
      <circle cx="56" cy="98" r="9" fill="#ffc46b"/>`,
    blob: `<path d="M34 168 Q20 96 62 58 Q100 22 140 58 Q180 96 166 168 Q100 186 34 168 Z" fill="#5a4632"/>
      <path d="M52 150 Q46 100 78 70 Q60 116 68 152 Z" fill="#6e5840"/>
      <circle cx="78" cy="98" r="10" fill="#ffc46b"/><circle cx="124" cy="98" r="10" fill="#ffc46b"/>
      <circle cx="78" cy="98" r="4" fill="#1a120a"/><circle cx="124" cy="98" r="4" fill="#1a120a"/>
      <path d="M78 136 Q100 150 124 136 L116 150 L106 140 L96 152 L86 140 Z" fill="#f3e7d3"/>
      <path d="M100 44 Q92 22 108 12 Q104 30 114 40 Q104 52 100 44Z" fill="#ff9a3c"/>`,
    bat: `<path d="M100 84 Q58 30 12 44 Q34 66 26 92 Q52 82 62 108 Q84 92 100 108 Q116 92 138 108 Q148 82 174 92 Q166 66 188 44 Q142 30 100 84Z" fill="#4a3550"/>
      <ellipse cx="100" cy="116" rx="30" ry="40" fill="#5f4566"/>
      <path d="M82 84 L76 58 L96 76 Z M118 84 L124 58 L104 76 Z" fill="#4a3550"/>
      <circle cx="89" cy="106" r="6" fill="#ff6b5e"/><circle cx="111" cy="106" r="6" fill="#ff6b5e"/>
      <path d="M88 128 L94 140 L100 130 L106 140 L112 128 Q100 136 88 128Z" fill="#fff"/>`,
    knight: `<path d="M62 178 L70 96 L58 66 L142 66 L130 96 L138 178 L110 178 L102 128 L98 128 L90 178 Z" fill="#4c4c55"/>
      <path d="M70 66 Q70 24 100 20 Q130 24 130 66 L118 78 L82 78 Z" fill="#6b6b78"/>
      <rect x="84" y="48" width="32" height="7" rx="3" fill="#17110d"/>
      <path d="M100 20 Q128 6 146 22 Q122 26 108 40Z" fill="#c9562c"/>
      <path d="M132 78 L172 40 L180 50 L142 98Z" fill="#cfd8de"/>
      <path d="M44 84 Q30 130 52 164 L74 150 L70 92Z" fill="#7a3a2c"/>
      <path d="M52 108 L66 104 L64 132 L52 126Z" fill="#ffc46b"/>`,
    spider: `<ellipse cx="100" cy="118" rx="46" ry="40" fill="#33503f"/>
      <circle cx="100" cy="76" r="26" fill="#3f6350"/>
      <g stroke="#2a4234" stroke-width="9" stroke-linecap="round" fill="none">
        <path d="M62 96 L22 66 L14 104"/><path d="M58 122 L16 122 L8 156"/>
        <path d="M138 96 L178 66 L186 104"/><path d="M142 122 L184 122 L192 156"/>
        <path d="M66 146 L34 176"/><path d="M134 146 L166 176"/></g>
      <circle cx="90" cy="72" r="6" fill="#9be15d"/><circle cx="110" cy="72" r="6" fill="#9be15d"/>
      <circle cx="100" cy="86" r="5" fill="#9be15d"/>
      <path d="M86 96 L92 112 L98 98 L104 112 L110 96Z" fill="#e8f5d8"/>`,
    cultist: `<path d="M100 16 Q138 40 132 96 L148 178 L52 178 L68 96 Q62 40 100 16Z" fill="#5e2430"/>
      <path d="M100 16 Q124 34 120 74 Q100 60 80 74 Q76 34 100 16Z" fill="#3d1620"/>
      <circle cx="100" cy="58" r="17" fill="#d9a877"/>
      <circle cx="93" cy="56" r="3.4" fill="#ff9a3c"/><circle cx="107" cy="56" r="3.4" fill="#ff9a3c"/>
      <path d="M84 118 L116 118 L108 150 L92 150Z" fill="#ffc46b"/>
      <path d="M140 60 L152 160" stroke="#8a6a3b" stroke-width="7" stroke-linecap="round"/>
      <circle cx="140" cy="52" r="13" fill="#ff9a3c"/><circle cx="140" cy="52" r="6" fill="#ffe3ae"/>`,
    golem: `<path d="M52 178 L46 92 L66 52 L134 52 L154 92 L148 178 L116 178 L106 128 L94 128 L84 178Z" fill="#6e4a30"/>
      <rect x="72" y="18" width="56" height="42" rx="10" fill="#7d5638"/>
      <rect x="84" y="36" width="32" height="8" rx="4" fill="#ffb35e"/>
      <path d="M46 92 L16 130 L34 146 L58 116Z M154 92 L184 130 L166 146 L142 116Z" fill="#5d3e28"/>
      <path d="M78 84 Q100 70 122 84 L116 116 Q100 104 84 116Z" fill="#ff9a3c"/>
      <path d="M86 92 Q100 84 114 92 L110 106 Q100 99 90 106Z" fill="#ffe3ae"/>`,
    wraith: `<path d="M100 14 Q146 34 142 92 L156 172 L132 150 L118 178 L100 152 L82 178 L68 150 L44 172 L58 92 Q54 34 100 14Z" fill="#9db8c4" opacity=".92"/>
      <ellipse cx="100" cy="62" rx="30" ry="36" fill="#c7dbe4"/>
      <circle cx="88" cy="58" r="6" fill="#17303d"/><circle cx="112" cy="58" r="6" fill="#17303d"/>
      <ellipse cx="100" cy="82" rx="8" ry="13" fill="#17303d"/>
      <path d="M64 104 Q34 118 26 146 M136 104 Q166 118 174 146" stroke="#9db8c4" stroke-width="12" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="128" r="15" fill="#c9a13b"/><path d="M88 140 Q100 152 112 140" stroke="#8a6a1f" stroke-width="5" fill="none"/>`,
    thorn: `<path d="M100 178 Q76 120 84 74 Q88 40 100 22 Q112 40 116 74 Q124 120 100 178Z" fill="#3f5a2e"/>
      <g stroke="#2e4423" stroke-width="8" stroke-linecap="round" fill="none">
        <path d="M88 120 Q46 108 30 66"/><path d="M112 120 Q154 108 170 66"/>
        <path d="M90 152 Q54 162 36 178"/><path d="M110 152 Q146 162 164 178"/></g>
      <circle cx="100" cy="52" r="30" fill="#b04a5e"/>
      <circle cx="100" cy="52" r="17" fill="#7a2e40"/>
      <g fill="#e8d5ae"><path d="M88 44 L94 56 L98 44Z"/><path d="M102 44 L108 56 L112 44Z"/><path d="M92 62 L98 52 L102 62Z"/></g>
      <circle cx="52" cy="84" r="11" fill="#d96a7e"/><circle cx="148" cy="84" r="11" fill="#d96a7e"/>`,
    wyrm: `<path d="M18 178 Q60 150 96 162 Q140 176 186 158 L192 178 Z" fill="#4a2018"/>
      <path d="M52 168 Q44 104 78 76 Q96 60 92 34 L118 44 Q122 74 104 96 Q84 122 92 168Z" fill="#7a3524"/>
      <path d="M78 76 Q96 60 92 34 L118 44 Q122 74 104 96 Q90 88 78 76Z" fill="#8a4232"/>
      <path d="M92 34 L128 18 L168 34 L140 50 L158 66 L120 62 Q100 54 92 34Z" fill="#8a4232"/>
      <path d="M104 28 L92 4 L116 16 L122 0 L134 20 L152 10 L144 30Z" fill="#c9562c"/>
      <circle cx="132" cy="38" r="6" fill="#ffd75e"/><circle cx="132" cy="38" r="2.6" fill="#1a120a"/>
      <path d="M140 52 L162 58 L142 66Z M136 64 L152 74 L134 76Z" fill="#f3e7d3"/>
      <path d="M66 96 Q22 78 14 34 Q52 52 78 72Z" fill="#a04a34"/>
      <path d="M66 96 Q40 84 30 56" stroke="#7a3524" stroke-width="5" fill="none"/>
      <path d="M104 110 Q136 96 160 116 Q138 138 108 130Z" fill="#6e2f24"/>
      <path d="M120 118 L146 140 L128 146 L112 128Z" fill="#5d281c"/>
      <path d="M84 140 Q96 124 112 136 Q100 154 84 140Z" fill="#ff9a3c"/>
      <path d="M60 168 L74 146 L86 168Z M120 168 L134 148 L146 168Z" fill="#5d281c"/>`,
  };
  return `<svg class="art" width="${size}" height="${size}" viewBox="0 0 200 190" aria-hidden="true">${bodies[art] || bodies.blob}</svg>`;
}

export function cardHtml(instance, opts = {}) {
  const def = cardDef(instance);
  const classes = ['card', def.type, def.upgraded ? 'upgraded' : '', opts.classes || ''].join(' ');
  return `<div class="${classes}" data-uid="${instance.uid}" ${opts.attrs || ''} title="${def.name}">
    <div class="cost">${def.cost < 0 ? '—' : def.cost}</div>
    ${opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : ''}
    <div class="cname">${def.name}${def.upgraded ? '+' : ''}</div>
    <div class="ctype">${def.type}</div>
    <div class="cicon">${CARD_ICONS[def.icon] || '🃏'}</div>
    <div class="ctext">${cardText(def)}</div>
    <div class="rarity">${def.rarity}</div>
  </div>`;
}

export function statusChips(fighter, isPlayer = false) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="status-chip block">🛡 ${fighter.block} Block</span>`);
  if (fighter.strength) chips.push(`<span class="status-chip good">💪 ${fighter.strength} Strength</span>`);
  if (isPlayer && fighter.dexterity) chips.push(`<span class="status-chip good">🤸 ${fighter.dexterity} Dexterity</span>`);
  if (fighter.poison > 0) chips.push(`<span class="status-chip poison">☠ ${fighter.poison} Poison</span>`);
  if (fighter.weak > 0) chips.push(`<span class="status-chip bad">😵 ${fighter.weak} Weak</span>`);
  if (fighter.vuln > 0) chips.push(`<span class="status-chip bad">🎯 ${fighter.vuln} Vulnerable</span>`);
  if (isPlayer && fighter.regen > 0) chips.push(`<span class="status-chip good">✚ ${fighter.regen} Regen</span>`);
  return `<div class="status-row">${chips.join('')}</div>`;
}

export function fighterHtml(fighter, opts = {}) {
  const pct = Math.max(0, (fighter.hp / fighter.maxHp) * 100);
  const intent = opts.intent ? intentOf(fighter) : null;
  return `<div class="fighter ${fighter.hp <= 0 ? 'dead' : ''} ${opts.targetable ? 'targetable' : ''}" data-uid="${fighter.uid || 'hero'}">
    ${intent ? `<div class="intent" title="Next move">${intent.icon} ${intent.text}<small>${intent.label}</small></div>` : '<div class="intent" style="visibility:hidden">·</div>'}
    ${creatureArt(fighter.art, opts.size || 190)}
    <div class="name">${fighter.name}</div>
    <div class="hpbar"><div style="width:${pct}%"></div></div>
    <div class="hptext">${fighter.hp} / ${fighter.maxHp}</div>
    ${statusChips(fighter, opts.isPlayer)}
  </div>`;
}

export function topbarHtml(run) {
  if (!run) return `<span class="brand">🔥 EMBERDECK</span><span class="spacer"></span><span>A roguelike deckbuilder</span>`;
  const pct = Math.max(0, (run.hp / run.maxHp) * 100);
  return `<span class="brand">🔥 EMBERDECK</span>
    <span class="stat">❤ <span class="hpbar"><div style="width:${pct}%"></div></span> <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">🪙 <b>${run.gold}</b> gold</span>
    <span class="stat">🏯 Floor <b>${Math.min(run.floor + 1, 14)}/14</b></span>
    <span class="relic-row">${run.relics.map((id) => `<span class="relic-chip" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</span>`).join('')}</span>
    <span class="relic-row">${run.potions.map((id, i) => `<button class="potion-chip" data-potion="${i}" title="${POTIONS[id].name}: ${POTIONS[id].text}">${POTIONS[id].icon}</button>`).join('')}</span>
    <span class="spacer"></span>
    <button class="topbtn" id="deck-btn">🃏 Deck (${run.deck.length})</button>
    <button class="topbtn" id="map-btn">🗺 Map</button>
    <button class="topbtn" id="mute-btn">${run.muted ? '🔇' : '🔊'}</button>`;
}

export function mapHtml(rows, currentId, availableIds) {
  const floors = rows.length;
  const pos = (node) => ({ x: node.x * 100, y: 96 - (node.floor / (floors - 1)) * 92 });
  let lines = '';
  for (const row of rows) for (const node of row) {
    for (const linkId of node.links) {
      const target = rows.flat().find((n) => n.id === linkId);
      const a = pos(node); const b = pos(target);
      const walked = node.visited && target.visited;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${walked ? '#ff9a3c' : '#5a4632'}" stroke-width="${walked ? 0.7 : 0.45}" stroke-dasharray="${walked ? '' : '1.4 1.1'}"/>`;
    }
  }
  const nodes = rows.flat().map((node) => {
    const p = pos(node);
    const kind = NODE_KINDS[node.kind];
    const cls = ['map-node', node.kind === 'boss' ? 'boss' : '', node.visited ? 'visited' : '',
      node.id === currentId ? 'current' : '', availableIds.includes(node.id) ? 'available' : ''].join(' ');
    return `<button class="${cls}" data-node="${node.id}" style="left:${p.x}%;top:${p.y}%" title="${kind.label} — ${kind.hint}">${kind.icon}<span class="nlabel">${node.kind === 'boss' ? kind.label : ''}</span></button>`;
  }).join('');
  const legend = Object.values(NODE_KINDS).map((k) => `<span>${k.icon} ${k.label}</span>`).join('');
  return `<div class="mapwrap">
    <h2>🏯 The Ash Tower</h2>
    <div class="sub">Choose your next room — every road ends at the Ash Wyrm. Glowing rooms are reachable.</div>
    <div class="mapboard"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
    <div class="legend">${legend}</div>
  </div>`;
}
