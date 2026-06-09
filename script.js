const SIZE = 4;
const WINNING_VALUE = 2048;
const MOVE_DELAY = 170;

const boardElement = document.getElementById("board");
const tileLayer = document.getElementById("tile-layer");
const scoreElement = document.getElementById("score");
const newGameButton = document.getElementById("new-game-button");
const restartButton = document.getElementById("restart-button");
const continueButton = document.getElementById("continue-button");
const message = document.getElementById("message");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");

let tiles = [];
let score = 0;
let nextTileId = 1;
let hasWon = false;
let keepPlaying = false;
let isAnimating = false;

const directions = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

function startGame() {
  tiles = [];
  score = 0;
  nextTileId = 1;
  hasWon = false;
  keepPlaying = false;
  isAnimating = false;
  tileLayer.innerHTML = "";
  hideMessage();
  addRandomTile();
  addRandomTile();
  render();
  boardElement.focus();
}

function addRandomTile() {
  const emptyCells = getEmptyCells();

  if (!emptyCells.length) {
    return false;
  }

  const cell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  tiles.push({
    id: nextTileId++,
    value: Math.random() < 0.9 ? 2 : 4,
    row: cell.row,
    col: cell.col,
    isNew: true,
    isMerged: false,
  });

  return true;
}

function getEmptyCells() {
  const occupied = new Set(tiles.filter((tile) => !tile.remove).map(cellKey));
  const cells = [];

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (!occupied.has(`${row},${col}`)) {
        cells.push({ row, col });
      }
    }
  }

  return cells;
}

function cellKey(tile) {
  return `${tile.row},${tile.col}`;
}

function move(direction) {
  if (isAnimating || (!keepPlaying && hasWon)) {
    return;
  }

  tiles.forEach((tile) => {
    tile.previousRow = tile.row;
    tile.previousCol = tile.col;
    tile.isNew = false;
    tile.isMerged = false;
    tile.remove = false;
  });

  const gainedScore = slideAndMerge(direction);
  const moved = tiles.some(
    (tile) => tile.previousRow !== tile.row || tile.previousCol !== tile.col || tile.remove
  );

  if (!moved) {
    return;
  }

  score += gainedScore;
  isAnimating = true;
  render();

  window.setTimeout(() => {
    tiles = tiles.filter((tile) => !tile.remove);
    addRandomTile();
    render();
    isAnimating = false;
    checkGameState();
  }, MOVE_DELAY);
}

// Slides every occupied line toward the selected edge and merges equal neighbors once.
function slideAndMerge(direction) {
  let gainedScore = 0;

  getTraversalLines(direction).forEach((line) => {
    const lineTiles = line
      .map(({ row, col }) => tiles.find((tile) => tile.row === row && tile.col === col && !tile.remove))
      .filter(Boolean);

    let targetIndex = 0;

    for (let index = 0; index < lineTiles.length; index++) {
      const tile = lineTiles[index];
      const nextTile = lineTiles[index + 1];
      const targetCell = line[targetIndex];

      if (nextTile && tile.value === nextTile.value) {
        tile.value *= 2;
        tile.row = targetCell.row;
        tile.col = targetCell.col;
        tile.isMerged = true;

        nextTile.row = targetCell.row;
        nextTile.col = targetCell.col;
        nextTile.remove = true;

        gainedScore += tile.value;

        if (tile.value === WINNING_VALUE) {
          hasWon = true;
        }

        index++;
      } else {
        tile.row = targetCell.row;
        tile.col = targetCell.col;
      }

      targetIndex++;
    }
  });

  return gainedScore;
}

function getTraversalLines(direction) {
  const lines = [];

  for (let index = 0; index < SIZE; index++) {
    const line = [];

    for (let offset = 0; offset < SIZE; offset++) {
      if (direction === "left") {
        line.push({ row: index, col: offset });
      } else if (direction === "right") {
        line.push({ row: index, col: SIZE - 1 - offset });
      } else if (direction === "up") {
        line.push({ row: offset, col: index });
      } else if (direction === "down") {
        line.push({ row: SIZE - 1 - offset, col: index });
      }
    }

    lines.push(line);
  }

  return lines;
}

function render() {
  scoreElement.textContent = score.toString();

  tiles.forEach((tile) => {
    let tileElement = document.querySelector(`[data-id="${tile.id}"]`);

    if (!tileElement) {
      tileElement = document.createElement("div");
      tileElement.className = "tile";
      tileElement.dataset.id = tile.id;
      tileLayer.appendChild(tileElement);
    }

    tileElement.textContent = tile.value;
    tileElement.dataset.value = tile.value;
    tileElement.style.setProperty("--row", tile.row);
    tileElement.style.setProperty("--col", tile.col);
    tileElement.classList.toggle("new", tile.isNew);
    tileElement.classList.toggle("merged", tile.isMerged);
    tileElement.classList.toggle("super", tile.value > WINNING_VALUE);

    if (tile.remove) {
      window.setTimeout(() => tileElement.remove(), MOVE_DELAY);
    }
  });
}

function checkGameState() {
  if (hasWon && !keepPlaying) {
    showMessage("You Win!", "You made 2048. Keep going or start fresh.", true);
    return;
  }

  if (!canMove()) {
    showMessage("Game Over", "No more moves are available.", false);
  }
}

function canMove() {
  if (getEmptyCells().length) {
    return true;
  }

  return tiles.some((tile) => {
    const right = tiles.find((other) => other.row === tile.row && other.col === tile.col + 1);
    const down = tiles.find((other) => other.row === tile.row + 1 && other.col === tile.col);
    return (right && right.value === tile.value) || (down && down.value === tile.value);
  });
}

function showMessage(title, text, canContinue) {
  messageTitle.textContent = title;
  messageText.textContent = text;
  continueButton.hidden = !canContinue;
  message.classList.remove("hidden");
}

function hideMessage() {
  message.classList.add("hidden");
}

function handleKeydown(event) {
  const direction = directions[event.key];

  if (!direction) {
    return;
  }

  event.preventDefault();
  move(direction);
}

function getSwipeDirection(deltaX, deltaY) {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 28) {
    return null;
  }

  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    return deltaX > 0 ? "right" : "left";
  }

  return deltaY > 0 ? "down" : "up";
}

let touchStartX = 0;
let touchStartY = 0;

document.addEventListener("keydown", handleKeydown);

boardElement.addEventListener("touchstart", (event) => {
  const touch = event.touches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
});

boardElement.addEventListener(
  "touchmove",
  (event) => {
    event.preventDefault();
  },
  { passive: false }
);

boardElement.addEventListener("touchend", (event) => {
  const touch = event.changedTouches[0];
  const direction = getSwipeDirection(touch.clientX - touchStartX, touch.clientY - touchStartY);

  if (direction) {
    move(direction);
  }
});

newGameButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
continueButton.addEventListener("click", () => {
  keepPlaying = true;
  hideMessage();
  boardElement.focus();
});

startGame();
