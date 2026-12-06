export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  down: { x: 0, y: 1 },
  right: { x: 1, y: 0 },
};

const isOpen = (maze, x, y) => maze[y]?.[x] === ".";

export class Player {
  constructor(x, y) {
    this.start = { x, y };
    this.speed = 5.2;
    this.reset();
  }

  reset() {
    this.x = this.start.x;
    this.y = this.start.y;
    this.direction = { x: 0, y: 0 };
    this.queuedDirection = DIRECTIONS.left;
    this.next = null;
    this.progress = 0;
    this.animationTime = 0;
  }

  queueDirection(direction) {
    if (DIRECTIONS[direction]) this.queuedDirection = DIRECTIONS[direction];
  }

  update(delta, maze, onEnter) {
    this.animationTime += delta;
    let distance = delta * this.speed;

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
          onEnter(this.x, this.y);
        }
        continue;
      }

      if (isOpen(maze, this.x + this.queuedDirection.x, this.y + this.queuedDirection.y)) {
        this.direction = this.queuedDirection;
      } else if (!isOpen(maze, this.x + this.direction.x, this.y + this.direction.y)) {
        this.direction = { x: 0, y: 0 };
        break;
      }

      const nextX = this.x + this.direction.x;
      const nextY = this.y + this.direction.y;
      if (!this.direction.x && !this.direction.y || !isOpen(maze, nextX, nextY)) break;
      this.next = { x: nextX, y: nextY };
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
