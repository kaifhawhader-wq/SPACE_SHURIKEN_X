
const startBtn = document.getElementById("startBtn");
const aboutBtn = document.getElementById("aboutBtn");

startBtn.addEventListener("click", () => {
  alert("SPACE SHURIKEN X is launching!");
});

aboutBtn.addEventListener("click", () => {
  alert(
    "SPACE SHURIKEN X\n" +
    "A futuristic space shooter game.\n" +
    "Defend the galaxy!"
  );
});

console.log("SPACE SHURIKEN X Loaded Successfully!");
