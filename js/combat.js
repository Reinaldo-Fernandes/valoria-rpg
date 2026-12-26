// Combate por turnos das caçadas
const MAX_FOCUS = 6;
const SPELLS = [
  { id: 'spark', name: 'Centelha', level: 1, focus: 2, info: 'dano certeiro' },
  { id: 'guard', name: 'Guarda', level: 1, focus: 2, info: 'anula o próximo ataque' },
  { id: 'pulse', name: 'Pulso Arcano', level: 2, focus: 3, info: 'dano alto' },
  { id: 'seal', name: 'Selar Ferida', level: 2, focus: 3, info: 'recupera vida' },
  { id: 'ash', name: 'Corrente de Cinzas', level: 3, focus: 5, info: 'dano devastador' },
];
const ITEMS = {
  heal: { name: 'Elixir de Cura', info: '+50 de vida', price: 30 },
  bomb: { name: 'Frasco Explosivo', info: 'dano de ataque', price: 45 },
  ward: { name: 'Elixir de Proteção', info: 'metade do dano por 3 turnos', price: 40 },
};
const MAX_ITEMS = 5;
const CREATURES = { rat: '🐀', imp: '👺', wolf: '🐺', golem: '🗿', guardian: '👤' };

const roll = (sides) => 1 + Math.floor(Math.random() * sides);

function combatLine(text) {
  state.combat.lines = [text, ...state.combat.lines].slice(0, 6);
}

function startCombat(id) {
  const h = HUNTS.find((x) => x.id === id);
  if (!h || state.level < h.minLevel || state.combat) return;
  const chance = calcWinChance(calcHuntPower(), h.difficulty);
  if (!spend(h.cost, true)) return;
  const hp = h.difficulty * 3;
  state.combat = { id, chance, hp, maxHp: hp, focus: MAX_FOCUS, guard: null, ward: 0, lines: [] };
  combatLine(`${h.name} surge diante de você!`);
  saveState();
  renderAll();
}

function hitEnemy(damage, source) {
  state.combat.hp = Math.max(0, state.combat.hp - damage);
  combatLine(`${source}: ${damage} de dano.`);
}

function endCombat(result) {
  const h = HUNTS.find((x) => x.id === state.combat.id);
  const { chance } = state.combat;
  state.combat = null;
  if (state.buff && --state.buff.left <= 0) state.buff = null;
  if (result === 'win') {
    const reward = Math.round(h.gold * getProfessionBonus().goldMult * goldMultFor(chance));
    state.gold += reward;
    state.stats.huntWins += 1;
    addLog(`Vitória: ${h.name}. +${reward} M$ e +${h.xp} XP.`);
    addNews(`${state.name} derrota ${h.name}! Testemunhas estão em choque.`);
    grantXp(h.xp);
  } else if (result === 'lose') {
    state.stats.huntLosses += 1;
    addLog(`Você caiu diante de ${h.name}. Procure a Enfermaria Real.`);
    grantXp(5);
  } else {
    addLog(`Você fugiu de ${h.name}. A energia gasta não volta.`);
  }
}

function enemyTurn() {
  const h = HUNTS.find((x) => x.id === state.combat.id);
  const die = roll(20);
  const total = die + Math.floor(h.difficulty / 6);
  const defense = 10 + Math.floor(totalAttributes().resistance / 5);
  if (total >= defense) {
    let damage = (roll(6) + h.difficulty / 5) * stance().damage;
    if (state.combat.guard === 'half') damage /= 2;
    if (state.combat.ward > 0) damage /= 2;
    if (state.combat.guard === 'full') damage = 0;
    damage = state.combat.guard === 'full' ? 0 : Math.max(1, Math.round(damage));
    state.hp = Math.max(1, state.hp - damage);
    combatLine(`Inimigo rola ${total} contra ${defense}: você perde ${damage} de vida.`);
  } else {
    combatLine(`Inimigo rola ${total} contra ${defense}: errou.`);
  }
  state.combat.guard = null;
  if (state.combat.ward > 0) state.combat.ward -= 1;
  if (state.hp <= 1) endCombat('lose');
}

function combatAction(action) {
  if (!state.combat) return;
  const h = HUNTS.find((x) => x.id === state.combat.id);
  const power = calcHuntPower();
  const attr = totalAttributes();
  if (action === 'attack') {
    const die = roll(20);
    const total = die + Math.floor(power / 4);
    const cd = 8 + Math.floor(h.difficulty / 4);
    combatLine(`d20 = ${die}, total ${total} contra defesa ${cd}.`);
    // 20 natural sempre acerta e causa dano dobrado
    if (die === 20 || total >= cd) hitEnemy((roll(8) + Math.floor(power / 3)) * (die === 20 ? 2 : 1), die === 20 ? 'Golpe crítico' : 'Ataque');
    else combatLine('Você errou.');
    state.combat.focus = Math.min(MAX_FOCUS, state.combat.focus + 1);
  } else if (action === 'defend') {
    state.combat.guard = 'half';
    state.combat.focus = Math.min(MAX_FOCUS, state.combat.focus + 2);
    combatLine('Você se defende e recupera 2 de Foco.');
  } else if (ITEMS[action]) {
    if (!state.items[action] || (action === 'heal' && state.hp >= state.maxHp)) return;
    state.items[action] -= 1;
    if (action === 'heal') { state.hp = Math.min(state.maxHp, state.hp + 50); combatLine('Elixir de Cura: +50 de vida.'); }
    if (action === 'bomb') hitEnemy(roll(8) + roll(8) + roll(8) + 6, ITEMS.bomb.name);
    if (action === 'ward') { state.combat.ward = 3; combatLine('Uma aura protege você por 3 turnos.'); }
  } else if (action === 'flee') {
    if (roll(20) >= 8) {
      endCombat('flee');
      saveState();
      return renderAll();
    }
    combatLine('A fuga falhou!');
  } else {
    const spell = SPELLS.find((s) => s.id === action);
    if (!spell || state.level < spell.level || state.combat.focus < spell.focus) return;
    state.combat.focus -= spell.focus;
    if (action === 'spark') hitEnemy(roll(8) + roll(8) + Math.floor(power / 3), spell.name);
    if (action === 'pulse') hitEnemy(roll(8) + roll(8) + roll(8) + Math.floor(attr.intelligence / 3), spell.name);
    if (action === 'guard') { state.combat.guard = 'full'; combatLine('Você ergue a Guarda.'); }
    if (action === 'ash') hitEnemy(roll(10) + roll(10) + roll(10) + roll(10) + Math.floor((power + attr.intelligence) / 3), spell.name);
    if (action === 'seal') {
      const healed = 15 + Math.floor(attr.intelligence / 2);
      state.hp = Math.min(state.maxHp, state.hp + healed);
      combatLine(`Selar Ferida: +${healed} de vida.`);
    }
  }
  if (state.combat.hp <= 0) endCombat('win');
  else enemyTurn();
  saveState();
  renderAll();
}

function buyPack(id) {
  const item = ITEMS[id];
  if (!item || state.combat || state.gold < item.price || state.items[id] >= MAX_ITEMS) return;
  state.gold -= item.price;
  state.items[id] += 1;
  addLog(`Guardou ${item.name} no cinto.`);
  saveState();
  renderAll();
}

const bar = (label, value, max, kind) => `<div class="stat-bar ${kind}"><span>${label} ${value}/${max}</span><i style="width:${Math.min(100, (value / max) * 100)}%"></i></div>`;
const act = (id, label, info, off) => `<button type="button" class="action-btn" data-combat="${id}" ${off ? 'disabled' : ''}><strong>${label}</strong><small>${info}</small></button>`;

function sheetHtml() {
  const attr = totalAttributes();
  const stats = ATTRIBUTES.map((a) => `<li><span>${a.label}</span><strong>${attr[a.key]}</strong></li>`).join('');
  const gear = INITIAL_EQUIPMENT.slice(0, 3).map((e) => `<li><span>${e.slot}</span><strong>${equippedItem(e.slot)?.name || e.item}</strong></li>`).join('');
  return `<div class="sheet"><h3>${esc(state.name)}</h3><small>${state.house} · Nível ${state.level} · Estilo ${stance().name}</small>
    ${bar('Vida', state.hp, state.maxHp, 'hp')}${bar('Foco', state.combat ? state.combat.focus : MAX_FOCUS, MAX_FOCUS, 'focus')}
    <ul class="sheet-list">${stats}</ul><ul class="sheet-list">${gear}</ul></div>`;
}

function renderCombat() {
  const box = $('#combat-box');
  const c = state.combat;
  $('#hunts-list').classList.toggle('hidden', Boolean(c));
  if (!c) {
    const spells = SPELLS.map((s) => `<li class="${state.level < s.level ? 'off' : ''}"><span>${s.name} · ${s.info}</span><strong>${state.level < s.level ? `Nível ${s.level}` : `${s.focus} Foco`}</strong></li>`).join('');
    const belt = Object.entries(ITEMS).map(([id, it]) => `<button type="button" class="action-btn" data-pack="${id}" ${state.gold < it.price || state.items[id] >= MAX_ITEMS ? 'disabled' : ''}><strong>${it.name} ×${state.items[id]}</strong><small>${it.info} · comprar ${it.price} M$</small></button>`).join('');
    box.innerHTML = `<div class="arena">${sheetHtml()}<div class="sheet"><h3>Grimório</h3><ul class="sheet-list">${spells}</ul><h3>Cinto de itens</h3><div class="action-grid">${belt}</div></div></div>`;
    return;
  }
  const h = HUNTS.find((x) => x.id === c.id);
  box.style?.setProperty('--beast', BESTIARY[h.id].color);
  const spells = SPELLS.filter((s) => state.level >= s.level).map((s) => act(s.id, s.name, `${s.info} · ${s.focus} Foco`, c.focus < s.focus)).join('');
  const belt = Object.entries(ITEMS).map(([id, it]) => act(id, `${it.name} ×${state.items[id]}`, it.info, !state.items[id] || (id === 'heal' && state.hp >= state.maxHp))).join('');
  box.innerHTML = `<div class="arena">${sheetHtml()}<div class="sheet foe"><h3>${h.name}</h3><small>${h.tier}</small>
      <div class="creature">${CREATURES[h.id]}</div>${bar('Vida', c.hp, c.maxHp, 'hp')}${c.ward ? `<p>Proteção ativa: ${c.ward} turno(s)</p>` : ''}</div></div>
    <h4>Sua vez: escolha uma ação</h4>
    <div class="action-grid">${act('attack', 'Atacar', 'd20 · +1 Foco')}${act('defend', 'Defender', 'metade do dano · +2 Foco')}${act('flee', 'Fugir', 'pode falhar')}</div>
    <h4>Magias</h4><div class="action-grid">${spells}</div>
    <h4>Itens</h4><div class="action-grid">${belt}</div>
    <ul class="action-log">${c.lines.map((l) => `<li>${l}</li>`).join('')}</ul>`;
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-combat]');
  if (btn) combatAction(btn.dataset.combat);
  const pack = e.target.closest('[data-pack]');
  if (pack) buyPack(pack.dataset.pack);
});
