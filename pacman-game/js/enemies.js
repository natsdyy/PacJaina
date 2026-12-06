import { DIRECTIONS } from "./player.js";

const directionEntries = Object.entries(DIRECTIONS);
const isOpen = (maze, x, y) => maze[y]?.[x] === ".";
const keyFor = (x, y) => `${x},${y}`;

function distanceFrom(maze, startX, startY, targetX, targetY) {
  const queue = [{ x: startX, y: startY, distance: 0 }];
  const visited = new Set([keyFor(startX, startY)]);

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (current.x === targetX && current.y === targetY) return current.distance;
    for (const [, direction] of directionEntries) {
      const x = current.x + direction.x;
      const y = current.y + direction.y;
      const key = keyFor(x, y);
      if (isOpen(maze, x, y) && !visited.has(key)) {
        visited.add(key);
        queue.push({ x, y, distance: current.distance + 1 });
      }
    }
  }
  return Number.POSITIVE_INFINITY;
}

class Ghost {
  constructor(x, y, color, index) {
    this.start = { x, y };
    this.color = color;
    this.index = index;
    this.reset();
  }

  reset() {
    this.x = this.start.x;
    this.y = this.start.y;
    this.direction = { x: 0, y: 0 };
    this.next = null;
    this.progress = 0;
  }

  chooseDirection(maze, target, frightened) {
    const reverse = { x: -this.direction.x, y: -this.direction.y };
    let choices = directionEntries
      .map(([, direction]) => direction)
      .filter(direction => isOpen(maze, this.x + direction.x, this.y + direction.y));

    if (choices.length > 1) {
      const withoutReverse = choices.filter(direction => direction.x !== reverse.x || direction.y !== reverse.y);
      if (withoutReverse.length) choices = withoutReverse;
    }
    if (!choices.length) return null;

    if (frightened) return choices[Math.floor(Math.random() * choices.length)];
    choices.sort((a, b) =>
      distanceFrom(maze, this.x + a.x, this.y + a.y, target.x, target.y)
      - distanceFrom(maze, this.x + b.x, this.y + b.y, target.x, target.y));
    const bestDistance = distanceFrom(maze, this.x + choices[0].x, this.y + choices[0].y, target.x, target.y);
    const bestChoices = choices.filter(direction =>
      distanceFrom(maze, this.x + direction.x, this.y + direction.y, target.x, target.y) === bestDistance);
    return bestChoices[Math.floor(Math.random() * bestChoices.length)];
  }

  update(delta, maze, target, frightened, speed) {
    let distance = delta * speed;
    while (distance > 0) {
      if (this.next) {
        const step = Math.min(distance, 1 - this.progress);
        this.progress += step;
        distance -= step;
        if (this.progress >= 1) {
          this.x = this.next.x;
          this.y = this.next.y;
          this.next = null;
          this.progress = 0;
        }
        continue;
      }

      const direction = this.chooseDirection(maze, target, frightened);
      if (!direction) break;
      this.direction = direction;
      this.next = { x: this.x + direction.x, y: this.y + direction.y };
    }
  }

  getPosition() {
    return this.next
      ? {
          x: this.x + (this.next.x - this.x) * this.progress,
          y: this.y + (this.next.y - this.y) * this.progress,
        }
      : { x: this.x, y: this.y };
  }
}

export class EnemyManager {
  constructor() {
    this.spawns = [
      [8, 7, "#ff6d9d"],
      [9, 7, "#66d9ff"],
      [10, 7, "#ff9f70"],
      [9, 6, "#c996ff"],
    ];
    this.ghosts = this.spawns.map(([x, y, color], index) => new Ghost(x, y, color, index));
  }

  reset() {
    this.ghosts.forEach(ghost => ghost.reset());
  }

  update(delta, maze, target, frightened, level) {
    this.ghosts.forEach(ghost => {
      ghost.update(delta, maze, target, frightened, 2.65 + Math.min(level - 1, 5) * 0.12);
    });
  }

  respawn(ghost) {
    ghost.reset();
  }
}
