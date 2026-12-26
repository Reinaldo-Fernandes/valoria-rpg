// Passatempos: Corrida nos Céus (o xadrez fica em xadrez.js)
let stopSkyRace = null;

function startSkyRaceGame(canvas, onFinish) {
  const ctx = canvas.getContext('2d');
  const lanes = [canvas.width * 0.22, canvas.width * 0.5, canvas.width * 0.78];
  let playerLane = 1;
  let score = 0;
  let lives = 3;
  let timeLeft = 30;
  let speed = 3.2;
  let items = [];
  let spawnTimer = 0;
  let lastTime = performance.now();
  let rafId = null;

  function moveLane(delta) {
    playerLane = Math.max(0, Math.min(2, playerLane + delta));
  }

  function onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') moveLane(-1);
    if (e.key === 'ArrowRight' || e.key === 'd') moveLane(1);
  }

  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    moveLane(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
  }

  function spawnItem() {
    const lane = Math.floor(Math.random() * 3);
    const roll = Math.random();
    const type = roll < 0.50 ? 'ring' : roll < 0.82 ? 'hazard' : 'gem';
    items.push({ lane, y: -24, type });
  }

  function step(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (canvas.offsetParent === null) {
      rafId = requestAnimationFrame(step);
      return;
    }
    timeLeft -= dt;
    speed += dt * 0.14;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnItem();
      spawnTimer = Math.max(0.38, 0.9 - (speed - 3.2) * 0.12);
    }

    const playerY = canvas.height - 46;
    items.forEach((it) => (it.y += speed * dt * 60));

    items = items.filter((it) => {
      if (it.lane === playerLane && Math.abs(it.y - playerY) < 26) {
        if (it.type === 'ring') timeLeft = Math.min(45, timeLeft + 2);
        if (it.type === 'gem') score += 50;
        if (it.type === 'hazard') lives -= 1;
        return false;
      }
      return it.y < canvas.height + 30;
    });

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.25)';
    lanes.forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    });

    items.forEach((it) => {
      ctx.beginPath();
      ctx.arc(lanes[it.lane], it.y, it.type === 'gem' ? 10 : 16, 0, Math.PI * 2);
      ctx.fillStyle = it.type === 'hazard' ? '#7A1F2B' : it.type === 'gem' ? '#FFD700' : '#2F5D46';
      ctx.fill();
    });

    ctx.fillStyle = '#C9A227';
    ctx.fillRect(lanes[playerLane] - 18, playerY - 12, 36, 24);

    ctx.fillStyle = '#F5ECD7';
    ctx.font = '16px Cinzel, serif';
    ctx.fillText(`Pontos: ${score}  Vidas: ${lives}  Tempo: ${Math.max(0, Math.ceil(timeLeft))}s`, 12, 24);

    if (lives <= 0 || timeLeft <= 0) {
      cleanup();
      onFinish(score);
      return;
    }
    rafId = requestAnimationFrame(step);
  }

  function cleanup() {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  rafId = requestAnimationFrame(step);
  return cleanup;
}

function pastimesToday() {
  return state.pastime.day === new Date().toDateString() ? state.pastime.count : 0;
}

function playSkyRace() {
  if (stopSkyRace) return;
  stopSkyRace = startSkyRaceGame($('#quidditch-canvas'), (score) => {
    stopSkyRace = null;
    const count = pastimesToday();
    const prize = count < 5 ? Math.min(40, Math.floor(score / 10)) : 0;
    state.pastime = { day: new Date().toDateString(), count: count + 1 };
    state.gold += prize;
    addLog(`Corrida nos Céus: ${score} pontos, +${prize} M$.`);
    saveState();
    renderAll();
  });
  renderAll();
}

function renderPastimes() {
  renderChess();
  const b = $('#btn-quidditch');
  b.disabled = Boolean(stopSkyRace);
  b.textContent = stopSkyRace ? 'Partida em andamento' : 'Jogar Corrida nos Céus';
  $('#quidditch-info').textContent = `Aro verde dá +2s, gema dourada dá 50 pontos, desvie dos vermelhos. Use as setas, A e D, ou toque nos lados. Partidas premiadas hoje: ${Math.min(5, pastimesToday())}/5.`;
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#btn-quidditch')) playSkyRace();
});