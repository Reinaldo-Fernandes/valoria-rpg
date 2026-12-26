const SHOP = [
  { id: 'w1', shop: 'Forja de Runas', slot: 'Bastão', name: 'Bastão de Azevinho', price: 150, level: 1, bonus: { power: 3 } },
  { id: 'w2', shop: 'Forja de Runas', slot: 'Bastão', name: 'Bastão de Teixo', price: 500, level: 3, bonus: { power: 8, charisma: -3 } },
  { id: 'w3', shop: 'Forja de Runas', slot: 'Bastão', name: 'Bastão de Salgueiro', price: 400, level: 2, bonus: { intelligence: 7, resistance: -2 } },
  { id: 'r1', shop: 'Ateliê Real', slot: 'Traje', name: 'Traje Confortável (energia 10% mais rápida)', price: 180, level: 1, regen: 0.9, bonus: {} },
  { id: 'r2', shop: 'Ateliê Real', slot: 'Traje', name: 'Manto Encantado (energia 20% mais rápida)', price: 450, level: 3, regen: 0.8, bonus: { power: -2 } },
  { id: 'p1', shop: 'Viveiro Arcano', slot: 'Mascote', name: 'Lince Astuto', price: 200, level: 2, bonus: { intelligence: 4 } },
  { id: 'heal', shop: 'Botica do Vale', name: 'Elixir de Cura (vai para o cinto)', price: 30, level: 1, use: () => { state.items.heal = Math.min(MAX_ITEMS, state.items.heal + 1); } },
  { id: 'b1', shop: 'Botica do Vale', name: 'Elixir de Força (+5 Poder, 3 combates)', price: 60, level: 1, use: () => { state.buff = { key: 'power', left: 3 }; } },
  { id: 'b2', shop: 'Botica do Vale', name: 'Elixir da Mente (+5 Inteligência, 3 combates)', price: 60, level: 1, use: () => { state.buff = { key: 'intelligence', left: 3 }; } },
  { id: 'b3', shop: 'Botica do Vale', name: 'Elixir de Pedra (+5 Resistência, 3 combates)', price: 60, level: 1, use: () => { state.buff = { key: 'resistance', left: 3 }; } },
  { id: 'fire', shop: 'Bazar do Caos', name: 'Fogos Arcanos (vira manchete)', price: 40, level: 1, use: () => { addNews(`Caos na academia! ${state.name} solta fogos e guardas exigem punição.`); } },
];

function priceOf(item) {
  const bought = state.shopDay === new Date().toDateString() ? state.bought[item.id] || 0 : 0;
  return item.slot ? item.price : Math.round(item.price * (1 + 0.5 * bought));
}

function equippedItem(slot) {
  return SHOP.find((i) => i.id === state.equipped[slot]);
}

function totalAttributes() {
  const total = { ...state.attributes };
  Object.keys(state.equipped).forEach((slot) => {
    Object.entries(equippedItem(slot)?.bonus || {}).forEach(([k, v]) => { total[k] += v; });
  });
  if (state.buff) total[state.buff.key] += 5;
  return total;
}

function buyItem(id) {
  const item = SHOP.find((i) => i.id === id);
  if (!item || state.level < item.level || state.gold < priceOf(item) || state.equipped[item.slot] === id || (id === 'heal' && state.items.heal >= MAX_ITEMS)) return;
  state.gold -= priceOf(item);
  if (!item.slot) {
    const today = new Date().toDateString();
    if (state.shopDay !== today) { state.shopDay = today; state.bought = {}; }
    state.bought[item.id] = (state.bought[item.id] || 0) + 1;
  }
  if (item.slot) state.equipped[item.slot] = id;
  else item.use();
  addLog(`Comprou ${item.name} em ${item.shop}.`);
  saveState();
  renderAll();
}

function gamesToday() {
  return state.game.day === new Date().toDateString() ? state.game.count : 0;
}

function playVials(choice) {
  if (gamesToday() >= 5 || state.gold < 10) return;
  state.game = { day: new Date().toDateString(), count: gamesToday() + 1 };
  const prize = Math.floor(Math.random() * 3) + 1;
  state.gold += choice === prize ? 15 : -10;
  addLog(choice === prize ? 'Acertou o frasco! Ganhou 15 M$.' : `Errou. O prêmio estava no frasco ${prize}. Perdeu 10 M$.`);
  saveState();
  renderAll();
}

function renderShop() {
  const labels = Object.fromEntries(ATTRIBUTES.map((a) => [a.key, a.label]));
  $('#shop-list').innerHTML = SHOP.map((i) => {
    const owned = i.slot && state.equipped[i.slot] === i.id;
    const info = Object.entries(i.bonus || {}).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${labels[k]}`).join(', ');
    const text = owned ? 'Equipado' : state.level < i.level ? `Requer nível ${i.level}` : `Comprar (${priceOf(i)} M$)`;
    return `<div class="card"><div><span class="tier-badge">${i.shop}</span><h3>${i.name}</h3><small>${info}</small></div>
      <button class="btn btn-gold" data-buy="${i.id}" ${owned || state.level < i.level || state.gold < priceOf(i) ? 'disabled' : ''}>${text}</button></div>`;
  }).join('');
  $('#game-info').textContent = `Escolha um frasco. Custa 10 M$ e, se acertar, você ganha 15 M$ de lucro. Jogadas hoje: ${gamesToday()}/5.`;
  document.querySelectorAll('[data-vial]').forEach((b) => { b.disabled = gamesToday() >= 5 || state.gold < 10; });
}