const area = document.getElementById("game");
const MAX_SIZE = 350;
const overlay = document.getElementById("overlay");
const resultEl = document.getElementById("result");
const winnerSpriteEl = document.getElementById("winnerSprite");
const resultMsgEl = document.getElementById("resultMsg");
const trophyEl = document.getElementById("trophy");
let gameOver = false;
const keysPressed = {};

class Player {
  #speed = 8;

  constructor(img, x, y, scoreElId) {
    this.size = 50;
    this.x = x;
    this.y = y;
    this.burgers = 0;
    this.scoreElId = scoreElId;

    this.el = document.createElement("img");
    this.el.src = img;
    area.appendChild(this.el);
    this.clampToBoundaries();
    this.draw();
    this.updateScoreboard();
  }

  clampToBoundaries() {
    const mapW = area.clientWidth || window.innerWidth;
    const mapH = area.clientHeight || window.innerHeight;
    const hudHeight = 90;
    this.x = Math.max(0, Math.min(this.x, mapW - this.size));
    this.y = Math.max(hudHeight, Math.min(this.y, mapH - this.size));
  }

  move(dx, dy) {
    this.x += dx * this.#speed;
    this.y += dy * this.#speed;
    this.clampToBoundaries();
    this.draw();
  }

  grow() {
    if (this.size < MAX_SIZE) {
      this.size = Math.min(MAX_SIZE, this.size + 20);
      this.burgers++;
      this.clampToBoundaries();
      this.updateScoreboard();
    }
    this.draw();
  }

  updateScoreboard() {
    const el = document.getElementById(this.scoreElId);
    if (el) {
      el.textContent = this.burgers;
      const card = el.closest(".hud-panel");
      if (card) {
        card.classList.remove("pulse-glow");
        void card.offsetWidth; // Trigger reflow to restart CSS keyframe animations
        card.classList.add("pulse-glow");
      }
    }
  }

  draw() {
    this.el.style.width = this.size + "px";
    this.el.style.left = this.x + "px";
    this.el.style.top = this.y + "px";
  }

  rect() {
    return this.el.getBoundingClientRect();
  }
}


class Game {
  constructor() {
    this.players = [];
    this.items = [];
    this.animationFrameId = null;
  }

  addPlayer(p) { this.players.push(p) }
  addItem(i) { this.items.push(i) }

  hit(a, b) {
    const r1 = a.rect(),
      r2 = b.getBoundingClientRect();
    return !(r1.right < r2.left || r1.left > r2.right || r1.bottom < r2.top || r1.top > r2.bottom);
  }

  hitPlayers(a, b) {
    const r1 = a.rect(), r2 = b.rect();
    return !(r1.right < r2.left || r1.left > r2.right || r1.bottom < r2.top || r1.top > r2.bottom);
  }

  respawnFood(food) {
    const hudHeight = 90;
    const margin = 60;
    const mapW = area.clientWidth || window.innerWidth;
    const mapH = area.clientHeight || window.innerHeight;
    let x, y, tries = 0;
    do {
      x = margin + Math.random() * (mapW - margin * 2);
      y = (hudHeight + margin) + Math.random() * (mapH - hudHeight - margin * 2);
      tries++;
    } while (
      tries < 20 &&
      this.players.some(p => {
        const pr = p.rect();
        return !(x + 48 < pr.left || x > pr.right || y + 48 < pr.top || y > pr.bottom);
      })
    );
    food.style.left = x + "px";
    food.style.top = y + "px";
  }

  start() {
    const loop = () => {
      if (gameOver) return;

      const [p1, p2] = this.players;
      if (!p1 || !p2) return;

      // Player 1 Movement (Arrow keys)
      let p1_dx = 0, p1_dy = 0;
      if (keysPressed["ArrowUp"]) p1_dy -= 1;
      if (keysPressed["ArrowDown"]) p1_dy += 1;
      if (keysPressed["ArrowLeft"]) p1_dx -= 1;
      if (keysPressed["ArrowRight"]) p1_dx += 1;
      if (p1_dx !== 0 || p1_dy !== 0) {
        p1.move(p1_dx, p1_dy);
      }

      // Player 2 Movement (WASD / KeyW, KeyA, KeyS, KeyD)
      let p2_dx = 0, p2_dy = 0;
      if (keysPressed["w"] || keysPressed["W"] || keysPressed["KeyW"]) p2_dy -= 1;
      if (keysPressed["s"] || keysPressed["S"] || keysPressed["KeyS"]) p2_dy += 1;
      if (keysPressed["a"] || keysPressed["A"] || keysPressed["KeyA"]) p2_dx -= 1;
      if (keysPressed["d"] || keysPressed["D"] || keysPressed["KeyD"]) p2_dx += 1;
      if (p2_dx !== 0 || p2_dy !== 0) {
        p2.move(p2_dx, p2_dy);
      }

      // food collision — each player independently collects burgers
      this.players.forEach(c => {
        this.items.forEach(i => {
          if (this.hit(c, i)) {
            c.grow();
            this.respawnFood(i);
          }
        });
      });

      // player vs player collision → end game
      if (this.hitPlayers(p1, p2)) {
        gameOver = true;
        let winner = null;
        if (p1.size > p2.size) winner = p1;
        else if (p2.size > p1.size) winner = p2;
        endGame(winner);
        return;
      }

      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }
}

const game = new Game();

const player = new Player("player.gif", 100, 100, "p1-count");
game.addPlayer(player);

const player2 = new Player("bot.gif", 700, 400, "p2-count");
game.addPlayer(player2);

const food = document.createElement("img");
food.src = "food.png";
food.style.width = "48px";
food.style.left = "400px";
food.style.top = "250px";
area.appendChild(food);
game.addItem(food);

window.addEventListener("keydown", e => {
  if (gameOver) return;
  keysPressed[e.key] = true;
  keysPressed[e.code] = true;
});

window.addEventListener("keyup", e => {
  keysPressed[e.key] = false;
  keysPressed[e.code] = false;
});

window.addEventListener("blur", () => {
  for (const key in keysPressed) {
    keysPressed[key] = false;
  }
});

function endGame(winner) {
  if (winner) {
    trophyEl.textContent = "🏆";
    winnerSpriteEl.src = winner.el.src;
    winnerSpriteEl.style.display = "block";
    resultMsgEl.textContent = "Winner! 🎉";
  } else {
    trophyEl.textContent = "";
    winnerSpriteEl.style.display = "none";
    resultMsgEl.textContent = "No Winner 🤝";
  }
  overlay.classList.add("show");
}

function resetGame() {
  gameOver = false;
  overlay.classList.remove("show");
  // clear winner display
  trophyEl.textContent = "";
  winnerSpriteEl.src = "";
  winnerSpriteEl.style.display = "none";
  resultMsgEl.textContent = "";



  // reset players
  const [p1, p2] = game.players;
  if (p1) { p1.size = 50; p1.x = 100; p1.y = 100; p1.burgers = 0; p1.clampToBoundaries(); p1.draw(); p1.updateScoreboard(); }
  if (p2) { p2.size = 50; p2.x = 700; p2.y = 400; p2.burgers = 0; p2.clampToBoundaries(); p2.draw(); p2.updateScoreboard(); }

  // reset food
  food.style.left = "400px"; food.style.top = "250px";

  // Reset keys
  for (const key in keysPressed) {
    keysPressed[key] = false;
  }

  cancelAnimationFrame(game.animationFrameId);
  // restart loop
  game.start();
}

document.getElementById("playAgainBtn").addEventListener("click", resetGame);

game.start();