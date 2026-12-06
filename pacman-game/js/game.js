import { Player } from "./player.js";
import { EnemyManager } from "./enemies.js";
import { bindControls } from "./controls.js";

const TILE = 32;
const MAZE_ROWS = [
  "###################",
  "#........#........#",
  "#.##.###.#.###.##.#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#...#...#....#",
  "####.#.#...#.#.####",
  "#.................#",
  "###.#.##...##.#.###",
  "#......#...#......#",
  "#.####.#.#.#.####.#",
  "#.................#",
  "#.##.###.#.###.##.#",
  "#........#........#",
  "###################",
];
const POWER_PELLETS = new Set(["1,1", "17,1", "1,13", "17,13"]);
const PACJAINA_FRAMES = Array.from({ length: 16 }, (_, index) =>
  `./assets/pacman/frame_${String(index + 1).padStart(2, "0")}.png`);
const GHOST_EYES = ["#fff4fa", "#f0fbff", "#fff5eb", "#fbf3ff"];

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const scoreElement = document.querySelector("#score");
const bestElement = document.querySelector("#best-score");
const levelElement = document.querySelector("#level");
const livesElement = document.querySelector("#lives");
const noticeElement = document.querySelector("#game-notice");
const overlay = document.querySelector("#game-overlay");
const mainMenu = document.querySelector("#main-menu");
const overlayTitle = document.querySelector("#overlay-title");
const overlayCopy = document.querySelector("#overlay-copy");
const soundButton = document.querySelector("#sound-toggle");

canvas.width = MAZE_ROWS[0].length * TILE;
canvas.height = MAZE_ROWS.length * TILE;

const player = new Player(9, 11);
const enemies = new EnemyManager();
const frameImages = PACJAINA_FRAMES.map(src => {
  const image = new Image();
  image.src = src;
  image.addEventListener("error", () => {
    noticeElement.textContent = "PacJaina artwork could not load. Run this game from a local web server.";
    noticeElement.classList.add("is-alert");
  }, { once: true });
  return image;
});

let pellets;
let level = 1;
let score = 0;
let lives = 3;
let poweredFor = 0;
let paused = true;
let gameOver = false;
let levelComplete = false;
let lastTime = 0;
let audioContext;
let soundEnabled = false;
let bestScore = Number(localStorage.getItem("pacjaina-best-score")) || 0;
const playerSpawn = { x: 9, y: 11 };

function cellKey(x, y) {
  return `${x},${y}`;
}

function resetPellets() {
  pellets = new Set();
  MAZE_ROWS.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === "." && !(x === playerSpawn.x && y === playerSpawn.y)) pellets.add(cellKey(x, y));
    });
  });
}

function updateHud() {
  scoreElement.textContent = String(score).padStart(6, "0");
  bestElement.textContent = String(bestScore).padStart(6, "0");
  levelElement.textContent = String(level).padStart(2, "0");
  livesElement.textContent = lives ? `${"● ".repeat(lives).trim()}` : "—";
  livesElement.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"}`);
}

function addScore(points) {
  score += points;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("pacjaina-best-score", String(bestScore));
  }
  updateHud();
}

function playTone(frequency, duration = 0.055, volume = 0.035) {
  if (!soundEnabled) return;
  audioContext ??= new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function collectAt(x, y) {
  const key = cellKey(x, y);
  if (!pellets.delete(key)) return;
  if (POWER_PELLETS.has(key)) {
    poweredFor = 7;
    addScore(50);
    noticeElement.textContent = "Power up! The ghosts are on the run.";
    playTone(680, 0.16, 0.05);
  } else {
    addScore(10);
    playTone(360);
  }
  if (!pellets.size) finishLevel();
}

function finishLevel() {
  if (levelComplete || gameOver) return;
  levelComplete = true;
  paused = true;
  overlayTitle.textContent = "Nice chomping!";
  overlayCopy.textContent = "That maze is clear. Ready for the next one?";
  overlay.querySelector(".overlay-kicker").textContent = "MAZE CLEARED";
  overlay.hidden = false;
}

function beginNextLevel() {
  level += 1;
  poweredFor = 0;
  levelComplete = false;
  paused = false;
  player.reset();
  enemies.reset();
  resetPellets();
  overlay.hidden = true;
  noticeElement.textContent = "New maze, same mission. Keep chomping!";
  lastTime = performance.now();
  updateHud();
}

function restart() {
  if (levelComplete) {
    beginNextLevel();
    return;
  }
  score = 0;
  level = 1;
  lives = 3;
  poweredFor = 0;
  paused = false;
  gameOver = false;
  levelComplete = false;
  player.reset();
  enemies.reset();
  resetPellets();
  overlay.hidden = true;
  noticeElement.textContent = "Collect every dot. Avoid the ghosts.";
  noticeElement.classList.remove("is-alert");
  lastTime = performance.now();
  updateHud();
}

function togglePause() {
  if (gameOver || levelComplete) return;
  paused = !paused;
  noticeElement.textContent = paused ? "Paused. Press space to jump back in." : "Collect every dot. Avoid the ghosts.";
  lastTime = performance.now();
}

document.querySelector("#start-game").addEventListener("click", () => {
  mainMenu.hidden = true;
  paused = false;
  noticeElement.textContent = "Collect every dot. Avoid the ghosts.";
  lastTime = performance.now();
});

function loseLife() {
  lives -= 1;
  updateHud();
  if (lives <= 0) {
    gameOver = true;
    paused = true;
    overlayTitle.textContent = "Game over";
    overlayCopy.textContent = `You scored ${String(score).padStart(6, "0")}. Give it another go?`;
    overlay.querySelector(".overlay-kicker").textContent = "NICE RUN";
    overlay.hidden = false;
    return;
  }
  player.reset();
  enemies.reset();
  poweredFor = 0;
  noticeElement.textContent = `${lives} ${lives === 1 ? "life" : "lives"} left. Keep going!`;
}

function drawMaze() {
  context.fillStyle = "#080b1b";
  context.fillRect(0, 0, canvas.width, canvas.height);
  MAZE_ROWS.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== "#") return;
      const inset = 3;
      context.fillStyle = "#1b1945";
      context.beginPath();
      context.roundRect(x * TILE + inset, y * TILE + inset, TILE - inset * 2, TILE - inset * 2, 8);
      context.fill();
      context.strokeStyle = "rgba(133, 113, 255, .55)";
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = "rgba(115, 93, 255, .12)";
      context.fillRect(x * TILE + inset + 5, y * TILE + inset + 5, TILE - inset * 2 - 10, 2);
    });
  });

  pellets.forEach(key => {
    const [x, y] = key.split(",").map(Number);
    const powerPellet = POWER_PELLETS.has(key);
    const pulse = powerPellet ? 1 + Math.sin(performance.now() / 125) * 0.16 : 1;
    context.beginPath();
    context.arc((x + 0.5) * TILE, (y + 0.5) * TILE, (powerPellet ? 5 : 2.1) * pulse, 0, Math.PI * 2);
    context.fillStyle = powerPellet ? "#fff0a0" : "#c5bbff";
    context.shadowColor = powerPellet ? "#ffdc71" : "transparent";
    context.shadowBlur = powerPellet ? 12 : 0;
    context.fill();
    context.shadowBlur = 0;
  });
}

function drawPlayer() {
  const position = player.getPosition();
  const image = frameImages[Math.floor(player.animationTime * 13) % frameImages.length];
  const direction = player.direction;
  const angle = direction.x === -1 ? Math.PI : direction.y === -1 ? -Math.PI / 2 : direction.y === 1 ? Math.PI / 2 : 0;
  const centerX = (position.x + 0.5) * TILE;
  const centerY = (position.y + 0.5) * TILE;
  context.save();
  context.translate(centerX, centerY);
  context.rotate(angle);
  if (image.complete && image.naturalWidth) {
    context.drawImage(image, -15, -15, 30, 30);
  } else {
    context.fillStyle = "#ffd166";
    context.beginPath();
    context.arc(0, 0, 13, 0.2, Math.PI * 1.8);
    context.lineTo(0, 0);
    context.fill();
  }
  context.restore();
}

function drawGhost(ghost, index) {
  const position = ghost.getPosition();
  const centerX = (position.x + 0.5) * TILE;
  const centerY = (position.y + 0.5) * TILE;
  const radius = 12;
  const frightened = poweredFor > 0;
  const flashing = poweredFor > 0 && poweredFor < 2 && Math.floor(performance.now() / 140) % 2 === 0;
  const bodyColor = frightened ? (flashing ? "#f7f4ff" : "#535cff") : ghost.color;

  context.fillStyle = bodyColor;
  context.beginPath();
  context.arc(centerX, centerY - 2, radius, Math.PI, 0);
  context.lineTo(centerX + radius, centerY + radius - 1);
  for (let bump = 0; bump < 3; bump += 1) {
    const x = centerX + radius - (bump + 1) * (radius * 2 / 3);
    context.quadraticCurveTo(x + radius / 6, centerY + radius - 7, x - radius / 3, centerY + radius - 1);
  }
  context.closePath();
  context.fill();

  if (frightened) {
    context.fillStyle = flashing ? "#645d94" : "#fff";
    context.font = "bold 12px sans-serif";
    context.textAlign = "center";
    context.fillText(flashing ? "· ·" : "⌁", centerX, centerY + 5);
    return;
  }

  const eyeOffset = ghost.direction.x * 2.5;
  for (const eyeX of [centerX - 4.5, centerX + 4.5]) {
    context.fillStyle = GHOST_EYES[index];
    context.beginPath();
    context.ellipse(eyeX, centerY - 3, 3.8, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#292d63";
    context.beginPath();
    context.arc(eyeX + eyeOffset, centerY - 2.5 + ghost.direction.y * 1.5, 1.8, 0, Math.PI * 2);
    context.fill();
  }
}

function draw() {
  drawMaze();
  enemies.ghosts.forEach(drawGhost);
  drawPlayer();
}

function checkCollisions() {
  const playerPosition = player.getPosition();
  for (const [index, ghost] of enemies.ghosts.entries()) {
    const ghostPosition = ghost.getPosition();
    const dx = playerPosition.x - ghostPosition.x;
    const dy = playerPosition.y - ghostPosition.y;
    if (dx * dx + dy * dy > 0.3) continue;

    if (poweredFor > 0) {
      enemies.respawn(ghost);
      addScore(200);
      noticeElement.textContent = "Ghost chomped! Keep your power-up going.";
      playTone(760, 0.18, 0.045);
    } else {
      loseLife();
      break;
    }
  }
}

function frame(time) {
  const delta = Math.min((time - lastTime) / 1000 || 0, 0.05);
  lastTime = time;
  if (!paused && !gameOver) {
    poweredFor = Math.max(0, poweredFor - delta);
    player.update(delta, MAZE_ROWS, collectAt);
    enemies.update(delta, MAZE_ROWS, player.getPosition(), poweredFor > 0, level);
    checkCollisions();
  }
  draw();
  requestAnimationFrame(frame);
}

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundButton.querySelector("span").textContent = soundEnabled ? "♫" : "♪";
  if (soundEnabled) playTone(520, 0.12);
});

bindControls(player, { togglePause, restart });
resetPellets();
updateHud();
lastTime = performance.now();
requestAnimationFrame(frame);
