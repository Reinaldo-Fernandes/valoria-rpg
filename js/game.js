let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return { ...createInitialState(), ...JSON.parse(raw) };
  } catch {
    return createInitialState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function esc(t) {
  return String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function applyRegen() {
  const ticks = Math.floor((Date.now() - state.energyAt) / regenMs());
  const days = Math.max(0, 3 - Math.floor((Date.now() - state.createdAt) / 86400000));
  const changed = ticks > 0 || days !== state.protectionDays;
  state.protectionDays = days;
  state.maxHp = 100 + (state.attributes.resistance - 10) * 2;
  if (ticks > 0) {
    state.energy = Math.min(state.maxEnergy, state.energy + ticks);
    state.hp = Math.min(state.maxHp, state.hp + ticks * 5);
    state.energyAt += ticks * regenMs();
  }
  return changed;
}

function spend(cost, needsHealth) {
  applyRegen();
  let problem = '';
  if (state.combat) problem = 'Termine o combate em Caçadas primeiro.';
  else if (state.energy < cost) problem = `Energia insuficiente: precisa de ${cost}.`;
  else if (needsHealth && state.hp < 20) problem = 'Vida baixa demais. Vá à Enfermaria Real no Perfil.';
  if (problem) {
    addLog(problem);
    saveState();
    renderAll();
    return false;
  }
  if (state.energy >= state.maxEnergy) state.energyAt = Date.now();
  state.energy -= cost;
  return true;
}

function healCost() {
  return Math.max(10, 40 - (state.attributes.charisma - 10));
}

function heal() {
  if (state.combat || state.hp >= state.maxHp || state.gold < healCost()) return;
  state.gold -= healCost();
  state.hp = state.maxHp;
  addLog('A Enfermaria Real restaurou sua vida.');
  saveState();
  renderAll();
}

function addLog(text) {
  state.logs.unshift({ time: nowStamp(), text });
  state.logs = state.logs.slice(0, 40);
}

function addNews(text) {
  state.news.unshift({ time: nowStamp(), text });
  state.news = state.news.slice(0, 15);
}

function getProfessionBonus() {
  return PROFESSIONS.find((p) => p.id === state.profession) || {
    duelMult: 1,
    huntMult: 1,
    goldMult: 1,
  };
}

function calcDuelPower() {
  const a = totalAttributes();
  const base = a.power * 0.4 + a.intelligence * 0.3 + a.resistance * 0.2 + a.charisma * 0.1;
  return +(base * getProfessionBonus().duelMult * powerMult('duel')).toFixed(1);
}

function calcHuntPower() {
  const a = totalAttributes();
  const base = a.power * 0.2 + a.intelligence * 0.4 + a.resistance * 0.3 + a.charisma * 0.1;
  return +(base * getProfessionBonus().huntMult * powerMult('hunt')).toFixed(1);
}

function calcWinChance(powerA, powerB) {
  const a2 = powerA * powerA;
  const b2 = powerB * powerB;
  const raw = a2 / (a2 + b2);
  return Math.min(0.95, Math.max(0.05, raw));
}

function getLessonsPerPoint(value) {
  if (value >= 100) return 3;
  if (value >= 50) return 2;
  return 1;
}

function grantXp(amount) {
  state.xp += amount;
  while (state.xp >= state.xpToNext && state.level < MAX_LEVEL) {
    state.xp -= state.xpToNext;
    state.level += 1;
    state.xpToNext = Math.round(state.xpToNext * 1.35);
    state.title = state.level >= MAX_LEVEL ? 'Formando' : `Aprendiz ${state.level}`;
    const msg = `Subiu para o Nível ${state.level}! Novas caçadas podem estar disponíveis.`;
    addLog(msg);
    addNews(msg);
  }
  if (state.level >= MAX_LEVEL) {
    state.xp = Math.min(state.xp, state.xpToNext);
    if (!state.profession && typeof openProfessionModal === 'function') {
      openProfessionModal();
    }
  }
}

function completeOnboarding(name, house) {
  state.name = (name || 'Arthur Pendelton').trim();
  state.house = house || HOUSES[0];
  state.onboarded = true;
  state.createdAt = state.energyAt = Date.now();
  addLog(`${state.name} entrou na ${state.house} e abriu A Crônica de Valoria.`);
  saveState();
  renderAll();
}

function trainAttribute(key) {
  const attr = ATTRIBUTES.find((x) => x.key === key);
  if (!attr || !spend(COSTS.train)) return;

  addLesson(attr);
  grantXp(15);
  saveState();
  renderAll();
}

function fight({ name, cost, power, diff, gold, xp, damage, onWin, onLose }) {
  if (!spend(cost, true)) return;
  if (state.buff && --state.buff.left <= 0) state.buff = null;
  const chance = calcWinChance(power, diff);
  if (Math.random() < chance) {
    const reward = Math.round(gold * getProfessionBonus().goldMult * goldMultFor(chance));
    state.gold += reward;
    onWin();
    addLog(`Vitória: ${name}. +${reward} M$ e +${xp} XP.`);
    grantXp(xp);
  } else {
    state.hp = Math.max(1, state.hp - Math.round(damage * stance().damage));
    addLog(`Falhou: ${name}. Vida em ${state.hp}/${state.maxHp}.`);
    if (onLose) onLose();
    grantXp(5);
  }
  saveState();
  renderAll();
}

function doDuel(opponentId) {
  const o = DUEL_OPPONENTS.find((x) => x.id === opponentId);
  if (!o) return;
  fight({
    ...o,
    power: calcDuelPower(),
    diff: o.power,
    damage: 18,
    onLose: () => { state.stats.duelLosses += 1; },
    onWin: () => {
      state.stats.duelWins += 1;
      addNews(`Escândalo na Arena de Duelos: ${state.name} supera ${o.name}!`);
    },
  });
}

function regenMs() {
  return REGEN_INTERVAL_MS * (equippedItem('Traje')?.regen || 1);
}

function study(key) {
  const attr = ATTRIBUTES.find((x) => x.key === key);
  if (!attr || Date.now() - state.studyAt < STUDY_MS) return;
  state.studyAt = Date.now();
  addLesson(attr);
  saveState();
  renderAll();
}

function addLesson(attr) {
  const needed = getLessonsPerPoint(state.attributes[attr.key]);
  state.progress[attr.key] += 1;
  if (state.progress[attr.key] >= needed) {
    state.progress[attr.key] = 0;
    state.attributes[attr.key] += 1;
    addLog(`${attr.label} subiu para ${state.attributes[attr.key]}.`);
  } else {
    addLog(`Aula de ${attr.label}: ${state.progress[attr.key]}/${needed}.`);
  }
}

function addEnergy(amount) {
  state.energy = Math.min(state.maxEnergy, state.energy + amount);
}

function chooseProfession(profId) {
  const prof = PROFESSIONS.find((p) => p.id === profId);
  if (!prof) return;
  state.profession = prof.id;
  const msg = `${state.name} escolheu a profissão de ${prof.name} (${prof.bonus})!`;
  addLog(msg);
  addNews(msg);
  saveState();
  renderAll();
}

function refillEnergyForTest(amount = 30) {
  addEnergy(amount);
  addLog(`Teste: +${amount} de energia recuperada.`);
  saveState();
  renderAll();
}

function resetGame() {
  if (stopSkyRace) { stopSkyRace(); stopSkyRace = null; }
  localStorage.removeItem(STORAGE_KEY);
  chess = null;
  selected = null;
  state = createInitialState();
  renderAll();
}

setInterval(() => {
  if (!state.onboarded) return;
  if (applyRegen()) {
    saveState();
    renderAll();
  }
  renderTimer();
  if (state.studyAt && Date.now() - state.studyAt >= STUDY_MS) {
    state.studyAt = 0;
    renderAll();
  }
}, 1000);