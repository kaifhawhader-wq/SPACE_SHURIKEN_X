
const startBtn = document.getElementById("startBtn");
const aboutBtn = document.getElementById("aboutBtn");
const game = document.getElementById("game");

startBtn.addEventListener("click", () => {
  game.innerHTML = `
    <div id="hud">
      <span>SCORE: <b id="score">0</b></span>
      <span>❤️ HEALTH: <b id="health">100</b></span>
    </div>

    <canvas id="screen"></canvas>

    <button id="exitBtn">EXIT GAME</button>
  `;

  startSpaceGame();
});

aboutBtn.addEventListener("click", () => {
  alert("SPACE SHURIKEN X\nDefend the galaxy!");
});

function startSpaceGame() {
  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight - 100;

  let player = {
    x: canvas.width / 2,
    y: canvas.height - 90,
    size: 25
  };

  let bullets = [];
  let enemies = [];
  let score = 0;
  let health = 100;
  let running = true;
  let keys = {};

  function shoot() {
    bullets.push({
      x: player.x,
      y: player.y - 20
    });
  }

  function enemy() {
    enemies.push({
      x: Math.random() * canvas.width,
      y: -30,
      speed: 2 + Math.random() * 2
    });
  }

  setInterval(() => {
    if (running) enemy();
  }, 900);

  setInterval(() => {
    if (running) shoot();
  }, 300);

  function draw() {
    if (!running) return;

    ctx.fillStyle = "#080817";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Player
    ctx.font = "42px Arial";
    ctx.textAlign = "center";
    ctx.fillText("🚀", player.x, player.y);

    // Bullets
    ctx.fillStyle = "#00ffff";

    bullets.forEach((b, i) => {
      b.y -= 7;
      ctx.fillRect(b.x - 2, b.y, 4, 14);

      if (b.y < 0) bullets.splice(i, 1);
    });

    // Enemies
    enemies.forEach((e, i) => {
      e.y += e.speed;

      ctx.font = "30px Arial";
      ctx.fillText("👾", e.x, e.y);

      bullets.forEach((b, j) => {
        if (Math.abs(b.x - e.x) < 25 &&
            Math.abs(b.y - e.y) < 25) {
          enemies.splice(i, 1);
          bullets.splice(j, 1);
          score += 10;
          document.getElementById("score").textContent = score;
        }
      });

      if (e.y > canvas.height) {
        enemies.splice(i, 1);
        health -= 10;
        document.getElementById("health").textContent = health;
      }
    });

    if (health <= 0) {
      running = false;
      alert("GAME OVER! SCORE: " + score);
      location.reload();
      return;
    }

    requestAnimationFrame(draw);
  }

  canvas.addEventListener("touchmove", e => {
    const rect = canvas.getBoundingClientRect();
    player.x = e.touches[0].clientX - rect.left;
  });

  canvas.addEventListener("mousemove", e => {
    player.x = e.clientX;
  });

  document.getElementById("exitBtn").addEventListener("click", () => {
    location.reload();
  });

  draw();
}

