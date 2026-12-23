// Reversi engine — pure functions, no DOM. AI-ready: a future opponent
// only needs legalMoves + applyMove to search the game tree.
export const BLACK = "black";
export const WHITE = "white";
export const SIZE = 8;
const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

export const opponent = (color) => (color === BLACK ? WHITE : BLACK);
const inBoard = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;

export function initialBoard() {
  const b = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  b[3][3] = WHITE; b[3][4] = BLACK;
  b[4][3] = BLACK; b[4][4] = WHITE;
  return b;
}

// Discs that would flip if `color` plays at (r,c); [] if illegal.
export function flipsFor(board, r, c, color) {
  if (!inBoard(r, c) || board[r][c]) return [];
  const foe = opponent(color);
  const flipped = [];
  for (const [dr, dc] of DIRS) {
    const line = [];
    let nr = r + dr, nc = c + dc;
    while (inBoard(nr, nc) && board[nr][nc] === foe) {
      line.push([nr, nc]); nr += dr; nc += dc;
    }
    if (line.length && inBoard(nr, nc) && board[nr][nc] === color) flipped.push(...line);
  }
  return flipped;
}

export function legalMoves(board, color) {
  const moves = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const flips = flipsFor(board, r, c, color);
      if (flips.length) moves.push({ r, c, flips });
    }
  return moves;
}

export function score(board) {
  let black = 0, white = 0;
  for (const row of board) for (const cell of row) {
    if (cell === BLACK) black++;
    else if (cell === WHITE) white++;
  }
  return { black, white };
}

export function isGameOver(board) {
  return legalMoves(board, BLACK).length === 0 && legalMoves(board, WHITE).length === 0;
}

export function winner(board) {
  if (!isGameOver(board)) return null;
  const { black, white } = score(board);
  return black > white ? BLACK : white > black ? WHITE : "draw";
}

// Apply a move immutably. Returns null if illegal.
// Result: { board, flipped, next, passed, over, winner, scores }
// `passed` true when the opponent had no move and the same color plays again.
export function applyMove(board, r, c, color) {
  const flipped = flipsFor(board, r, c, color);
  if (!flipped.length) return null;
  const next = board.map((row) => row.slice());
  next[r][c] = color;
  for (const [fr, fc] of flipped) next[fr][fc] = color;
  const foe = opponent(color);
  const foeMoves = legalMoves(next, foe).length;
  const ownMoves = foeMoves ? 0 : legalMoves(next, color).length;
  const over = foeMoves === 0 && ownMoves === 0;
  return {
    board: next,
    flipped,
    next: over ? null : foeMoves ? foe : color,
    passed: !over && foeMoves === 0,
    over,
    winner: over ? winner(next) : null,
    scores: score(next),
  };
}

export const notation = (r, c) => "abcdefgh"[c] + (r + 1);

// --- Game state with history (undo) ---
export function createGame() {
  return { board: initialBoard(), turn: BLACK, history: [], over: false, winner: null, lastMove: null };
}

// Returns new state, or null if illegal. Passes are recorded in history.
export function playMove(state, r, c) {
  if (state.over) return null;
  const res = applyMove(state.board, r, c, state.turn);
  if (!res) return null;
  const history = [...state.history, { color: state.turn, r, c, notation: notation(r, c), flipped: res.flipped }];
  if (res.passed) history.push({ color: opponent(state.turn), pass: true, notation: "pass" });
  return {
    board: res.board,
    turn: res.next,
    history,
    over: res.over,
    winner: res.winner,
    lastMove: { r, c, flipped: res.flipped },
  };
}

// Undo one placed move (and its trailing pass, if any) by replaying history.
export function undo(state) {
  const moves = state.history.filter((h) => !h.pass);
  if (!moves.length) return state;
  let s = createGame();
  for (const m of moves.slice(0, -1)) s = playMove(s, m.r, m.c);
  return s;
}
