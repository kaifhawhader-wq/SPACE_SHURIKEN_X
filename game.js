
const game = document.getElementById("game");
const startBtn = document.getElementById("startBtn");
const aboutBtn = document.getElementById("aboutBtn");

startBtn.onclick = startSpaceGame;
aboutBtn.onclick = () => alert("SPACE SHURIKEN X\nDefend the galaxy!");

function startSpaceGame() {
  game.innerHTML = `
    <div style="display:flex;justify-content:space-around;color:white;padding:12px;background:#101027;font-family:Arial">
      <span>SCORE: <b id="score">0</b></span>
      <span>BEST: <b id="best">0</b></span>
      <span>❤️ <b id="health">100</b></span>
    </div>

    <div style="height:8px;background:#333">
      <div id="healthBar" style="height:8px;width:100%;background:#00ff88"></div>
    </div>

    <div id="bossInfo" style="display:none;color:white;text-align:center;padding:5px;background:#101027">
      👹 BOSS HEALTH
      <div style="height:8px;background:#333">
        <div id="bossBar" style="height:8px;width:100%;background:red"></div>
      </div>
    </div>

    <div id="powerInfo" style="color:#00ffff;text-align:center;padding:7px;background:#101027">
      POWER: NORMAL
    </div>

    <canvas id="screen" style="display:block;background:#080817;touch-action:none"></canvas>

    <div id="gameOver" style="display:none;text-align:center;color:white;padding:20px;background:#101027">
      <h1 style="color:#ff3860">GAME OVER</h1>
      <h2 id="finalScore"></h2>
      <button id="restartBtn">PLAY AGAIN</button>
      <button id="menuBtn">MAIN MENU</button>
    </div>

    <button id="exitBtn">EXIT GAME</button>
  `;

  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = Math.max(300, window.innerHeight - 180);

  let player = {
    x: canvas.width / 2,
    y: canvas.height - 70
  };

  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let stars = [];
  let particles = [];
  let gifts = [];

  let score = 0;
  let health = 100;
  let boss = null;
  let running = true;
  let frame = 0;
  let lastHit = 0;

  let tripleUntil = 0;
  let shieldUntil = 0;
  let rapidUntil = 0;

  let best = Number(localStorage.getItem("ssxBest") || 0);
  document.getElementById("best").textContent = best;

  for (let i = 0; i < 100; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: 1 + Math.random() * 3
    });
  }

  function shoot() {
    if (!running) return;

    if (tripleUntil > frame) {
      bullets.push(
        { x: player.x, y: player.y - 20, vx: 0 },
        { x: player.x - 15, y: player.y - 15, vx: -2 },
        { x: player.x + 15, y: player.y - 15, vx: 2 }
      );
    } else {
      bullets.push({
        x: player.x,
        y: player.y - 20,
        vx: 0
      });
    }
  }

  function spawnEnemy() {
    if (!running || boss) return;

    enemies.push({
      x: 30 + Math.random() * (canvas.width - 60),
      y: -30,
      speed: 2 + Math.random() * 2,
      hp: 1
    });
  }

  function spawnBoss() {
    if (!running || boss) return;

    boss = {
      x: canvas.width / 2,
      y: 85,
      hp: 40,
      maxHp: 40,
      direction: 1,
      speed: 2,
      attackCooldown: 0
    };

    document.getElementById("bossInfo").style.display = "block";
  }

  function bossAttack() {
    if (!boss) return;

    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const distance = Math.sqrt(dx * dx + dy * dy) || 1;

    enemyBullets.push({
      x: boss.x,
      y: boss.y + 20,
      vx: (dx / distance) * 3,
      vy: (dy / distance) * 3,
      size: 12
    });
  }

  function boom(x, y) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 5;

      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 30,
        color: Math.random() > .5 ? "#ff9900" : "#00ffff"
      });
    }
  }

  function dropGift(x, y) {
    if (Math.random() > 0.35) return;

    const types = ["triple", "shield", "health", "rapid"];
    const type = types[Math.floor(Math.random() * types.length)];

    gifts.push({
      x, y,
      type,
      speed: 2
    });
  }

  function activateGift(type) {
    if (type === "triple") {
      tripleUntil = frame + 600;
      alert("🔥 TRIPLE FIRE ACTIVATED!");
    }

    if (type === "shield") {
      shieldUntil = frame + 600;
      alert("🛡️ SHIELD ACTIVATED!");
    }

    if (type === "health") {
      health = Math.min(100, health + 30);
      updateHUD();
      alert("❤️ HEALTH RESTORED!");
    }

    if (type === "rapid") {
      rapidUntil = frame + 600;
      alert("⚡ RAPID FIRE ACTIVATED!");
    }
  }

  function updateHUD() {
    document.getElementById("score").textContent = score;
    document.getElementById("health").textContent = health;
    document.getElementById("healthBar").style.width = health + "%";
  }

  function updatePowerInfo() {
    let powers = [];

    if (tripleUntil > frame) powers.push("🔥 TRIPLE");
    if (shieldUntil > frame) powers.push("🛡️ SHIELD");
    if (rapidUntil > frame) powers.push("⚡ RAPID");

    document.getElementById("powerInfo").textContent =
      "POWER: " + (powers.length ? powers.join(" + ") : "NORMAL");
  }

  function endGame() {
    running = false;

    clearInterval(enemyTimer);
    clearInterval(shootTimer);
    clearInterval(bossTimer);

    if (score > best) {
      best = score;
      localStorage.setItem("ssxBest", best);
    }

    document.getElementById("best").textContent = best;
    document.getElementById("finalScore").textContent =
      "YOUR SCORE: " + score;

    document.getElementById("gameOver").style.display = "block";
    canvas.style.display = "none";
  }

  function draw() {
    if (!running) return;

    frame++;

    ctx.fillStyle = "#080817";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Stars
    stars.forEach(s => {
      s.y += s.speed;

      if (s.y > canvas.height) {
        s.y = 0;
        s.x = Math.random() * canvas.width;
      }

      ctx.fillStyle = "white";
      ctx.globalAlpha = .5;
      ctx.fillRect(s.x, s.y, 2, 2);
    });

    ctx.globalAlpha = 1;

    // Player
    ctx.save();

    if (shieldUntil > frame) {
      ctx.beginPath();
      ctx.arc(player.x, player.y - 10, 35, 0, Math.PI * 2);
      ctx.strokeStyle = "#00ffff";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 20;
      ctx.stroke();
    }

    ctx.font = "42px Arial";
    ctx.textAlign = "center";
    ctx.fillText("🚀", player.x, player.y);
    ctx.restore();

    // Player bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];

      b.x += b.vx;
      b.y -= 9;

      ctx.fillStyle = "#00ffff";
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 15;
      ctx.fillRect(b.x - 3, b.y, 6, 18);
      ctx.shadowBlur = 0;

      if (b.y < 0) bullets.splice(i, 1);
    }

    // Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];

      e.y += e.speed;

      ctx.font = "32px Arial";
      ctx.textAlign = "center";
      ctx.fillText("👾", e.x, e.y);

      let killed = false;

      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];

        if (Math.abs(b.x - e.x) < 25 &&
            Math.abs(b.y - e.y) < 25) {

          bullets.splice(j, 1);
          boom(e.x, e.y);
          dropGift(e.x, e.y);

          enemies.splice(i, 1);
          score += 10;
          updateHUD();

          killed = true;
          break;
        }
      }

      if (killed) continue;

      if (Math.abs(player.x - e.x) < 32 &&
          Math.abs(player.y - e.y) < 32) {

        enemies.splice(i, 1);
        boom(e.x, e.y);

        if (shieldUntil <= frame) {
          health = Math.max(0, health - 10);
          updateHUD();
        }

        continue;
      }

      if (e.y > canvas.height) {
        enemies.splice(i, 1);
      }
    }

    // Boss
    if (boss) {
      boss.x += boss.speed * boss.direction;

      if (boss.x > canvas.width - 45 || boss.x < 45) {
        boss.direction *= -1;
      }

      // Boss fire attack
      boss.attackCooldown--;

      if (boss.attackCooldown <= 0) {
        bossAttack();
        boss.attackCooldown = 65;
      }

      ctx.save();
      ctx.font = "55px Arial";
      ctx.textAlign = "center";
      ctx.shadowColor = "red";
      ctx.shadowBlur = 25;
      ctx.fillText("👹", boss.x, boss.y);
      ctx.restore();

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];

        if (Math.abs(b.x - boss.x) < 40 &&
            Math.abs(b.y - boss.y) < 40) {

          bullets.splice(i, 1);
          boss.hp--;

          document.getElementById("bossBar").style.width =
            Math.max(0, boss.hp / boss.maxHp * 100) + "%";

          if (boss.hp <= 0) {
            boom(boss.x, boss.y);
            dropGift(boss.x, boss.y);

            boss = null;
            score += 500;
            updateHUD();

            document.getElementById("bossInfo").style.display = "none";
            break;
          }
        }
      }
    }

    // Boss fireballs
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];

      b.x += b.vx;
      b.y += b.vy;

      ctx.save();
      ctx.font = "25px Arial";
      ctx.textAlign = "center";
      ctx.shadowColor = "#ff3300";
      ctx.shadowBlur = 20;
      ctx.fillText("🔥", b.x, b.y);
      ctx.restore();

      if (Math.abs(player.x - b.x) < 27 &&
          Math.abs(player.y - b.y) < 30) {

        enemyBullets.splice(i, 1);

        if (shieldUntil <= frame && frame - lastHit > 45) {
          health = Math.max(0, health - 15);
          lastHit = frame;
          updateHUD();
        }

        continue;
      }

      if (b.y < -30 || b.y > canvas.height + 30 ||
          b.x < -30 || b.x > canvas.width + 30) {
        enemyBullets.splice(i, 1);
      }
    }

    // Gift drops
    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];

      g.y += g.speed;

      const icons = {
        triple: "🔥",
        shield: "🛡️",
        health: "❤️",
        rapid: "⚡"
      };

      ctx.save();
      ctx.font = "28px Arial";
      ctx.textAlign = "center";
      ctx.shadowColor = "#ffff00";
      ctx.shadowBlur = 15;
      ctx.fillText(icons[g.type], g.x, g.y);
      ctx.restore();

      if (Math.abs(player.x - g.x) < 35 &&
          Math.abs(player.y - g.y) < 35) {

        activateGift(g.type);
        gifts.splice(i, 1);
        boom(g.x, g.y);
        continue;
      }

      if (g.y > canvas.height + 30) {
        gifts.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      p.x += p.vx;
      p.y += p.vy;
      p.life--;

      ctx.globalAlpha = p.life / 30;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 5, 5);

      if (p.life <= 0) particles.splice(i, 1);
    }

    ctx.globalAlpha = 1;

    updatePowerInfo();

    if (health <= 0) {
      endGame();
      return;
    }

    requestAnimationFrame(draw);
  }

  const enemyTimer = setInterval(spawnEnemy, 850);

  const shootTimer = setInterval(() => {
    shoot();
  }, 280);

  const bossTimer = setInterval(() => {
    if (running && !boss) spawnBoss();
  }, 20000);

  function move(e) {
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();

    player.x = Math.max(
      25,
      Math.min(canvas.width - 25, e.clientX - rect.left)
    );
  }

  canvas.addEventListener("pointermove", e => {
    if (e.buttons || e.pointerType === "touch") move(e);
  });

  canvas.addEventListener("pointerdown", move);

  document.getElementById("exitBtn").onclick = () => {
    running = false;

    clearInterval(enemyTimer);
    clearInterval(shootTimer);
    clearInterval(bossTimer);

    location.reload();
  };

  document.getElementById("restartBtn").onclick = startSpaceGame;
  document.getElementById("menuBtn").onclick = () => location.reload();

  draw();
}
