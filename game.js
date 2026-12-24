
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const SSXGame = {
  running: false,
  paused: false,
  frame: 0,
  score: 0,
  health: 100,
  level: 1,
  best: Number(localStorage.getItem("ssxBest") || 0),

  player: null,
  stars: [],
  bullets: [],
  enemies: [],
  enemyBullets: [],
  particles: [],
  gifts: [],
  boss: null,

  keys: {
    left: false,
    right: false
  },

  powers: {
    triple: 0,
    shield: 0,
    rapid: 0
  },

  lastShot: 0,
  lastHit: 0,
  lastEnemy: 0,
  nextBoss: 1200,
  animation: null,

  width: 0,
  height: 0,

  resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = rect.width;
    this.height = rect.height;

    canvas.width = Math.round(this.width * dpr);
    canvas.height = Math.round(this.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },

  start() {
    $("game").style.display = "block";
    this.resize();

    this.score = 0;
    this.health = 100;
    this.level = 1;
    this.frame = 0;

    this.bullets = [];
    this.enemies = [];
    this.enemyBullets = [];
    this.particles = [];
    this.gifts = [];
    this.boss = null;

    this.powers = {
      triple: 0,
      shield: 0,
      rapid: 0
    };

    this.keys = {
      left: false,
      right: false
    };

    this.player = {
      x: this.width / 2,
      y: this.height - 120,
      speed: 5.5
    };

    this.stars = Array.from({ length: 110 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      speed: 0.7 + Math.random() * 2.8,
      size: 1 + Math.random() * 2
    }));

    this.lastShot = 0;
    this.lastHit = 0;
    this.lastEnemy = 0;
    this.nextBoss = 1200;

    this.best = Number(localStorage.getItem("ssxBest") || 0);

    $("best").textContent = this.best;
    $("score").textContent = "0";
    $("health").textContent = "100";
    $("healthBar").style.width = "100%";
    $("powerInfo").textContent = "POWER: NORMAL";

    $("pauseScreen").style.display = "none";
    $("gameOver").style.display = "none";

    this.running = true;
    this.paused = false;

    cancelAnimationFrame(this.animation);
    this.loop();
  },

  shoot() {
    const positions = this.powers.triple > this.frame
      ? [-1, 0, 1]
      : [0];

    positions.forEach(direction => {
      this.bullets.push({
        x: this.player.x + direction * 15,
        y: this.player.y - 20,
        vx: direction * 2.2,
        speed: 10,
        damage: 1
      });
    });

    if (window.SSX) SSX.playTone(620, 0.035);
  },

  spawnEnemy() {
    const size = 16 + Math.random() * 7;

    this.enemies.push({
      x: 25 + Math.random() * (this.width - 50),
      y: -30,
      size,
      hp: this.level > 4 ? 2 : 1,
      speed: 1.8 + Math.random() * 1.3 + this.level * 0.15,
      color: Math.random() > 0.5 ? "#ff315c" : "#b34dff"
    });
  },

  spawnBoss() {
    if (this.boss) return;

    this.enemies = [];

    this.boss = {
      x: this.width / 2,
      y: 105,
      hp: 60 + this.level * 10,
      maxHp: 60 + this.level * 10,
      direction: 1,
      speed: 2.3,
      cooldown: 50
    };

    $("powerInfo").textContent = "⚠ BOSS BATTLE ⚠";
  },

  bossShoot() {
    if (!this.boss) return;

    const dx = this.player.x - this.boss.x;
    const dy = this.player.y - this.boss.y;
    const length = Math.hypot(dx, dy) || 1;

    this.enemyBullets.push({
      x: this.boss.x,
      y: this.boss.y + 25,
      vx: dx / length * 3,
      vy: dy / length * 3,
      size: 10
    });
  },

  explode(x, y, color = "#00eaff") {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 25,
        color
      });
    }

    if (window.SSX) SSX.playTone(120, 0.07);
  },

  dropGift(x, y) {
    if (Math.random() > 0.28) return;

    const types = ["triple", "shield", "health", "rapid"];
    const type = types[Math.floor(Math.random() * types.length)];

    this.gifts.push({
      x,
      y,
      type,
      speed: 2
    });
  },

  activateGift(type) {
    if (type === "triple") {
      this.powers.triple = this.frame + 600;
    }

    if (type === "shield") {
      this.powers.shield = this.frame + 600;
    }

    if (type === "rapid") {
      this.powers.rapid = this.frame + 600;
    }

    if (type === "health") {
      this.health = Math.min(100, this.health + 30);
    }

    if (window.SSX) SSX.playTone(900, 0.15);

    this.updateHUD();
  },

  updateHUD() {
    $("score").textContent = this.score;
    $("health").textContent = this.health;
    $("best").textContent = this.best;

    $("healthBar").style.width = this.health + "%";

    const active = [];

    if (this.powers.triple > this.frame) active.push("🔥 TRIPLE");
    if (this.powers.shield > this.frame) active.push("🛡 SHIELD");
    if (this.powers.rapid > this.frame) active.push("⚡ RAPID");

    $("powerInfo").textContent =
      "POWER: " + (active.length ? active.join(" + ") : "NORMAL");
  },

  drawStars() {
    ctx.fillStyle = "#ffffff";

    this.stars.forEach(s => {
      s.y += s.speed;

      if (s.y > this.height) {
        s.y = 0;
        s.x = Math.random() * this.width;
      }

      ctx.globalAlpha = 0.35 + s.speed / 5;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    ctx.globalAlpha = 1;
  },

  drawPlayer() {
    const p = this.player;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (this.powers.shield > this.frame) {
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.strokeStyle = "#00eaff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#00eaff";
      ctx.shadowBlur = 20;
      ctx.stroke();
    }

    ctx.shadowColor = "#00eaff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#00eaff";
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(19, 20);
    ctx.lineTo(0, 12);
    ctx.lineTo(-19, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff9900";
    ctx.beginPath();
    ctx.moveTo(-7, 17);
    ctx.lineTo(0, 32 + Math.random() * 8);
    ctx.lineTo(7, 17);
    ctx.fill();

    ctx.restore();
  },

  drawEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      e.y += e.speed;

      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = e.color;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.moveTo(0, -e.size);
      ctx.lineTo(e.size, e.size);
      ctx.lineTo(0, e.size / 2);
      ctx.lineTo(-e.size, e.size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let dead = false;

      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];

        if (Math.hypot(e.x - b.x, e.y - b.y) < e.size + 10) {
          this.bullets.splice(j, 1);
          e.hp -= b.damage;

          if (e.hp <= 0) {
            this.explode(e.x, e.y, e.color);
            this.dropGift(e.x, e.y);
            this.score += 10;
            this.enemies.splice(i, 1);
            dead = true;
            break;
          }
        }
      }

      if (dead) continue;

      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 29) {
        this.enemies.splice(i, 1);
        this.explode(e.x, e.y);

        if (this.powers.shield <= this.frame) {
          this.health = Math.max(0, this.health - 15);
        }

        continue;
      }

      if (e.y > this.height + 30) {
        this.enemies.splice(i, 1);
        this.health = Math.max(0, this.health - 5);
      }
    }
  },

  drawBoss() {
    const b = this.boss;
    if (!b) return;

    b.x += b.speed * b.direction;

    if (b.x > this.width - 50 || b.x < 50) {
      b.direction *= -1;
    }

    b.cooldown--;

    if (b.cooldown <= 0) {
      this.bossShoot();
      b.cooldown = 48;
    }

    ctx.save();
    ctx.font = "58px Arial";
    ctx.textAlign = "center";
    ctx.shadowColor = "#ff315c";
    ctx.shadowBlur = 25;
    ctx.fillText("👹", b.x, b.y);
    ctx.restore();

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];

      if (Math.hypot(bullet.x - b.x, bullet.y - b.y) < 48) {
        b.hp -= bullet.damage;
        this.bullets.splice(i, 1);

        if (b.hp <= 0) {
          this.explode(b.x, b.y, "#ff315c");
          this.dropGift(b.x, b.y);
          this.boss = null;
          this.score += 500;
          this.nextBoss = this.frame + 1500;
          break;
        }
      }
    }
  },

  drawBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];

      b.x += b.vx;
      b.y -= b.speed;

      ctx.fillStyle = "#00ffff";
      ctx.shadowColor = "#00ffff";
      ctx.shadowBlur = 15;
      ctx.fillRect(b.x - 3, b.y, 6, 17);
      ctx.shadowBlur = 0;

      if (b.y < -20 || b.x < -20 || b.x > this.width + 20) {
        this.bullets.splice(i, 1);
      }
    }
  },

  drawEnemyBullets() {
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];

      b.x += b.vx;
      b.y += b.vy;

      ctx.fillStyle = "#ff4d25";
      ctx.shadowColor = "#ff3300";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < 28) {
        this.enemyBullets.splice(i, 1);

        if (this.powers.shield <= this.frame && this.frame - this.lastHit > 35) {
          this.health = Math.max(0, this.health - 12);
          this.lastHit = this.frame;
        }

        continue;
      }

      if (b.y > this.height + 30 || b.y < -30 ||
          b.x < -30 || b.x > this.width + 30) {
        this.enemyBullets.splice(i, 1);
      }
    }
  },

  drawGifts() {
    const icons = {
      triple: "🔥",
      shield: "🛡️",
      health: "❤️",
      rapid: "⚡"
    };

    for (let i = this.gifts.length - 1; i >= 0; i--) {
      const g = this.gifts[i];

      g.y += g.speed;

      ctx.font = "27px Arial";
      ctx.textAlign = "center";
      ctx.shadowColor = "#ffff00";
      ctx.shadowBlur = 15;
      ctx.fillText(icons[g.type], g.x, g.y);
      ctx.shadowBlur = 0;

      if (Math.hypot(g.x - this.player.x, g.y - this.player.y) < 35) {
        this.activateGift(g.type);
        this.explode(g.x, g.y, "#ffff00");
        this.gifts.splice(i, 1);
        continue;
      }

      if (g.y > this.height + 30) {
        this.gifts.splice(i, 1);
      }
    }
  },

  drawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.x += p.vx;
      p.y += p.vy;
      p.life--;

      ctx.globalAlpha = Math.max(0, p.life / 25);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 4, 4);

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    ctx.globalAlpha = 1;
  },

  pause() {
    if (!this.running) return;

    this.paused = true;
    this.keys.left = false;
    this.keys.right = false;

    $("pauseScreen").style.display = "flex";
  },

  resume() {
    if (!this.running) return;

    this.paused = false;
    $("pauseScreen").style.display = "none";
    this.loop();
  },

  end() {
    this.running = false;
    this.paused = false;

    cancelAnimationFrame(this.animation);

    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem("ssxBest", this.best);
    }

    $("best").textContent = this.best;
    $("finalScore").textContent = this.score;
    $("gameOver").style.display = "flex";
  },

  loop() {
    if (!this.running || this.paused) return;

    this.frame++;

    ctx.fillStyle = "#050916";
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawStars();

    if (this.keys.left) this.player.x -= this.player.speed;
    if (this.keys.right) this.player.x += this.player.speed;

    this.player.x = Math.max(
      25,
      Math.min(this.width - 25, this.player.x)
    );

    this.drawPlayer();

    // AUTO FIRE
    const shotDelay = this.powers.rapid > this.frame ? 5 : 11;

    if (this.frame - this.lastShot >= shotDelay) {
      this.shoot();
      this.lastShot = this.frame;
    }

    this.drawBullets();

    if (this.frame - this.lastEnemy > Math.max(20, 55 - this.level * 2)) {
      if (!this.boss) this.spawnEnemy();
      this.lastEnemy = this.frame;
    }

    this.drawEnemies();
    this.drawBoss();
    this.drawEnemyBullets();
    this.drawGifts();
    this.drawParticles();

    if (!this.boss && this.frame >= this.nextBoss) {
      this.spawnBoss();
    }

    if (this.boss) {
      const b = this.boss;

      ctx.fillStyle = "#333";
      ctx.fillRect(this.width / 2 - 85, 105, 170, 7);

      ctx.fillStyle = "#ff315c";
      ctx.fillRect(
        this.width / 2 - 85,
        105,
        170 * Math.max(0, b.hp / b.maxHp),
        7
      );
    }

    this.level = Math.floor(this.score / 150) + 1;

    this.updateHUD();

    if (this.health <= 0) {
      this.end();
      return;
    }

    this.animation = requestAnimationFrame(() => this.loop());
  }
};

window.SSXGame = SSXGame;

window.addEventListener("resize", () => {
  if (SSXGame.running) SSXGame.resize();
});
