// Evento do dia (igual para todos na mesma data), Ordens e estilos de magia
const EVENTS = [
  { name: 'Névoa dos Espectros', text: 'Poderes enfraquecidos. Alvos fáceis pagam +50%.', duel: 0.85, hunt: 0.8, easy: 1.5 },
  { name: 'Lua Cheia', text: 'Caçar está mais arriscado, mas vitórias difíceis pagam +60%.', hunt: 0.9, hard: 1.6 },
  { name: 'Festival das Arcadas', text: 'Todas as vitórias pagam +20%.', easy: 1.2, mid: 1.2, hard: 1.2 },
  { name: 'Noite das Estrelas', text: 'A magia flui: +15% em duelos e caçadas.', duel: 1.15, hunt: 1.15 },
  { name: 'Ressaca de Elixires', text: 'Duelos -15%, caçadas +10%.', duel: 0.85, hunt: 1.1 },
];

// Na mesma sequência de HOUSES
const HOUSE_TRAITS = [
  { text: 'Coragem: o estilo Ataque é mais forte.', stance: 'attack' },
  { text: 'Sabedoria: o estilo Conjuração é mais forte.', stance: 'conjure' },
  { text: 'Lealdade: o estilo Defesa é mais forte.', stance: 'defense' },
  { text: 'Astúcia: +10% de moedas em toda vitória.', gold: 1.1 },
];

const STANCES = {
  attack: { name: 'Ataque', text: '+10% poder, +50% de dano sofrido', power: 1.1, damage: 1.5, gold: 1 },
  defense: { name: 'Defesa', text: '-5% poder, metade do dano', power: 0.95, damage: 0.5, gold: 1 },
  conjure: { name: 'Conjuração', text: '-5% poder, +25% de moedas', power: 0.95, damage: 1, gold: 1.25 },
};

function todayEvent() {
  const seed = [...new Date().toDateString()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return EVENTS[seed % EVENTS.length];
}

function houseTrait() {
  return HOUSE_TRAITS[HOUSES.indexOf(state.house)] || {};
}

function stance() {
  const id = STANCES[state.stance] ? state.stance : 'attack';
  const s = { ...STANCES[id] };
  if (houseTrait().stance === id) {
    if (id === 'attack') s.power += 0.08;
    if (id === 'defense') s.damage = 0.3;
    if (id === 'conjure') s.gold += 0.2;
  }
  return { ...s, id };
}

function powerMult(type) {
  return (todayEvent()[type] || 1) * stance().power;
}

function goldMultFor(chance) {
  const e = todayEvent();
  const day = chance >= 0.65 ? e.easy : chance < 0.45 ? e.hard : e.mid;
  return (day || 1) * stance().gold * (houseTrait().gold || 1);
}

function renderDay() {
  const e = todayEvent();
  $('#day-bar').innerHTML = `<h3>Hoje: ${e.name}</h3><p>${e.text}</p><p><small>${houseTrait().text || ''}</small></p>`
    + Object.entries(STANCES).map(([id, s]) => `<button type="button" class="btn btn-small ${stance().id === id ? 'btn-gold' : ''}" data-stance="${id}" title="${s.text}">${s.name}</button>`).join(' ')
    + `<p><small>${stance().name}: ${STANCES[stance().id].text}.</small></p>`;
}

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#btn-menu').setAttribute('aria-expanded', String(open));
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-stance]');
  if (btn) {
    state.stance = btn.dataset.stance;
    saveState();
    return renderAll();
  }
  if (e.target.closest('#btn-menu')) return setMenu(!document.body.classList.contains('menu-open'));
  if (e.target.closest('.nav-btn, #menu-shade')) setMenu(false);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });