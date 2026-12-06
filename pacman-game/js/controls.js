import { DIRECTIONS } from "./player.js";

const keys = {
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowDown: "down",
  s: "down",
  S: "down",
  ArrowRight: "right",
  d: "right",
  D: "right",
};

export function bindControls(player, { togglePause, restart }) {
  const gameOverlay = document.querySelector("#game-overlay");
  const onKeyDown = event => {
    const direction = keys[event.key];
    if (direction) {
      event.preventDefault();
      player.queueDirection(direction);
    } else if (event.code === "Space") {
      event.preventDefault();
      togglePause();
    } else if (event.key === "Enter" && !gameOverlay.hidden) {
      restart();
    }
  };

  document.addEventListener("keydown", onKeyDown);
  document.querySelectorAll("[data-direction]").forEach(button => {
    button.addEventListener("click", () => {
      const direction = button.dataset.direction;
      if (DIRECTIONS[direction]) player.queueDirection(direction);
    });
  });
  document.querySelector("#restart-button").addEventListener("click", restart);
  document.querySelector("#overlay-restart").addEventListener("click", restart);
  return () => document.removeEventListener("keydown", onKeyDown);
}
