
const game = document.getElementById("game");
const startBtn = document.getElementById("startBtn");
const aboutBtn = document.getElementById("aboutBtn");

startBtn.onclick = startSpaceGame;
aboutBtn.onclick = () => alert("SPACE SHURIKEN X\nDefend the galaxy!");

function startSpaceGame() {
  game.innerHTML = `
    <div id="hud" style="display:flex;justify-content:space-around;color:white;padding:12px;background:#101027;font-family:Arial">
      <span>SCORE: <b id="score">0</b></span>
      <span>BEST: <b id="best">0</b></span>
      <span>❤️ <b id="health">100</b></span>
    </div>
    <div style="height:8px;background:#333">
      <div id="healthBar" style="height:8px;width:100%;background:#00ff88"></div>
    </div>
    <div id="bossInfo" style="display:none;color:white;text-align:center;padding:5px">
      BOSS HEALTH
      <div style="height:8px;background:#333">
        <div id="bossBar" style="height:8px;width:100%;background:red"></div>
      </div>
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

  let player = {x:canvas.width/2,y:canvas.height-70};
  let bullets = [], enemies = [], stars = [], particles = [];
  let score = 0, health = 100, boss = null;
  let running = true, frame = 0;

  let best = Number(localStorage.getItem("ssxBest") || 0);
  document.getElementById("best").textContent = best;

  for(let i=0;i<100;i++){
    stars.push({
      x:Math.random()*canvas.width,
      y:Math.random()*canvas.height,
      speed:1+Math.random()*3
    });
  }

  function shoot(){
    if(!running)return;
    bullets.push({x:player.x,y:player.y-20});
  }

  function spawnEnemy(){
    enemies.push({
      x:30+Math.random()*(canvas.width-60),
      y:-30,
      speed:2+Math.random()*2,
      hp:1
    });
  }

  function spawnBoss(){
    boss={
      x:canvas.width/2,
      y:85,
      hp:30,
      maxHp:30,
      direction:1,
      speed:2
    };
    document.getElementById("bossInfo").style.display="block";
  }

  function boom(x,y){
    for(let i=0;i<22;i++){
      let a=Math.random()*Math.PI*2;
      let s=1+Math.random()*5;
      particles.push({
        x,y,
        vx:Math.cos(a)*s,
        vy:Math.sin(a)*s,
        life:30,
        color:Math.random()>.5?"#ff9900":"#00ffff"
      });
    }
  }

  function updateHUD(){
    document.getElementById("score").textContent=score;
    document.getElementById("health").textContent=health;
    document.getElementById("healthBar").style.width=health+"%";
  }

  function endGame(){
    running=false;
    clearInterval(enemyTimer);
    clearInterval(shootTimer);
    document.getElementById("finalScore").textContent="YOUR SCORE: "+score;
    document.getElementById("gameOver").style.display="block";
    document.getElementById("screen").style.display="none";
  }

  function draw(){
    if(!running)return;
    frame++;

    ctx.fillStyle="#080817";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    // Stars
    stars.forEach(s=>{
      s.y+=s.speed;
      if(s.y>canvas.height){
        s.y=0;
        s.x=Math.random()*canvas.width;
      }
      ctx.fillStyle="white";
      ctx.globalAlpha=.5;
      ctx.fillRect(s.x,s.y,2,2);
    });
    ctx.globalAlpha=1;

    // Player
    ctx.save();
    ctx.shadowColor="#00ffff";
    ctx.shadowBlur=25;
    ctx.font="42px Arial";
    ctx.textAlign="center";
    ctx.fillText("🚀",player.x,player.y);
    ctx.restore();

    // Bullets
    bullets.forEach((b,i)=>{
      b.y-=9;
      ctx.save();
      ctx.shadowColor="#00ffff";
      ctx.shadowBlur=15;
      ctx.fillStyle="#00ffff";
      ctx.fillRect(b.x-3,b.y,6,18);
      ctx.restore();
      if(b.y<0)bullets.splice(i,1);
    });

    // Enemies
    enemies.forEach((e,i)=>{
      e.y+=e.speed;
      ctx.font="32px Arial";
      ctx.textAlign="center";
      ctx.fillText("👾",e.x,e.y);

      for(let j=bullets.length-1;j>=0;j--){
        let b=bullets[j];
        if(Math.abs(b.x-e.x)<25&&Math.abs(b.y-e.y)<25){
          boom(e.x,e.y);
          enemies.splice(i,1);
          bullets.splice(j,1);
          score+=10;
          updateHUD();
          break;
        }
      }

      if(enemies[i]&&Math.abs(player.x-e.x)<32&&Math.abs(player.y-e.y)<32){
        boom(e.x,e.y);
        enemies.splice(i,1);
        health=Math.max(0,health-10);
        updateHUD();
      }

      if(enemies[i]&&e.y>canvas.height)enemies.splice(i,1);
    });

    // Boss
    if(boss){
      boss.x+=boss.speed*boss.direction;
      if(boss.x>canvas.width-45||boss.x<45)boss.direction*=-1;

      ctx.font="55px Arial";
      ctx.textAlign="center";
      ctx.shadowColor="red";
      ctx.shadowBlur=20;
      ctx.fillText("👹",boss.x,boss.y);
      ctx.shadowBlur=0;

      for(let i=bullets.length-1;i>=0;i--){
        let b=bullets[i];
        if(Math.abs(b.x-boss.x)<40&&Math.abs(b.y-boss.y)<40){
          bullets.splice(i,1);
          boss.hp--;
          document.getElementById("bossBar").style.width=
            Math.max(0,boss.hp/boss.maxHp*100)+"%";

          if(boss.hp<=0){
            boom(boss.x,boss.y);
            boss=null;
            score+=500;
            updateHUD();
            document.getElementById("bossInfo").style.display="none";
          }
        }
      }
    }

    // Particles
    particles.forEach((p,i)=>{
      p.x+=p.vx;
      p.y+=p.vy;
      p.life--;
      ctx.globalAlpha=p.life/30;
      ctx.fillStyle=p.color;
      ctx.fillRect(p.x,p.y,5,5);
      if(p.life<=0)particles.splice(i,1);
    });
    ctx.globalAlpha=1;

    if(health<=0){
      endGame();
      return;
    }

    requestAnimationFrame(draw);
  }

  const enemyTimer=setInterval(()=>{
    if(running&&!boss)spawnEnemy();
  },850);

  const shootTimer=setInterval(shoot,280);

  const bossTimer=setInterval(()=>{
    if(running&&!boss)spawnBoss();
  },20000);

  function move(e){
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    let x=e.clientX-rect.left;
    player.x=Math.max(25,Math.min(canvas.width-25,x));
  }

  canvas.addEventListener("pointermove",e=>{
    if(e.buttons||e.pointerType==="touch")move(e);
  });

  canvas.addEventListener("pointerdown",move);

  document.getElementById("exitBtn").onclick=()=>{
    running=false;
    clearInterval(enemyTimer);
    clearInterval(shootTimer);
    clearInterval(bossTimer);
    location.reload();
  };

  document.getElementById("restartBtn").onclick=startSpaceGame;
  document.getElementById("menuBtn").onclick=()=>location.reload();

  const originalDraw=draw;
  const safeDraw=()=>{
    if(!running)return;
    originalDraw();
  };

  const saveScore=()=>{
    if(score>best){
      localStorage.setItem("ssxBest",score);
    }
  };

  const observer=setInterval(()=>{
    if(!running){
      saveScore();
      clearInterval(observer);
    }
  },200);

  draw();
}
