
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  function initializeGame() {
    if (!window.SSXGame) {
      alert("Game Engine Load Failed! Check game.js");
      return;
    }

    const game = window.SSXGame;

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
        $("soundBtn").textContent = this.sound ? "🔊" : "🔇";
      }
    };

    window.SSX = SSX;

    // REQUIRED HTML ELEMENTS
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

    // MOBILE TOUCH CONTROL: DRAG TO MOVE
    const canvas = $("canvas");
    let dragging = false;

    canvas.addEventListener("pointerdown", event => {
      if (!game.running || game.paused) return;

      dragging = true;
      canvas.setPointerCapture(event.pointerId);

      const rect = canvas.getBoundingClientRect();

      game.player.x = Math.max(
        25,
        Math.min(game.width - 25, event.clientX - rect.left)
      );
    });

    canvas.addEventListener("pointermove", event => {
      if (!dragging || !game.running || game.paused) return;

      const rect = canvas.getBoundingClientRect();

      game.player.x = Math.max(
        25,
        Math.min(game.width - 25, event.clientX - rect.left)
      );
    });

    function stopDragging() {
      dragging = false;
    }

    canvas.addEventListener("pointerup", stopDragging);
    canvas.addEventListener("pointercancel", stopDragging);
    canvas.addEventListener("lostpointercapture", stopDragging);

    // KEYBOARD CONTROLS
    document.addEventListener("keydown", event => {
      if (!game.running || game.paused) return;

      if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
      }

      if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
      ) {
        game.keys.left = true;
      }

      if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
      ) {
        game.keys.right = true;
      }
    });

    document.addEventListener("keyup", event => {
      if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
      ) {
        game.keys.left = false;
      }

      if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
      ) {
        game.keys.right = false;
      }
    });

    // SOUND BUTTON
    const soundBtn = document.createElement("button");

    soundBtn.id = "soundBtn";
    soundBtn.className = "small-btn";
    soundBtn.textContent = "🔊";
    soundBtn.type = "button";

    $("hud").insertBefore(soundBtn, $("pauseBtn"));

    soundBtn.addEventListener("click", () => {
      SSX.toggleSound();
    });

    // AUTO PAUSE WHEN LEAVING THE GAME
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && game.running && !game.paused) {
        game.pause();
      }
    });

    console.log("SPACE SHURIKEN X SYSTEM READY");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeGame
    );
  } else {
    initializeGame();
  }

})();
