import {
  createInitialState,
  movePiece,
  rotatePiece,
  tick,
  hardDrop,
  holdCurrentPiece,
  projectGhostY,
} from "./src/tetrisEngine.js";

const CELL = 42;
const COLORS = {
  I: "#4de2ff",
  O: "#ffd84d",
  T: "#c982ff",
  S: "#69f59e",
  Z: "#ff6e8e",
  J: "#6ea1ff",
  L: "#ffb25a",
};

const elements = {
  canvas: document.getElementById("board"),
  overlay: document.getElementById("overlay"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  restartBtn: document.getElementById("restartBtn"),
  score: document.getElementById("score"),
  lines: document.getElementById("lines"),
  level: document.getElementById("level"),
  hold: document.getElementById("hold"),
  next: document.getElementById("next"),
};

const context = elements.canvas.getContext("2d");

const appState = {
  game: createInitialState(),
  running: false,
  paused: false,
  lastFrameAt: 0,
  dropAccumulator: 0,
  softDropHeld: false,
};

const MOVEMENT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);
const HARD_DROP_KEYS = new Set([" ", "Spacebar"]);
const HOLD_KEYS = new Set(["c", "C"]);
const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

function isShortcutModifierPressed(event) {
  return event.ctrlKey || event.metaKey || event.altKey;
}

function isGameControlKey(event) {
  return (
    MOVEMENT_KEYS.has(event.key) ||
    HARD_DROP_KEYS.has(event.key) ||
    event.code === "Space" ||
    HOLD_KEYS.has(event.key) ||
    event.code === "KeyC"
  );
}

function isEditableTarget(target) {
  return target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null;
}

function setOverlayVisible(isVisible) {
  elements.overlay.hidden = !isVisible;
}

function resetGame() {
  appState.game = createInitialState();
  appState.lastFrameAt = 0;
  appState.dropAccumulator = 0;
  appState.softDropHeld = false;
  setOverlayVisible(false);
  syncStats();
  draw();
}

function drawCell(x, y, color, alpha = 1) {
  context.fillStyle = color;
  context.globalAlpha = alpha;
  context.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  context.globalAlpha = 1;
}

function drawPiece(piece, yOverride = piece.y, alpha = 1) {
  for (let y = 0; y < piece.matrix.length; y += 1) {
    for (let x = 0; x < piece.matrix[y].length; x += 1) {
      if (!piece.matrix[y][x]) continue;
      const boardX = piece.x + x;
      const boardY = yOverride + y;
      if (boardY < 0) continue;
      drawCell(boardX, boardY, COLORS[piece.type], alpha);
    }
  }
}

function drawBoard() {
  context.fillStyle = "#10162b";
  context.fillRect(0, 0, elements.canvas.width, elements.canvas.height);

  for (let y = 0; y < appState.game.board.length; y += 1) {
    for (let x = 0; x < appState.game.board[y].length; x += 1) {
      const cell = appState.game.board[y][x];
      if (!cell) {
        context.strokeStyle = "rgba(255,255,255,0.08)";
        context.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
        continue;
      }
      drawCell(x, y, COLORS[cell]);
    }
  }

  const ghostY = projectGhostY(appState.game);
  drawPiece(appState.game.current, ghostY, 0.24);
  drawPiece(appState.game.current);
}

function syncStats() {
  elements.score.textContent = String(appState.game.score);
  elements.lines.textContent = String(appState.game.lines);
  elements.level.textContent = String(appState.game.level);
  elements.hold.textContent = appState.game.hold ?? "-";
  elements.next.textContent = appState.game.nextQueue[0] ?? "-";
}

function draw() {
  drawBoard();
  syncStats();

  if (appState.game.gameOver) {
    setOverlayVisible(true);
    appState.running = false;
    appState.paused = false;
    elements.startBtn.disabled = false;
    elements.pauseBtn.disabled = true;
  }
}

function startRun() {
  if (appState.game.gameOver) {
    resetGame();
  }

  appState.running = true;
  appState.paused = false;
  appState.lastFrameAt = 0;
  setOverlayVisible(false);
  elements.startBtn.disabled = true;
  elements.pauseBtn.disabled = false;
}

function togglePause() {
  if (!appState.running) {
    return;
  }

  appState.paused = !appState.paused;
  elements.pauseBtn.textContent = appState.paused ? "Resume" : "Pause";
}

function handleAction(action) {
  if (!appState.running || appState.paused || appState.game.gameOver) {
    return;
  }

  if (action === "left") appState.game = movePiece(appState.game, -1, 0);
  if (action === "right") appState.game = movePiece(appState.game, 1, 0);
  if (action === "rotate") appState.game = rotatePiece(appState.game, 1);
  if (action === "hard-drop") appState.game = hardDrop(appState.game);
  if (action === "hold") appState.game = holdCurrentPiece(appState.game);

  draw();
}

function animate(timestamp) {
  if (!appState.lastFrameAt) {
    appState.lastFrameAt = timestamp;
  }

  const dt = Math.min(timestamp - appState.lastFrameAt, 100);
  appState.lastFrameAt = timestamp;

  if (appState.running && !appState.paused && !appState.game.gameOver) {
    appState.dropAccumulator += dt;

    const dropEvery = appState.softDropHeld
      ? Math.max(35, appState.game.dropIntervalMs * 0.08)
      : appState.game.dropIntervalMs;

    while (appState.dropAccumulator >= dropEvery) {
      appState.dropAccumulator -= dropEvery;
      appState.game = tick(appState.game);
    }

    draw();
  }

  requestAnimationFrame(animate);
}

elements.startBtn.addEventListener("click", startRun);
elements.pauseBtn.addEventListener("click", togglePause);
elements.restartBtn.addEventListener("click", () => {
  resetGame();
  startRun();
});

document.addEventListener("keydown", (event) => {
  if (isShortcutModifierPressed(event) || isEditableTarget(event.target) || !isGameControlKey(event)) {
    return;
  }

  event.preventDefault();

  if (event.key === "ArrowLeft") handleAction("left");
  if (event.key === "ArrowRight") handleAction("right");
  if (event.key === "ArrowUp") handleAction("rotate");
  if (HARD_DROP_KEYS.has(event.key) || event.code === "Space") handleAction("hard-drop");
  if (HOLD_KEYS.has(event.key) || event.code === "KeyC") handleAction("hold");
  if (event.key === "ArrowDown") appState.softDropHeld = true;
});

document.addEventListener("keyup", (event) => {
  if (isShortcutModifierPressed(event) || isEditableTarget(event.target)) {
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    appState.softDropHeld = false;
  }
});

resetGame();
requestAnimationFrame(animate);
