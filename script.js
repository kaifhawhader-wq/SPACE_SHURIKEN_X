
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  function initializeGame() {
    if (!window.SSXGame) {
      alert("Game Engine Load Failed! Check game.js");
      return;
    }

    const game = window.SSXGame;

    const required = [
      "menu", "game", "canvas", "startBtn", "aboutBtn",
      "aboutScreen", "closeAboutBtn", "pauseBtn",
      "pauseScreen", "resumeBtn", "restartBtn", "homeBtn",
      "gameOver", "playAgainBtn", "gameHomeBtn", "hud",
      "score", "best", "health", "healthBar",
      "powerInfo", "finalScore"
    ];

    for (const id of required) {
      if (!$(id)) {
        console.error("Missing HTML element:", id);
        alert("HTML Error: Missing " + id);
        return;
      }
    }

    const SSX = {
      sound: true,
      audio: null,

      playTone(frequency = 500, duration = 0.08) {
        if (!this.sound) return;

        try {
          const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

          if (!AudioContextClass) return;

          if (!this.audio) {
            this.audio = new AudioContextClass();
          }

          if (this.audio.state === "suspended") {
            this.audio.resume();
          }

          const oscillator = this.audio.createOscillator();
          const gain = this.audio.createGain();

          oscillator.type = "sine";
          oscillator.frequency.value = frequency;

          gain.gain.setValueAtTime(0.08, this.audio.currentTime);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            this.audio.currentTime + duration
          );

          oscillator.connect(gain);
          gain.connect(this.audio.destination);

          oscillator.start();
          oscillator.stop(this.audio.currentTime + duration);

        } catch (error) {
          console.log("Audio unavailable:", error);
        }
      },

      toggleSound() {
        this.sound = !this.sound;

        const button = $("soundBtn");
        if (button) {
          button.textContent = this.sound ? "🔊" : "🔇";
        }
      }
    };

    window.SSX = SSX;

    // SOUND BUTTON
    let soundBtn = $("soundBtn");

    if (!soundBtn) {
      soundBtn = document.createElement("button");
      soundBtn.id = "soundBtn";
      soundBtn.className = "small-btn";
      soundBtn.type = "button";
      soundBtn.textContent = "🔊";

      $("hud").insertBefore(soundBtn, $("pauseBtn"));
    }

    soundBtn.addEventListener("click", () => {
      SSX.toggleSound();
    });

    // START GAME
    $("startBtn").addEventListener("click", () => {
      $("menu").style.display = "none";
      game.start();
    });

    // ABOUT
    $("aboutBtn").addEventListener("click", () => {
      $("aboutScreen").style.display = "flex";
    });

    $("closeAboutBtn").addEventListener("click", () => {
      $("aboutScreen").style.display = "none";
    });

    // PAUSE
    $("pauseBtn").addEventListener("click", () => {
      game.pause();
    });

    // RESUME
    $("resumeBtn").addEventListener("click", () => {
      game.resume();
    });

    // RESTART
    function restartGame() {
      $("pauseScreen").style.display = "none";
      $("gameOver").style.display = "none";
      game.start();
    }

    $("restartBtn").addEventListener("click", restartGame);
    $("playAgainBtn").addEventListener("click", restartGame);

    // MAIN MENU
    function returnToMenu() {
      game.running = false;
      game.paused = false;

      cancelAnimationFrame(game.animation);

      game.keys = {
        left: false,
        right: false,
        fire: false
      };

      $("game").style.display = "none";
      $("pauseScreen").style.display = "none";
      $("gameOver").style.display = "none";
      $("menu").style.display = "flex";
    }

    $("homeBtn").addEventListener("click", returnToMenu);
    $("gameHomeBtn").addEventListener("click", returnToMenu);

    // MOBILE TOUCH CONTROL
    const canvas = $("canvas");
    let dragging = false;
    let activePointer = null;

    function movePlayer(event) {
      if (!game.player) return;

      const rect = canvas.getBoundingClientRect();

      const x = event.clientX - rect.left;

      game.player.x = Math.max(
        30,
        Math.min(game.width - 30, x)
      );
    }

    canvas.addEventListener("pointerdown", event => {
      if (!game.running || game.paused) return;

      dragging = true;
      activePointer = event.pointerId;

      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (error) {}

      movePlayer(event);
    });

    canvas.addEventListener("pointermove", event => {
      if (
        !dragging ||
        activePointer !== event.pointerId ||
        !game.running ||
        game.paused
      ) return;

      movePlayer(event);
    });

    function stopDragging(event) {
      if (
        activePointer !== null &&
        event.pointerId !== activePointer
      ) return;

      dragging = false;
      activePointer = null;
    }

    canvas.addEventListener("pointerup", stopDragging);
    canvas.addEventListener("pointercancel", stopDragging);
    canvas.addEventListener("lostpointercapture", stopDragging);

    // KEYBOARD CONTROL
    document.addEventListener("keydown", event => {
      if (!game.running || game.paused) return;

      const key = event.key.toLowerCase();

      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        key === "a" ||
        key === "d"
      ) {
        event.preventDefault();
      }

      if (event.key === "ArrowLeft" || key === "a") {
        game.keys.left = true;
      }

      if (event.key === "ArrowRight" || key === "d") {
        game.keys.right = true;
      }
    });

    document.addEventListener("keyup", event => {
      const key = event.key.toLowerCase();

      if (event.key === "ArrowLeft" || key === "a") {
        game.keys.left = false;
      }

      if (event.key === "ArrowRight" || key === "d") {
        game.keys.right = false;
      }
    });

    // AUTO PAUSE
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && game.running && !game.paused) {
        game.pause();
      }
    });

    // STOP DRAG ON PAUSE
    $("pauseBtn").addEventListener("click", () => {
      dragging = false;
      activePointer = null;
    });

    $("resumeBtn").addEventListener("click", () => {
      dragging = false;
      activePointer = null;
    });

    console.log("SPACE SHURIKEN X SYSTEM READY");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeGame);
  } else {
    initializeGame();
  }

})();
