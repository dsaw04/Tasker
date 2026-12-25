/** The days and leaves of the calendar on the auth pages. Knows nothing of the DOM. */

export const DAYS_PER_WEEK = 7;
export const TILE = 64;
/** From one leaf to the next: a tile and the gap after it. */
export const STEP = 76;

/** The weeks when the page opens, as in the artwork: x is done, o is today. */
const FIRST_WEEKS = [
  "xx--xxx",
  "-xxx-xx",
  "x-xx--x",
  "xx-xxx-",
  "-xxxx-x",
  "xxxxxxx",
  "xxxxo--",
];
const SECONDS_PER_DAY = 4.5;
/** Seconds until all leaves have started to grow. */
const SPROUT_SPREAD = 1.3;
/** Degrees a leaf is still folded away when it starts to grow. */
const FOLD = 55;
const MAX_ANGLE = 38;
/** Seconds the old week gets to blow away before the others move up. */
const SCROLL_WAIT = 0.6;

interface Leaf {
  /** Seconds until it starts to grow. */
  wait: number;
  size: number;
  growth: number;
  /** From 0, today's colour, to 1, the colour of a day that is done. */
  done: number;
  /** Degrees around the stem, clockwise. */
  angle: number;
  spin: number;
  /** Seconds since the wind took it, or negative while it is about to. */
  loose: number | null;
}

interface Gust {
  age: number;
  strength: number;
}

export interface LeafPose {
  x: number;
  y: number;
  angle: number;
  size: number;
  opacity: number;
  done: number;
}

const columnOf = (day: number) => day % DAYS_PER_WEEK;
const weekOf = (day: number) => Math.floor(day / DAYS_PER_WEEK);
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Wind blows through the leaves, the pointer bends them, and each few seconds
 * a day gets done. A finished week blows away to make room for a new one.
 */
export class LeafCalendar {
  readonly weekCount: number;
  private today: number;
  private dayTime = 0;
  private readonly leaves = new Map<number, Leaf>();
  private gusts: Gust[] = [];
  private time = 0;
  private nextGust = 3.2;
  private firstWeek = 0;
  /** The week at the top, with a fraction while the weeks move up. */
  private scroll = 0;
  private scrollSpeed = 0;
  private scrollWait = 0;

  constructor(weekCount: number) {
    const pattern = FIRST_WEEKS.slice(-weekCount).join("");
    this.weekCount = weekCount;
    this.today = pattern.indexOf("o");

    for (let day = 0; day <= this.today; day++) {
      if (pattern[day] === "-") continue;
      this.sprout(day, 0.15 + (day / this.today) * SPROUT_SPREAD);
    }
  }

  /** The days that have a leaf. */
  get days() {
    return this.leaves.keys();
  }

  /** The weeks to draw, with one more than fits while they move up. */
  get weeks() {
    const first = Math.floor(this.scroll);
    const count = this.weekCount + (this.scroll > first ? 1 : 0);
    return Array.from({ length: count }, (_, index) => first + index);
  }

  /** Whether there is only a little air, which needs fewer frames. */
  get isCalm() {
    if (this.gusts.length > 0 || this.scroll !== this.firstWeek) return false;
    for (const leaf of this.leaves.values()) {
      const isMoving = Math.abs(leaf.spin) > 14 || Math.abs(leaf.growth) > 0.05;
      if (isMoving || leaf.wait > 0 || leaf.loose !== null) return false;
    }
    return true;
  }

  /** Puts everything in its place at once, to stop there. */
  settle() {
    this.scroll = this.firstWeek;
    for (const [day, leaf] of this.leaves) {
      if (leaf.loose !== null) this.leaves.delete(day);
      Object.assign(leaf, { wait: 0, size: 1, growth: 0, angle: 0, spin: 0 });
      leaf.done = day < this.today ? 1 : 0;
    }
  }

  private sprout(day: number, wait: number) {
    this.leaves.set(day, {
      wait,
      size: 0,
      growth: 0,
      done: day < this.today ? 1 : 0,
      angle: 0,
      spin: 0,
      loose: null,
    });
  }

  private finishToday() {
    this.pop(this.today);
    this.today += 1;

    const isNewWeek = columnOf(this.today) === 0;
    if (isNewWeek) this.startAt(weekOf(this.today) - this.weekCount + 1);
    this.sprout(this.today, isNewWeek ? 1.2 : 0.3);
  }

  /** Sends wind through the leaves, from the left. */
  gust(strength = 1) {
    this.gusts.push({ age: 0, strength });
  }

  /** Bounces a leaf and pushes the ones around it away. */
  private pop(day: number) {
    const popped = this.leaves.get(day);
    if (popped) popped.growth += 4.5;

    for (const [other, leaf] of this.leaves) {
      const right = columnOf(other) - columnOf(day);
      const down = weekOf(other) - weekOf(day);
      const distance = Math.hypot(right, down);
      if (distance === 0) continue;
      leaf.spin +=
        ((right + down) / distance) * 130 * Math.exp(-distance / 1.3);
    }
  }

  /** Bends the leaves around a point that something moved past. */
  brush(x: number, y: number, moveX: number, moveY: number) {
    const push = clamp(moveX + moveY, -60, 60) * 2.4;

    for (const [day, leaf] of this.leaves) {
      const { x: stemX, y: stemY } = this.stemOf(day);
      const distance = Math.hypot(stemX + TILE / 2 - x, stemY - TILE / 2 - y);
      leaf.spin += push * Math.exp(-((distance / 70) ** 2));
    }
  }

  /** Lets the weeks before this one blow away. */
  private startAt(week: number) {
    this.firstWeek = week;
    this.scrollWait = SCROLL_WAIT;
    this.gust(1.5);

    for (const [day, leaf] of this.leaves) {
      if (weekOf(day) < week) leaf.loose ??= -columnOf(day) * 0.06;
    }
  }

  step(seconds: number) {
    // After a pause, e.g. in a hidden tab, carry on instead of catching up.
    const dt = Math.min(seconds, 1 / 20);
    this.time += dt;

    this.dayTime += dt;
    if (this.dayTime > SECONDS_PER_DAY) {
      this.dayTime = 0;
      this.finishToday();
    }

    this.nextGust -= dt;
    if (this.nextGust <= 0) {
      this.gust(0.7 + Math.random() * 0.5);
      this.nextGust = 5.5 + Math.random() * 3;
    }
    for (const gust of this.gusts) gust.age += dt;
    this.gusts = this.gusts.filter((gust) => gust.age < 2.4);

    this.scrollWait -= dt;
    if (this.scrollWait <= 0) {
      const pull = (this.firstWeek - this.scroll) * 90;
      this.scrollSpeed += (pull - this.scrollSpeed * 15) * dt;
      this.scroll += this.scrollSpeed * dt;
      const isThere =
        Math.abs(this.firstWeek - this.scroll) < 0.001 &&
        Math.abs(this.scrollSpeed) < 0.01;
      if (isThere) {
        this.scroll = this.firstWeek;
        this.scrollSpeed = 0;
      }
    }

    for (const [day, leaf] of this.leaves) {
      if (leaf.loose !== null) {
        leaf.loose += dt;
        if (leaf.loose > 2) this.leaves.delete(day);
      }
      if (day < this.today) leaf.done = Math.min(1, leaf.done + dt * 2);
      leaf.wait -= dt;
      if (leaf.wait > 0) continue;

      leaf.growth += ((1 - leaf.size) * 170 - leaf.growth * 13) * dt;
      leaf.size = Math.max(0, leaf.size + leaf.growth * dt);

      leaf.spin += (this.windAt(day) - leaf.angle * 60 - leaf.spin * 3.4) * dt;
      leaf.angle = clamp(leaf.angle + leaf.spin * dt, -MAX_ANGLE, MAX_ANGLE);
    }
  }

  /** Where to draw a leaf, or null when it isn't there (any more). */
  poseOf(day: number): LeafPose | null {
    const leaf = this.leaves.get(day);
    if (!leaf || leaf.wait > 0) return null;

    const { x, y: rowY } = this.stemOf(day);
    // The wind takes it from the top row, so it no longer moves with its week.
    const y = leaf.loose === null ? rowY : TILE;
    const angle = leaf.angle - (1 - Math.min(leaf.size, 1)) * FOLD;
    const loose = Math.max(0, leaf.loose ?? 0);

    return {
      x: x + 110 * loose + 260 * loose ** 2,
      y: y - 35 * loose - 14 * Math.sin(loose * 6),
      angle: angle + 170 * loose,
      size: leaf.size * (1 - loose * 0.25),
      opacity: clamp(1.2 - loose, 0, 1),
      done: leaf.done,
    };
  }

  /** How far down a week is, in rows. */
  rowOf(week: number) {
    return week - this.scroll;
  }

  private stemOf(day: number) {
    return {
      x: columnOf(day) * STEP,
      y: this.rowOf(weekOf(day)) * STEP + TILE,
    };
  }

  private windAt(day: number) {
    const column = columnOf(day);
    const row = this.rowOf(weekOf(day));
    // Always a little air, never in step.
    let wind =
      55 * Math.sin(this.time * 1.1 - column * 0.55 - row * 0.8) +
      33 * Math.sin(this.time * 2.3 + column * 1.7 + row * 2.9);

    for (const { age, strength } of this.gusts) {
      // Reaches the top left first and rolls on from there.
      const since = age - (column + row * 0.7) * 0.13;
      if (since <= 0 || since >= 1.1) continue;
      const flutter = 0.75 + 0.25 * Math.sin(since * 22 + column * 2 + row);
      wind += 850 * strength * Math.sin((since / 1.1) * Math.PI) ** 2 * flutter;
    }
    return wind;
  }
}
