const MISSIONS = [
  { id: 'easy',   name: 'Entregar despacho urgente',  tier: 'Fácil',   diff: 6,  cost: 8,  gold: 25,  xp: 30 },
  { id: 'medium', name: 'Investigar o Bosque',        tier: 'Média',   diff: 9,  cost: 12, gold: 50,  xp: 55 },
  { id: 'hard',   name: 'Recuperar artefato sombrio', tier: 'Difícil', diff: 14, cost: 18, gold: 100, xp: 100 },
];

function scaleMission(m) {
  const lv = state.level - 1;
  return {
    ...m,
    diff: Math.round(m.diff * (1 + 0.25 * lv)),
    cost: m.cost + 2 * lv,
    gold: Math.round(m.gold * (1 + 0.3 * lv)),
    xp: Math.round(m.xp * (1 + 0.2 * lv)),
  };
}

function doMission(id) {
  const base = MISSIONS.find((m) => m.id === id);
  if (!base) return;
  const m = scaleMission(base);
  fight({ ...m, power: calcHuntPower(), damage: 14, onWin: () => { state.missionsDone += 1; } });
}

function potionsToday() {
  return state.potion.day === new Date().toDateString() ? state.potion.count : 0;
}

function potionPrice() {
  return 50 * 2 ** potionsToday();
}

function buyPotion() {
  const count = potionsToday();
  const price = potionPrice();
  if (count >= 3 || state.gold < price || state.energy >= state.maxEnergy) return;
  state.gold -= price;
  state.potion = { day: new Date().toDateString(), count: count + 1 };
  addEnergy(40);
  addLog(`Bebeu um Elixir Revigorante: +40 de energia por ${price} M$.`);
  saveState();
  renderAll();
}

function renderMissions() {
  $('#missions-list').innerHTML = MISSIONS.map((base) => {
    const m = scaleMission(base);
    const chance = Math.round(calcWinChance(calcHuntPower(), m.diff) * 100);
    return `<div class="card">
      <div><span class="tier-badge">${m.tier}</span><h3>${m.name}</h3>
      <p>Chance: <strong>${chance}%</strong></p><small>${m.gold} M$ e ${m.xp} XP</small></div>
      <button class="btn btn-gold" data-mission="${m.id}" ${state.energy < m.cost ? 'disabled' : ''}>Cumprir (-${m.cost} EN)</button>
    </div>`;
  }).join('');
  const b = $('#btn-potion');
  b.textContent = potionsToday() >= 3 ? 'Elixires de hoje esgotados' : `Comprar elixir: +40 EN (${potionPrice()} M$)`;
  b.disabled = potionsToday() >= 3 || state.gold < potionPrice() || state.energy >= state.maxEnergy;
}