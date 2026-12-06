# PacJaina

## Play the game

Open a terminal in the repository and serve the files over HTTP so the browser
can load the game's JavaScript modules:

```sh
python3 -m http.server 8000
```

then open `http://localhost:8000/pacman-game/`. Use the arrow keys or WASD to
move, Space to pause, and the on-screen arrows on touch devices. PacJaina's
animation frames are in `pacman-game/assets/pacman/`.
