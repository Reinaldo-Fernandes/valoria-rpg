// Monta as peças novas do layout sem alterar as regras do jogo
(() => {
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
  // Usa assets/nome.jpg se o arquivo existir
  const useImage = (path, target) => {
    const img = new Image();
    img.onload = () => { target.style.backgroundImage = `url(${path})`; target.classList.add('has-image'); target.innerHTML = ''; target.style.filter = 'none'; target.style.backgroundSize = 'cover'; };
    img.src = path;
  };

  const avatar = make('div', 'avatar');
  document.querySelector('.brand').before(avatar);

  const names = { newspaper: 'A Crônica', missions: 'Contratos', hunts: 'Exploração', shop: 'Mercado', pastimes: 'Taberna', duels: 'Arena', training: 'Academia' };
  document.querySelectorAll('.nav-btn').forEach((b) => { if (names[b.dataset.tab]) b.textContent = names[b.dataset.tab]; });
  const mini = make('div', 'mini');
  document.querySelector('.sidebar').append(mini);

  const paper = document.querySelector('#tab-newspaper');
  paper.querySelector('.headline').before(paper.querySelector('.moving-photo'));
  paper.append(make('div', 'cta', '<button type="button" class="btn main" data-go="missions">Aceitar Missão Especial</button><button type="button" class="btn" data-go="hunts">Investigar Rumores</button>'));
  useImage('assets/cronica.jpg', paper.querySelector('.scene'));
  useImage('assets/avatar.jpg', avatar);

  // Topo: medalhão com nível, barras, gemas, XP em % e título
  const medal = make('div', 'medal', '<span class="lvl"></span>');
  avatar.before(medal);
  medal.prepend(avatar);
  const stats = document.querySelector('.hud-stats');
  const pill = (id) => document.querySelector(id).closest('.pill');
  [['#hud-energy', 'p-energy', '⚡'], ['#hud-hp', 'p-hp', '❤️'], ['#hud-gold', 'p-gold', '🪙'], ['#hud-xp', 'p-xp', 'XP'], ['#hud-level', 'p-hide'], ['#hud-protection', 'p-hide']].forEach(([id, cls, icon]) => {
    pill(id).classList.add(cls);
    if (icon) pill(id).dataset.icon = icon;
  });
  ['#hud-energy', '#hud-hp'].forEach((id) => pill(id).append(make('i', 'gauge', '<b></b>')));
  const gems = make('div', 'pill p-gems', '<span>Gemas</span><strong></strong>');
  gems.dataset.icon = '💎';
  pill('#hud-xp').before(gems);
  pill('#hud-xp').append(make('strong', 'pct'), make('i', 'gauge', '<b></b>'));
  document.querySelector('.topbar').append(make('div', 'game-title', 'RPG de Valoria'));

  // Arabescos prateados nos quatro cantos
  ['tl', 'tr', 'bl', 'br'].forEach((c) => document.body.append(make('div', `orn ${c}`)));

  // Minimapa
  const map = document.querySelector('.rail > div:last-child');
  map.className = 'minimap';
  map.innerHTML = '<div class="ring" role="img" aria-label="Mapa da Cidadela Central">🏰</div><h3>Cidadela Central</h3>';
  useImage('/assets/mapa.jpg', map.querySelector('.ring'));

  const rail = make('aside', 'rail', '<div><h3>📅 Evento Ativo</h3><p id="rail-event"></p><p id="rail-time"></p></div><div><h3>💬 Chat Global</h3><p>Em breve.</p></div><div><h3>🏰 Cidadela Central</h3><p>Mapa em breve.</p></div>');
  document.querySelector('.layout').append(rail);

  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) switchTab(go.dataset.go);
  });

  const bar = (value, max, color) => `<i><b style="width:${Math.min(100, (value / max) * 100)}%;background:${color}"></b></i>`;
  function refresh() {
    const fill = (sel, value, max) => { document.querySelector(`${sel} .gauge b`).style.width = `${Math.min(100, (value / max) * 100)}%`; };
    fill('.p-energy', state.energy, state.maxEnergy);
    fill('.p-hp', state.hp, state.maxHp);
    fill('.p-xp', state.xp, state.xpToNext);
    document.querySelector('.pct').textContent = `${Math.floor(Math.min(1, state.xp / state.xpToNext) * 100)}%`;
    document.querySelector('.lvl').textContent = `Nv. ${state.level}`;
    // 5 gemas por nível conquistado
    gems.querySelector('strong').textContent = (state.level - 1) * 5;
    if (!avatar.classList.contains('has-image')) avatar.textContent = state.name.charAt(0).toUpperCase();
    mini.innerHTML = `<strong>${esc(state.name)}</strong> · Nv. ${state.level}${bar(state.energy, state.maxEnergy, '#3f8f5a')}${bar(state.hp, state.maxHp, '#a82c3a')}${bar(state.xp, state.xpToNext, '#3d6fb0')}`;
    const end = new Date();
    end.setHours(24, 0, 0, 0);
    const left = Math.floor((end - Date.now()) / 60000);
    document.querySelector('#rail-event').textContent = todayEvent().name;
    document.querySelector('#rail-time').textContent = `Termina em ${Math.floor(left / 60)} h ${left % 60} min`;
  }
  refresh();
  setInterval(refresh, 1000);
})();