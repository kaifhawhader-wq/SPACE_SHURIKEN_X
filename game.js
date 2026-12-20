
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
  let stars = [];
  let explosions = [];

  let score = 0;
  let health = 100;
  let running = true;

  for (let i = 0; i < 110; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: 0.5 + Math.random() * 2,
      size: Math.random() * 2 + 1
    });
  }

  function shoot() {
    bullets.push({
      x: player.x,
      y: player.y - 20
    });
  }

  function spawnEnemy() {
    enemies.push({
      x: Math.random() * (canvas.width - 40) + 20,
      y: -30,
      speed: 1.5 + Math.random() * 2,
      size: 25
    });
  }

  const enemyTimer = setInterval(() => {
    if (running) spawnEnemy();
  }, 900);

  const shootTimer = setInterval(() => {
    if (running) shoot();
  }, 300);

  function explosion(x, y) {
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;

      explosions.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30,
        size: Math.random() * 4 + 2
      });
    }
  }

  function draw() {
    if (!running) return;

    ctx.fillStyle = "#080817";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // STARFIELD
    stars.forEach(s => {
      s.y += s.speed;

      if (s.y > canvas.height) {
        s.y = 0;
        s.x = Math.random() * canvas.width;
      }

      ctx.fillStyle = "white";
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    ctx.globalAlpha = 1;

    // PLAYER SHIP
    ctx.save();
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 25;
    ctx.font = "42px Arial";
    ctx.textAlign = "center";
    ctx.fillText("🚀", player.x, player.y);
    ctx.restore();

    // BULLETS
    bullets.forEach((b, i) => {
      b.y -= 8;

      ctx.save();
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 15;
      ctx.fillStyle = "#00ffff";
      ctx.fillRect(b.x - 3, b.y, 6, 18);
      ctx.restore();

      if (b.y < 0) bullets.splice(i, 1);
    });

    // ENEMIES
    enemies.forEach((e, i) => {
      e.y += e.speed;

      ctx.save();
      ctx.shadowColor = "#ff00ff";
      ctx.shadowBlur = 15;
      ctx.font = "32px Arial";
      ctx.textAlign = "center";
      ctx.fillText("👾", e.x, e.y);
      ctx.restore();

      // BULLET COLLISION
      bullets.forEach((b, j) => {
        if (Math.abs(b.x - e.x) < 25 &&
            Math.abs(b.y - e.y) < 25) {

          explosion(e.x, e.y);
          enemies.splice(i, 1);
          bullets.splice(j, 1);

          score += 10;
          document.getElementById("score").textContent = score;
        }
      });

      // PLAYER COLLISION
      if (Math.abs(player.x - e.x) < 35 &&
          Math.abs(player.y - e.y) < 35) {

        explosion(e.x, e.y);
        enemies.splice(i, 1);
        health -= 10;

        document.getElementById("health").textContent = health;
      }

      if (e.y > canvas.height) {
        enemies.splice(i, 1);
      }
    });

    // EXPLOSIONS
    explosions.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;

      ctx.globalAlpha = p.life / 30;
      ctx.fillStyle = "#ff9900";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (p.life <= 0) explosions.splice(i, 1);
    });

    ctx.globalAlpha = 1;

    if (health <= 0) {
      running = false;
      clearInterval(enemyTimer);
      clearInterval(shootTimer);
      alert("GAME OVER! SCORE: " + score);
      location.reload();
      return;
    }

    requestAnimationFrame(draw);
  }

  function movePlayer(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : null;
    const x = touch ? touch.clientX : e.clientX;

    player.x = Math.max(25, Math.min(canvas.width - 25, x - rect.left));
  }

  canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    movePlayer(e);
  }, { passive: false });

  canvas.addEventListener("touchmove", e => {
    e.preventDefault();
    movePlayer(e);
  }, { passive: false });

  canvas.addEventListener("mousemove", movePlayer);

  document.getElementById("exitBtn").addEventListener("click", () => {
    running = false;
    clearInterval(enemyTimer);
    clearInterval(shootTimer);
    location.reload();
  });

  draw();
}
