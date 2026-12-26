const $ = (sel) => document.querySelector(sel);

function initSelectors() {
  const selectHouse = $('#select-house');
  selectHouse.innerHTML = HOUSES.map((h) => `<option value="${h}">${h}</option>`).join('');
  $('#input-name').value = state.name;
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

function renderHud() {
  $('#hud-name').textContent = state.name;
  $('#hud-house').textContent = state.house;
  $('#hud-level').textContent = `${state.level}/${MAX_LEVEL}`;
  $('#hud-energy').textContent = `${state.energy}/${state.maxEnergy}`;
  $('#hud-hp').textContent = `${state.hp}/${state.maxHp}`;
  $('#hud-gold').textContent = `${state.gold} M$`;
  $('#hud-xp').textContent = `${state.xp}/${state.xpToNext}`;
  $('#hud-protection').textContent = `${state.protectionDays}d`;
}

function renderTimer() {
  const left = Math.max(0, regenMs() - (Date.now() - state.energyAt));
  const s = Math.ceil(left / 1000);
  $('#hud-timer').textContent = state.energy >= state.maxEnergy
    ? 'cheia'
    : `+1 em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function renderNewspaper() {
  const [top, ...rest] = state.news;
  $('#headline').innerHTML = esc(top.text);
  $('#news-updates').innerHTML = rest
    .slice(0, 6)
    .map((n) => `<div class="news-item"><strong>${n.time}</strong> ${esc(n.text)}</div>`)
    .join('');
}

function renderProfile() {
  const prof = PROFESSIONS.find((p) => p.id === state.profession);
  $('#prof-name').textContent = state.name;
  $('#prof-house').textContent = state.house;
  $('#prof-title').textContent = state.title;
  $('#prof-profession').textContent = prof ? `${prof.name} (${prof.bonus})` : `Bloqueada (Nível ${MAX_LEVEL})`;
  $('#prof-patronus').textContent = state.spirit;
  $('#prof-duel-power').textContent = calcDuelPower();
  $('#prof-hunt-power').textContent = calcHuntPower();
  $('#prof-record').textContent =
    `Caçadas ${state.stats.huntWins}V/${state.stats.huntLosses}D · Duelos ${state.stats.duelWins}V/${state.stats.duelLosses}D`;

  const btn = $('#btn-heal');
  btn.textContent = `Curar na Enfermaria Real (${healCost()} M$)`;
  btn.disabled = state.hp >= state.maxHp || state.gold < healCost();

  $('#equipment-list').innerHTML = INITIAL_EQUIPMENT
    .map((eq) => `<div class="card"><strong>${eq.slot}</strong><span>${equippedItem(eq.slot)?.name || eq.item}</span></div>`)
    .join('');
}

function renderTraining() {
  $('#training-list').innerHTML = ATTRIBUTES.map((attr) => {
    const val = state.attributes[attr.key];
    const lessons = getLessonsPerPoint(val);
    return `
      <div class="card">
        <div>
          <span class="tier-badge">${attr.label}: ${val}</span>
          <p>${attr.extra}</p>
          <small>Progresso: ${state.progress[attr.key]}/${lessons} aula(s)</small>
        </div>
        <button class="btn btn-gold" data-train="${attr.key}" ${state.energy < COSTS.train ? 'disabled' : ''}>
          Treinar (-${COSTS.train} EN)
        </button>
        <button class="btn" data-study="${attr.key}" ${Date.now() - state.studyAt < STUDY_MS ? 'disabled' : ''}>Estudar (sem energia)</button>
      </div>
    `;
  }).join('');
}

// Aparência de cada criatura: emblema, cor da cena e descrição
const BESTIARY = {
  rat: { icon: '🐀', color: '#5b4a3a', lore: 'Roem pergaminhos nos porões da Academia.' },
  imp: { icon: '👺', color: '#2f5d46', lore: 'Esconde-se entre raízes e prega peças cruéis.' },
  wolf: { icon: '🐺', color: '#3d5066', lore: 'Só se vê seus olhos até ser tarde demais.' },
  golem: { icon: '🗿', color: '#55555e', lore: 'Desperta quando alguém toca as ruínas.' },
  guardian: { icon: '👁️', color: '#4a2150', lore: 'A última prova antes da sua Profissão.' },
};

function renderHunts() {
  const huntPower = calcHuntPower();
  $('#hunts-list').innerHTML = HUNTS.map((hunt, i) => {
    const beast = BESTIARY[hunt.id];
    const unlocked = state.level >= hunt.minLevel;
    const chance = Math.round(calcWinChance(huntPower, hunt.difficulty) * 100);
    const risk = chance >= 65 ? 'Favorável' : chance >= 45 ? 'Equilibrado' : 'Perigoso';
    return `
      <article class="beast ${unlocked ? '' : 'locked'}" style="--beast:${beast.color}">
        <div class="beast-art"><span aria-hidden="true">${unlocked ? beast.icon : '🔒'}</span></div>
        <div class="beast-body">
          <small>${hunt.tier}</small>
          <h3>${hunt.name}</h3>
          <p>${beast.lore}</p>
          <p class="skulls" aria-label="Perigo ${i + 1} de 5">${'◆'.repeat(i + 1)}${'◇'.repeat(4 - i)} <strong>${risk}</strong></p>
          <p class="loot">${hunt.gold} M$ · ${hunt.xp} XP</p>
          <button class="btn btn-gold" data-hunt="${hunt.id}" ${!unlocked || state.combat || state.energy < hunt.cost ? 'disabled' : ''}>
            ${unlocked ? `Caçar (-${hunt.cost} EN)` : `Requer nível ${hunt.minLevel}`}
          </button>
        </div>
      </article>`;
  }).join('');
}

function renderDuels() {
  const duelPower = calcDuelPower();
  $('#duels-list').innerHTML = DUEL_OPPONENTS.map((opp) => {
    const chance = Math.round(calcWinChance(duelPower, opp.power) * 100);
    return `
      <div class="card">
        <div>
          <span class="tier-badge">Poder ${opp.power}</span>
          <h3>${opp.name}</h3>
          <p>Chance de vitória: <strong>${chance}%</strong></p>
          <small>Prêmio: ${opp.gold} M$ · ${opp.xp} XP</small>
        </div>
        <button class="btn" data-duel="${opp.id}" ${state.energy < opp.cost ? 'disabled' : ''}>
          Duelar (-${opp.cost} EN)
        </button>
      </div>
    `;
  }).join('');
}

function renderLog() {
  $('#action-log').innerHTML = state.logs
    .map((l) => `<li><strong>[${l.time}]</strong> ${esc(l.text)}</li>`)
    .join('');
}

function openProfessionModal() {
  $('#profession-options').innerHTML = PROFESSIONS.map((p) => `
    <div class="card">
      <div>
        <h3>${p.name}</h3>
        <p>${p.bonus}</p>
      </div>
      <button class="btn btn-gold" data-prof="${p.id}">Escolher</button>
    </div>
  `).join('');
  $('#profession-modal').classList.remove('hidden');
}

function renderAll() {
  applyRegen();
  renderTimer();
  renderHud();
  renderDay();
  renderNewspaper();
  renderProfile();
  renderTraining();
  renderHunts();
  renderDuels();
  renderCombat();
  renderMissions();
  renderShop();
  renderPastimes();
  renderLog();
  $('#onboarding-modal').classList.toggle('hidden', state.onboarded);
  if (state.level >= MAX_LEVEL && !state.profession) {
    openProfessionModal();
  }
}

document.addEventListener('click', (e) => {
  const nav = e.target.closest('.nav-btn');
  if (nav) return switchTab(nav.dataset.tab);

  const trainBtn = e.target.closest('[data-train]');
  if (trainBtn) return trainAttribute(trainBtn.dataset.train);

  const huntBtn = e.target.closest('[data-hunt]');
  if (huntBtn) return startCombat(huntBtn.dataset.hunt);

  const duelBtn = e.target.closest('[data-duel]');
  if (duelBtn) return doDuel(duelBtn.dataset.duel);

  const missionBtn = e.target.closest('[data-mission]');
  if (missionBtn) return doMission(missionBtn.dataset.mission);

  if (e.target.closest('#btn-potion')) return buyPotion();

  const buyBtn = e.target.closest('[data-buy]');
  if (buyBtn) return buyItem(buyBtn.dataset.buy);

  const vial = e.target.closest('[data-vial]');
  if (vial) return playVials(Number(vial.dataset.vial));

  const studyBtn = e.target.closest('[data-study]');
  if (studyBtn) return study(studyBtn.dataset.study);

  const profBtn = e.target.closest('[data-prof]');
  if (profBtn) {
    chooseProfession(profBtn.dataset.prof);
    $('#profession-modal').classList.add('hidden');
  }
});

$('#btn-start-game').addEventListener('click', () => {
  completeOnboarding($('#input-name').value, $('#select-house').value);
});

$('#btn-refill-test').addEventListener('click', () => refillEnergyForTest(30));
$('#btn-reset').addEventListener('click', () => {
  if (confirm('Apagar todo o progresso?')) resetGame();
});
$('#btn-heal').addEventListener('click', heal);

initSelectors();
renderAll();