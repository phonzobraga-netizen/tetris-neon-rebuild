import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  movePiece,
  rotatePiece,
  hardDrop,
  holdCurrentPiece,
  projectGhostY,
} from "../src/tetrisEngine.js";

test("createInitialState sets baseline values", () => {
  const state = createInitialState(() => 0);
  assert.equal(state.board.length, 20);
  assert.equal(state.board[0].length, 10);
  assert.equal(state.level, 1);
  assert.equal(state.lines, 0);
  assert.equal(state.gameOver, false);
});

test("movePiece updates x when move is valid", () => {
  const state = createInitialState(() => 0.4);
  const moved = movePiece(state, 1, 0);
  assert.equal(moved.current.x, state.current.x + 1);
});

test("rotatePiece changes matrix orientation", () => {
  const state = createInitialState(() => 0.55);
  const rotated = rotatePiece(state, 1);
  assert.notDeepEqual(rotated.current.matrix, state.current.matrix);
});

test("projectGhostY lands piece at or below current y", () => {
  const state = createInitialState(() => 0.2);
  const ghostY = projectGhostY(state);
  assert.ok(ghostY >= state.current.y);
});

test("holdCurrentPiece swaps piece and blocks second hold before lock", () => {
  const state = createInitialState(() => 0.1);
  const held = holdCurrentPiece(state, () => 0.3);
  assert.ok(held.hold);
  assert.equal(held.canHold, false);

  const secondHold = holdCurrentPiece(held, () => 0.3);
  assert.deepEqual(secondHold, held);
});

test("hardDrop locks piece and may increase lines", () => {
  const state = createInitialState(() => 0.5);
  const dropped = hardDrop(state, () => 0.5);
  assert.ok(dropped.current !== state.current);
  assert.ok(dropped.lines >= 0);
});

test("hard drop can end game when spawn zone is blocked", () => {
  const state = createInitialState(() => 0);
  for (let x = 0; x < 9; x += 1) {
    state.board[0][x] = "Z";
  }

  const next = hardDrop(state, () => 0);
  assert.equal(next.gameOver, true);
});
