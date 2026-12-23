import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BLACK, WHITE, initialBoard, legalMoves, flipsFor, applyMove,
  score, isGameOver, winner, createGame, playMove, undo, notation,
} from "../src/engine.js";

const empty = () => Array.from({ length: 8 }, () => Array(8).fill(null));

test("initial board and Black's four opening moves", () => {
  const b = initialBoard();
  assert.deepEqual(score(b), { black: 2, white: 2 });
  const moves = legalMoves(b, BLACK).map((m) => notation(m.r, m.c)).sort();
  assert.deepEqual(moves, ["c4", "d3", "e6", "f5"]);
  assert.equal(legalMoves(b, WHITE).length, 4);
});

test("opening move flips exactly one disc and passes turn", () => {
  const res = applyMove(initialBoard(), 2, 3, BLACK); // d3
  assert.equal(res.flipped.length, 1);
  assert.deepEqual(score(res.board), { black: 4, white: 1 });
  assert.equal(res.next, WHITE);
  assert.equal(res.passed, false);
  assert.equal(res.over, false);
});

test("illegal moves rejected: occupied, no flip, off board", () => {
  const b = initialBoard();
  assert.equal(applyMove(b, 3, 3, BLACK), null);
  assert.equal(applyMove(b, 0, 0, BLACK), null);
  assert.equal(applyMove(b, -1, 3, BLACK), null);
  assert.deepEqual(flipsFor(b, 3, 3, BLACK), []);
});

test("flips in all eight directions at once", () => {
  const b = empty();
  // Black anchors around a white ring centered on d4 (3,3)
  for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
    b[3 + dr][3 + dc] = WHITE;
    b[3 + dr * 2][3 + dc * 2] = BLACK;
  }
  assert.equal(flipsFor(b, 3, 3, BLACK).length, 8);
  const res = applyMove(b, 3, 3, BLACK);
  assert.deepEqual(score(res.board), { black: 17, white: 0 });
});

test("long line flips fully; line ending in empty does not flip", () => {
  const b = empty();
  b[0][0] = BLACK;
  for (let c = 1; c <= 6; c++) b[0][c] = WHITE;
  assert.equal(flipsFor(b, 0, 7, BLACK).length, 6);
  const b2 = empty();
  b2[0][1] = WHITE; b2[0][2] = WHITE; // no black anchor
  assert.deepEqual(flipsFor(b2, 0, 0, BLACK), []);
});

test("pass: opponent with no move is skipped, same color plays again", () => {
  // Real endgame position: White plays d2, Black then has no legal move.
  const B = BLACK, W = WHITE, _ = null;
  const b = [
    [B,W,W,W,W,W,W,W],
    [B,B,W,_,W,W,W,W],
    [B,B,B,W,B,W,W,W],
    [B,B,B,B,B,B,W,W],
    [B,W,B,B,W,W,W,W],
    [B,W,B,B,W,W,W,W],
    [B,B,B,B,B,B,B,W],
    [B,B,B,B,_,B,_,W],
  ];
  const res = applyMove(b, 1, 3, WHITE);
  assert.equal(res.passed, true);
  assert.equal(res.over, false);
  assert.equal(res.next, WHITE);
  assert.equal(legalMoves(res.board, BLACK).length, 0);
  assert.ok(legalMoves(res.board, WHITE).length > 0);
});

test("game end and winner, including draw", () => {
  const b = empty();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r][c] = c < 4 ? BLACK : WHITE;
  assert.equal(isGameOver(b), true);
  assert.equal(winner(b), "draw");
  b[0][7] = BLACK;
  assert.equal(winner(b), BLACK);
  assert.equal(winner(initialBoard()), null);
});

test("full random game terminates with consistent score", () => {
  let s = createGame();
  let guard = 0;
  while (!s.over && guard++ < 200) {
    const moves = legalMoves(s.board, s.turn);
    assert.ok(moves.length > 0, "turn player always has a move or game over");
    s = playMove(s, moves[0].r, moves[0].c);
  }
  assert.equal(s.over, true);
  const sc = score(s.board);
  assert.ok(sc.black + sc.white <= 64);
  assert.equal(s.winner, sc.black > sc.white ? BLACK : sc.white > sc.black ? WHITE : "draw");
});

test("history records moves and passes; undo replays correctly", () => {
  let s = createGame();
  s = playMove(s, 2, 3);
  s = playMove(s, 2, 2);
  assert.equal(s.history.length, 2);
  assert.equal(s.history[0].notation, "d3");
  const before = JSON.stringify(s.board);
  const u = undo(s);
  assert.equal(u.history.length, 1);
  assert.equal(u.turn, WHITE);
  assert.deepEqual(score(u.board), { black: 4, white: 1 });
  const u2 = undo(u);
  assert.deepEqual(u2.board, initialBoard());
  assert.equal(undo(u2).history.length, 0);
  assert.notEqual(JSON.stringify(u.board), before);
});

test("applyMove does not mutate the input board", () => {
  const b = initialBoard();
  const snapshot = JSON.stringify(b);
  applyMove(b, 2, 3, BLACK);
  assert.equal(JSON.stringify(b), snapshot);
});
