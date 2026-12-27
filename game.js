
"use strict";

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

  keys: { left: false, right: false, fire: false },
  powers: { triple: 0, shield: 0, rapid: 0 },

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

    cancelAnimationFrame(this.animation);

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

    this.powers = { triple: 0, shield: 0, rapid: 0 };
    this.keys = { left: false, right: false, fire: false };

    this.player = {
      x: this.width / 2,
      y: this.height - 120,
      speed: 6
    };

    this.stars = Array.from({ length: 95 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      speed: 0.5 + Math.random() * 2.5,
      size: 0.5 + Math.random() * 2,
      alpha: 0.3 + Math.random() * 0.7,
      color: Math.random() > 0.8 ? "#00eaff" : "#ffffff"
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

    this.loop();
  },

  // BACKGROUND
  drawBackground() {
    const gradient = ctx.createLinearGradient(
      0, 0, this.width, this.height
    );

    gradient.addColorStop(0, "#030718");
    gradient.addColorStop(0.5, "#09152e");
    gradient.addColorStop(1, "#100824");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // Nebula glow
    const nebula = ctx.createRadialGradient(
      this.width * 0.25,
      this.height * 0.35,
      5,
      this.width * 0.25,
      this.height * 0.35,
      this.width * 0.65
    );

    nebula.addColorStop(0, "rgba(55,40,150,0.16)");
    nebula.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, this.width, this.height);

    const nebula2 = ctx.createRadialGradient(
      this.width * 0.8,
      this.height * 0.65,
      2,
      this.width * 0.8,
      this.height * 0.65,
      this.width * 0.45
    );

    nebula2.addColorStop(0, "rgba(0,180,255,0.09)");
    nebula2.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = nebula2;
    ctx.fillRect(0, 0, this.width, this.height);
  },

  drawStars() {
    this.stars.forEach(s => {
      s.y += s.speed;

      if (s.y > this.height) {
        s.y = 0;
        s.x = Math.random() * this.width;
      }

      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = s.size * 3;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  },

  // PLAYER AND ENEMY SHIPS
  drawFighter(x, y, size, color, type = "player", angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size / 27, size / 27);

    const enemy = type === "enemy";

    const bodyGradient = ctx.createLinearGradient(0, -30, 0, 25);

    if (enemy) {
      bodyGradient.addColorStop(0, "#ffb0c5");
      bodyGradient.addColorStop(0.4, "#e72d62");
      bodyGradient.addColorStop(1, "#48142f");
    } else {
      bodyGradient.addColorStop(0, "#ffffff");
      bodyGradient.addColorStop(0.3, "#46efff");
      bodyGradient.addColorStop(1, "#07518f");
    }

    // Engine glow
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;

    ctx.fillStyle = enemy ? "#ff572e" : "#00dfff";

    ctx.beginPath();
    ctx.moveTo(-5, 15);
    ctx.lineTo(-2, 31 + Math.sin(this.frame * 0.5) * 4);
    ctx.lineTo(0, 19);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, 15);
    ctx.lineTo(2, 31 + Math.sin(this.frame * 0.5) * 4);
    ctx.lineTo(0, 19);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 10;

    // Wings
    ctx.fillStyle = enemy ? "#6f163e" : "#07518a";

    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(-29, 13);
    ctx.lineTo(-23, 20);
    ctx.lineTo(-5, 13);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, -5);
    ctx.lineTo(29, 13);
    ctx.lineTo(23, 20);
    ctx.lineTo(5, 13);
    ctx.closePath();
    ctx.fill();

    // Main body
    ctx.fillStyle = bodyGradient;

    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(8, -10);
    ctx.lineTo(9, 15);
    ctx.lineTo(0, 23);
    ctx.lineTo(-9, 15);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.shadowColor = enemy ? "#ff5685" : "#00eaff";
    ctx.shadowBlur = 12;
    ctx.fillStyle = enemy ? "#ffc0d1" : "#d9ffff";

    ctx.beginPath();
    ctx.ellipse(0, -10, 4.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing lines
    ctx.shadowBlur = 0;
    ctx.strokeStyle = enemy ? "#ff9ab5" : "#aaffff";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.lineTo(-23, 15);
    ctx.moveTo(7, 5);
    ctx.lineTo(23, 15);
    ctx.stroke();

    // Body center line
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 14);
    ctx.stroke();

    ctx.restore();
  },

  drawPlayer() {
    const p = this.player;
    if (!p) return;

    // Shield
    if (this.powers.shield > this.frame) {
      const pulse = 38 + Math.sin(this.frame * 0.12) * 3;

      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "#00eaff";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#00eaff";
      ctx.shadowBlur = 22;
      ctx.stroke();

      ctx.fillStyle = "rgba(0,234,255,0.07)";
      ctx.fill();
      ctx.restore();
    }

    // Ship
    this.drawFighter(p.x, p.y, 29, "#00eaff", "player");
  },

  // ENEMIES
  spawnEnemy() {
    const size = 17 + Math.random() * 7;

    this.enemies.push({
      x: 30 + Math.random() * Math.max(1, this.width - 60),
      y: -40,
      size,
      hp: this.level > 4 ? 2 : 1,
      speed: 1.7 + Math.random() * 1.3 + this.level * 0.12,
      color: Math.random() > 0.5 ? "#ff315c" : "#b34dff",
      wave: Math.random() * Math.PI * 2
    });
  },

  drawEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      e.y += e.speed;
      e.x += Math.sin(this.frame * 0.035 + e.wave) * 0.6;

      this.drawFighter(e.x, e.y, e.size, e.color, "enemy", Math.PI);

      let dead = false;

      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const bullet = this.bullets[j];

        if (Math.hypot(e.x - bullet.x, e.y - bullet.y) < e.size + 10) {
          this.bullets.splice(j, 1);
          e.hp -= bullet.damage;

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

      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 30) {
        this.enemies.splice(i, 1);
        this.explode(e.x, e.y, "#ff315c");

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

  // BOSS
  spawnBoss() {
    if (this.boss) return;

    this.enemies = [];

    const hp = 60 + this.level * 10;

    this.boss = {
      x: this.width / 2,
      y: 105,
      hp,
      maxHp: hp,
      direction: 1,
      speed: 2.2,
      cooldown: 50
    };

    $("powerInfo").textContent = "⚠ BOSS BATTLE ⚠";
  },

  bossShoot() {
    if (!this.boss || !this.player) return;

    const dx = this.player.x - this.boss.x;
    const dy = this.player.y - this.boss.y;
    const length = Math.hypot(dx, dy) || 1;

    [-55, 0, 55].forEach(offset => {
      this.enemyBullets.push({
        x: this.boss.x + offset,
        y: this.boss.y + 30,
        vx: dx / length * 2.5 + offset * 0.008,
        vy: dy / length * 2.5,
        size: 8
      });
    });
  },

  drawBoss() {
    const b = this.boss;
    if (!b) return;

    b.x += b.speed * b.direction;

    if (b.x > this.width - 110 || b.x < 110) {
      b.direction *= -1;
    }

    b.cooldown--;

    if (b.cooldown <= 0) {
      this.bossShoot();
      b.cooldown = 48;
    }

    ctx.save();
    ctx.translate(b.x, b.y);

    // Boss aura
    ctx.shadowColor = "#ff174f";
    ctx.shadowBlur = 25;

    // Side wings
    const wingGradient = ctx.createLinearGradient(0, -30, 0, 45);
    wingGradient.addColorStop(0, "#ff557d");
    wingGradient.addColorStop(1, "#50102f");

    ctx.fillStyle = wingGradient;

    ctx.beginPath();
    ctx.moveTo(-25, -15);
    ctx.lineTo(-105, 22);
    ctx.lineTo(-88, 47);
    ctx.lineTo(-25, 28);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(25, -15);
    ctx.lineTo(105, 22);
    ctx.lineTo(88, 47);
    ctx.lineTo(25, 28);
    ctx.closePath();
    ctx.fill();

    // Main armor
    const armor = ctx.createLinearGradient(0, -60, 0, 55);
    armor.addColorStop(0, "#ff7198");
    armor.addColorStop(0.4, "#a41e51");
    armor.addColorStop(1, "#30152e");

    ctx.fillStyle = armor;

    ctx.beginPath();
    ctx.moveTo(0, -57);
    ctx.lineTo(38, -25);
    ctx.lineTo(45, 27);
    ctx.lineTo(0, 53);
    ctx.lineTo(-45, 27);
    ctx.lineTo(-38, -25);
    ctx.closePath();
    ctx.fill();

    // Core
    ctx.fillStyle = "#ffb7d0";
    ctx.shadowColor = "#ff315c";
    ctx.shadowBlur = 22;

    ctx.beginPath();
    ctx.ellipse(0, -12, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Core center
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(0, -12, 4, 0, Math.PI * 2);
    ctx.fill();

    // Cannons
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#28152d";

    ctx.fillRect(-70, 12, 15, 33);
    ctx.fillRect(-7, 24, 14, 34);
    ctx.fillRect(55, 12, 15, 33);

    ctx.fillStyle = "#ff7b40";
    ctx.fillRect(-67, 39, 9, 9);
    ctx.fillRect(-4, 49, 8, 9);
    ctx.fillRect(58, 39, 9, 9);

    // Armor lines
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff8aaa";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(-30, 2);
    ctx.lineTo(-85, 27);
    ctx.moveTo(30, 2);
    ctx.lineTo(85, 27);
    ctx.stroke();

    ctx.restore();

    // Boss health
    const barWidth = Math.min(230, this.width - 50);
    const barX = (this.width - barWidth) / 2;

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(barX - 2, 34, barWidth + 4, 13);

    ctx.fillStyle = "#421528";
    ctx.fillRect(barX, 36, barWidth, 9);

    const hpWidth = barWidth * Math.max(0, b.hp / b.maxHp);

    const hpGradient = ctx.createLinearGradient(
      barX, 0, barX + barWidth, 0
    );

    hpGradient.addColorStop(0, "#ff174f");
    hpGradient.addColorStop(1, "#ff9b45");

    ctx.fillStyle = hpGradient;
    ctx.fillRect(barX, 36, hpWidth, 9);

    // Boss bullet collision
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];

      if (Math.hypot(bullet.x - b.x, bullet.y - b.y) < 85) {
        b.hp -= bullet.damage;
        this.bullets.splice(i, 1);

        this.explode(bullet.x, bullet.y, "#ff7b9f");

        if (b.hp <= 0) {
          this.explode(b.x, b.y, "#ff315c");
          this.explode(b.x - 35, b.y + 10, "#ff9b45");
          this.explode(b.x + 35, b.y - 10, "#ff315c");

          this.dropGift(b.x, b.y);
          this.boss = null;
          this.score += 500;
          this.nextBoss = this.frame + 1500;
          break;
        }
      }
    }
  },

  // BULLETS
  shoot() {
    if (!this.player) return;

    const triple = this.powers.triple > this.frame;
    const positions = triple ? [-1, 0, 1] : [0];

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

  drawBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];

      b.x += b.vx;
      b.y -= b.speed;

      ctx.save();

      ctx.shadowColor = "#00f6ff";
      ctx.shadowBlur = 15;

      const gradient = ctx.createLinearGradient(
        b.x, b.y, b.x, b.y + 18
      );

      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.5, "#00f6ff");
      gradient.addColorStop(1, "#087bff");

      ctx.fillStyle = gradient;
      ctx.fillRect(b.x - 2.5, b.y, 5, 18);

      ctx.restore();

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

      ctx.save();
      ctx.fillStyle = "#ff572e";
      ctx.shadowColor = "#ff3300";
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < 28) {
        this.enemyBullets.splice(i, 1);

        if (
          this.powers.shield <= this.frame &&
          this.frame - this.lastHit > 35
        ) {
          this.health = Math.max(0, this.health - 12);
          this.lastHit = this.frame;
          this.explode(this.player.x, this.player.y, "#ff6347");
        }
        continue;
      }

      if (
        b.y > this.height + 30 ||
        b.y < -30 ||
        b.x < -30 ||
        b.x > this.width + 30
      ) {
        this.enemyBullets.splice(i, 1);
      }
    }
  },

  // EXPLOSIONS
  explode(x, y, color = "#00eaff") {
    for (let i = 0; i < 16; i++) {
      if (this.particles.length > 140) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 20 + Math.random() * 15,
        maxLife: 35,
        size: 2 + Math.random() * 3,
        color
      });
    }

    if (window.SSX) SSX.playTone(120, 0.07);
  },

  drawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.x += p.vx;
      p.y += p.vy;
      p.life--;

      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 9;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  },

  // POWER UPS
  dropGift(x, y) {
    if (Math.random() > 0.28) return;

    const types = ["triple", "shield", "health", "rapid"];
    const type = types[Math.floor(Math.random() * types.length)];

    this.gifts.push({ x, y, type, speed: 2 });
  },

  activateGift(type) {
    if (type === "triple") this.powers.triple = this.frame + 600;
    if (type === "shield") this.powers.shield = this.frame + 600;
    if (type === "rapid") this.powers.rapid = this.frame + 600;

    if (type === "health") {
      this.health = Math.min(100, this.health + 30);
    }

    if (window.SSX) SSX.playTone(900, 0.15);

    this.updateHUD();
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

      ctx.save();
      ctx.font = "27px Arial";
      ctx.textAlign = "center";
      ctx.shadowColor = "#ffff00";
      ctx.shadowBlur = 15;

      ctx.fillText(icons[g.type], g.x, g.y);
      ctx.restore();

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

  // HUD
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
      this.boss
        ? "⚠ BOSS BATTLE ⚠"
        : "POWER: " + (active.length ? active.join(" + ") : "NORMAL");
  },

  // PAUSE
  pause() {
    if (!this.running || this.paused) return;

    this.paused = true;

    this.keys.left = false;
    this.keys.right = false;
    this.keys.fire = false;

    cancelAnimationFrame(this.animation);

    $("pauseScreen").style.display = "flex";
  },

  resume() {
    if (!this.running || !this.paused) return;

    this.paused = false;
    $("pauseScreen").style.display = "none";

    cancelAnimationFrame(this.animation);
    this.loop();
  },

  // GAME OVER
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

  // MAIN GAME LOOP
  loop() {
    if (!this.running || this.paused) return;

    this.frame++;

    this.drawBackground();
    this.drawStars();

    if (this.keys.left) this.player.x -= this.player.speed;
    if (this.keys.right) this.player.x += this.player.speed;

    this.player.x = Math.max(
      30,
      Math.min(this.width - 30, this.player.x)
    );

    this.drawPlayer();

    const shotDelay = this.powers.rapid > this.frame ? 5 : 11;

    if (this.frame - this.lastShot >= shotDelay) {
      this.shoot();
      this.lastShot = this.frame;
    }

    this.drawBullets();

    if (
      this.frame - this.lastEnemy >
      Math.max(20, 55 - this.level * 2)
    ) {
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

// RESIZE

window.addEventListener("resize", () => {
  if (SSXGame.running) {
    SSXGame.resize();

    if (SSXGame.player) {
      SSXGame.player.x = Math.max(
        30,
        Math.min(SSXGame.width - 30, SSXGame.player.x)
      );

      SSXGame.player.y = Math.max(
        35,
        Math.min(SSXGame.height - 35, SSXGame.player.y)
      );
    }
  }
});
