// Xadrez Arcano: regras pela biblioteca chess.js; você joga com as brancas
const CHESS_LEVELS = { 1: { name: 'Novato', prize: 30 }, 2: { name: 'Veterano', prize: 60 }, 3: { name: 'Grão-Mestre', prize: 120 } };
const PIECE = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const VALUE = { k: 0, q: 9, r: 5, b: 3.2, n: 3, p: 1 };
let chess = null;
let selected = null;

function loadChess() {
  if (!chess) chess = state.chessFen ? new Chess(state.chessFen) : new Chess();
}

function evaluate(game) {
  let score = 0;
  game.board().forEach((row, r) => row.forEach((p, c) => {
    if (!p) return;
    const center = p.type === 'k' ? 0 : (7 - Math.abs(3.5 - r) - Math.abs(3.5 - c)) * 0.04;
    score += (VALUE[p.type] + center) * (p.color === game.turn() ? 1 : -1);
  }));
  return score;
}

function search(game, depth, alpha, beta) {
  const moves = game.moves();
  if (!moves.length) return game.in_check() ? -1000 - depth : 0;
  if (!depth) return evaluate(game);
  moves.sort((a, b) => b.includes('x') - a.includes('x'));
  for (const m of moves) {
    game.move(m);
    const score = -search(game, depth - 1, -beta, -alpha);
    game.undo();
    if (score >= beta) return beta;
    alpha = Math.max(alpha, score);
  }
  return alpha;
}

function machineMove() {
  if (!chess || chess.game_over() || chess.turn() !== 'b') return;
  const level = state.chessLevel || 1;
  const moves = chess.moves().sort(() => Math.random() - 0.5);
  let best = moves[0];
  if (level > 1 || Math.random() > 0.4) {
    let bestScore = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const score = -search(chess, level - 1, -Infinity, -bestScore);
      chess.undo();
      if (score > bestScore) { bestScore = score; best = m; }
    }
  }
  chess.move(best);
  finishMove();
}

function finishMove() {
  state.chessFen = chess.fen();
  if (chess.game_over()) {
    const won = chess.in_checkmate() && chess.turn() === 'b';
    const today = new Date().toDateString();
    if (state.chessDay !== today) { state.chessDay = today; state.chessWins = 0; }
    if (won && state.chessWins < 3) {
      state.chessWins += 1;
      state.gold += CHESS_LEVELS[state.chessLevel || 1].prize;
    }
    addLog(`Xadrez Arcano: ${chessStatus()}`);
  }
  saveState();
  renderAll();
}

function chessStatus() {
  if (chess.in_checkmate()) return chess.turn() === 'b' ? 'xeque-mate, você venceu!' : 'xeque-mate, a máquina venceu.';
  if (chess.game_over()) return 'empate.';
  if (chess.turn() === 'b') return 'a máquina está pensando...';
  return chess.in_check() ? 'você está em xeque!' : 'sua vez.';
}

function renderChess() {
  const board = $('#chess-board');
  if (typeof Chess === 'undefined') {
    board.textContent = 'Não foi possível carregar o xadrez. Verifique a internet e recarregue.';
    return;
  }
  loadChess();
  const targets = selected ? chess.moves({ square: selected, verbose: true }).map((m) => m.to) : [];
  board.innerHTML = chess.board().map((row, r) => row.map((p, c) => {
    const sq = 'abcdefgh'[c] + (8 - r);
    const cls = [(r + c) % 2 ? 'dark' : 'light', sq === selected ? 'sel' : '', targets.includes(sq) ? 'target' : '', p ? p.color : ''].join(' ');
    return `<button type="button" class="${cls}" data-sq="${sq}" aria-label="${sq}">${p ? PIECE[p.type] + '\uFE0E' : ''}</button>`;
  }).join('')).join('');
  $('#chess-status').textContent = `${chessStatus()} Prêmio por vitória: ${CHESS_LEVELS[state.chessLevel || 1].prize} M$ (3 vitórias premiadas por dia).`;
  $('#chess-level').value = state.chessLevel || 1;
  if (chess.turn() === 'b' && !chess.game_over()) setTimeout(machineMove, 300);
}

function newChessGame() {
  chess = new Chess();
  selected = null;
  state.chessFen = chess.fen();
  state.chessLevel = Number($('#chess-level').value);
  saveState();
  renderAll();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#btn-chess-new')) return newChessGame();
  const cell = e.target.closest('[data-sq]');
  if (!cell || !chess || chess.turn() !== 'w' || chess.game_over()) return;
  const sq = cell.dataset.sq;
  if (selected && chess.move({ from: selected, to: sq, promotion: 'q' })) {
    selected = null;
    return finishMove();
  }
  selected = chess.get(sq)?.color === 'w' ? sq : null;
  renderChess();
});