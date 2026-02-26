const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

export const PIECES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

export const PIECE_TYPES = Object.keys(PIECES);

function emptyBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(0));
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function randomPieceType(randomFn = Math.random) {
  return PIECE_TYPES[Math.floor(randomFn() * PIECE_TYPES.length)];
}

function rotateMatrix(matrix, direction) {
  const sizeY = matrix.length;
  const sizeX = matrix[0].length;
  const rotated = Array.from({ length: sizeX }, () => Array(sizeY).fill(0));

  for (let y = 0; y < sizeY; y += 1) {
    for (let x = 0; x < sizeX; x += 1) {
      if (direction > 0) {
        rotated[x][sizeY - 1 - y] = matrix[y][x];
      } else {
        rotated[sizeX - 1 - x][y] = matrix[y][x];
      }
    }
  }

  return rotated;
}

function collides(board, matrix, x, y) {
  for (let py = 0; py < matrix.length; py += 1) {
    for (let px = 0; px < matrix[py].length; px += 1) {
      if (!matrix[py][px]) continue;

      const boardX = x + px;
      const boardY = y + py;

      if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) {
        return true;
      }

      if (boardY >= 0 && board[boardY][boardX]) {
        return true;
      }
    }
  }

  return false;
}

function mergePiece(board, piece) {
  const next = cloneBoard(board);

  for (let py = 0; py < piece.matrix.length; py += 1) {
    for (let px = 0; px < piece.matrix[py].length; px += 1) {
      if (!piece.matrix[py][px]) continue;
      const x = piece.x + px;
      const y = piece.y + py;
      if (y >= 0) next[y][x] = piece.type;
    }
  }

  return next;
}

function clearLines(board) {
  const remaining = board.filter((row) => row.some((cell) => cell === 0));
  const cleared = BOARD_HEIGHT - remaining.length;

  while (remaining.length < BOARD_HEIGHT) {
    remaining.unshift(Array(BOARD_WIDTH).fill(0));
  }

  return { board: remaining, cleared };
}

function createPiece(type) {
  const matrix = PIECES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((BOARD_WIDTH - matrix[0].length) / 2),
    y: -1,
  };
}

function scoreForLines(cleared, level) {
  const table = { 0: 0, 1: 100, 2: 300, 3: 500, 4: 800 };
  return (table[cleared] ?? 0) * level;
}

function cloneState(state) {
  return {
    ...state,
    board: cloneBoard(state.board),
    current: { ...state.current, matrix: state.current.matrix.map((row) => [...row]) },
    nextQueue: [...state.nextQueue],
  };
}

function pullNextPiece(state, randomFn = Math.random) {
  const nextQueue = [...state.nextQueue];
  const nextType = nextQueue.shift() ?? randomPieceType(randomFn);
  nextQueue.push(randomPieceType(randomFn));

  return {
    piece: createPiece(nextType),
    nextQueue,
  };
}

export function createInitialState(randomFn = Math.random) {
  const nextQueue = [randomPieceType(randomFn), randomPieceType(randomFn), randomPieceType(randomFn)];
  const piece = createPiece(nextQueue.shift());
  nextQueue.push(randomPieceType(randomFn));

  return {
    board: emptyBoard(),
    current: piece,
    nextQueue,
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    dropIntervalMs: 700,
    gameOver: false,
  };
}

export function projectGhostY(state) {
  let y = state.current.y;
  while (!collides(state.board, state.current.matrix, state.current.x, y + 1)) {
    y += 1;
  }
  return y;
}

export function movePiece(state, dx, dy) {
  if (state.gameOver) return state;

  const next = cloneState(state);
  const candidateX = next.current.x + dx;
  const candidateY = next.current.y + dy;

  if (collides(next.board, next.current.matrix, candidateX, candidateY)) {
    return state;
  }

  next.current.x = candidateX;
  next.current.y = candidateY;
  return next;
}

export function rotatePiece(state, direction = 1) {
  if (state.gameOver) return state;

  const next = cloneState(state);
  const rotated = rotateMatrix(next.current.matrix, direction);

  const kickOffsets = [0, -1, 1, -2, 2];
  for (const kick of kickOffsets) {
    const candidateX = next.current.x + kick;
    if (!collides(next.board, rotated, candidateX, next.current.y)) {
      next.current.matrix = rotated;
      next.current.x = candidateX;
      return next;
    }
  }

  return state;
}

function lockCurrentPiece(state, randomFn = Math.random) {
  const mergedBoard = mergePiece(state.board, state.current);
  const { board: clearedBoard, cleared } = clearLines(mergedBoard);

  const next = {
    ...state,
    board: clearedBoard,
    lines: state.lines + cleared,
    score: state.score + scoreForLines(cleared, state.level),
    canHold: true,
  };

  next.level = 1 + Math.floor(next.lines / 10);
  next.dropIntervalMs = Math.max(110, 700 - (next.level - 1) * 45);

  const pulled = pullNextPiece(next, randomFn);
  next.current = pulled.piece;
  next.nextQueue = pulled.nextQueue;

  if (collides(next.board, next.current.matrix, next.current.x, next.current.y)) {
    next.gameOver = true;
  }

  return next;
}

export function tick(state, randomFn = Math.random) {
  if (state.gameOver) return state;

  if (!collides(state.board, state.current.matrix, state.current.x, state.current.y + 1)) {
    const next = cloneState(state);
    next.current.y += 1;
    return next;
  }

  return lockCurrentPiece(state, randomFn);
}

export function hardDrop(state, randomFn = Math.random) {
  if (state.gameOver) return state;

  const next = cloneState(state);
  next.current.y = projectGhostY(next);
  return lockCurrentPiece(next, randomFn);
}

export function holdCurrentPiece(state, randomFn = Math.random) {
  if (state.gameOver || !state.canHold) {
    return state;
  }

  const next = cloneState(state);
  const currentType = next.current.type;

  if (!next.hold) {
    next.hold = currentType;
    const pulled = pullNextPiece(next, randomFn);
    next.current = pulled.piece;
    next.nextQueue = pulled.nextQueue;
  } else {
    const holdType = next.hold;
    next.hold = currentType;
    next.current = createPiece(holdType);
  }

  next.canHold = false;

  if (collides(next.board, next.current.matrix, next.current.x, next.current.y)) {
    next.gameOver = true;
  }

  return next;
}
