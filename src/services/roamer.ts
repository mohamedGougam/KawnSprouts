/** Walking for friends and animals: real routes around solid things, and short strolls while waiting. */
import type { WorldPosition } from '../models';
import { getObstacles } from './obstacles';
import { getTerrainAt } from './worldNavService';

export type Ground = 'land' | 'water' | 'any';
const CELL = 24;
const SIZE = 3600 / CELL;

/** Can a body of this radius (map pixels) stand here? */
export function isFree(p: WorldPosition, radius: number, ground: Ground): boolean {
  const t = getTerrainAt(p);
  // "blocked" also marks solid tiles, so solids are checked exactly below
  if (ground === 'water' && t !== 'water') return false;
  if (ground === 'land' && t === 'water') return false;
  if (p.x < 60 || p.y < 60 || p.x > 3540 || p.y > 3540) return false;
  const extra = radius - 20; // obstacles already include 20px of body
  return !getObstacles().some((o) => Math.abs(p.x - o.x) < o.halfW + extra && Math.abs(p.y - o.y) < o.halfD + extra);
}

const centre = (i: number): WorldPosition => ({ x: (i % SIZE) * CELL + CELL / 2, y: Math.floor(i / SIZE) * CELL + CELL / 2 });
const cellOf = (p: WorldPosition) => Math.floor(p.y / CELL) * SIZE + Math.floor(p.x / CELL);

export function nearestFree(p: WorldPosition, radius: number, ground: Ground): WorldPosition | null {
  if (isFree(p, radius, ground)) return p;
  for (let d = CELL; d <= CELL * 20; d += CELL) {
    for (let a = 0; a < 16; a++) {
      const q = { x: p.x + Math.cos((a * Math.PI) / 8) * d, y: p.y + Math.sin((a * Math.PI) / 8) * d };
      if (isFree(q, radius, ground)) return q;
    }
  }
  return null;
}

/** A* over a fine grid. Returns the points to walk through, or null if there is no way. */
export function findRoute(from: WorldPosition, to: WorldPosition, radius: number, ground: Ground): WorldPosition[] | null {
  const start = cellOf(from);
  const goal = cellOf(to);
  const cost = new Map<number, number>([[start, 0]]);
  const back = new Map<number, number>();
  const free = new Map<number, boolean>();
  const ok = (i: number) => {
    let v = free.get(i);
    if (v === undefined) free.set(i, (v = isFree(centre(i), radius, ground)));
    return v;
  };
  const open: [number, number][] = [[0, start]];
  for (let seen = 0; open.length && seen < 5000; seen++) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[best][0]) best = i;
    const [, cur] = open.splice(best, 1)[0];
    if (cur === goal) {
      const path = [to];
      for (let i = back.get(cur); i !== undefined && i !== start; i = back.get(i)) path.unshift(centre(i));
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const next = cur + dx + dy * SIZE;
      if (!ok(next) || (dx && dy && (!ok(cur + dx) || !ok(cur + dy * SIZE)))) continue;
      const g = cost.get(cur)! + Math.hypot(dx, dy);
      if (g >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, g);
      back.set(next, cur);
      open.push([g + Math.hypot((next % SIZE) - (goal % SIZE), Math.floor(next / SIZE) - Math.floor(goal / SIZE)), next]);
    }
  }
  return null;
}

export interface Roamer { pos: WorldPosition; home: WorldPosition; goal: string; route: WorldPosition[]; wait: number }

export function createRoamer(at: WorldPosition, radius: number, ground: Ground): Roamer {
  const pos = nearestFree(at, radius, ground) ?? at;
  return { pos: { ...pos }, home: pos, goal: `${at.x},${at.y}`, route: [], wait: Math.random() * 1.5 };
}

/** Move one frame. `target` is where the game says this character should be. */
export function stepRoamer(r: Roamer, target: WorldPosition, radius: number, ground: Ground, speed: number, dt: number, rnd = Math.random) {
  const key = `${target.x},${target.y}`;
  if (key !== r.goal) {
    r.goal = key;
    const end = nearestFree(target, radius, ground);
    const route = end && findRoute(r.pos, end, radius, ground);
    if (end && route) { r.route = route; r.home = end; }
  }
  if (!r.route.length) {
    r.wait -= dt;
    if (r.wait > 0) return;
    r.wait = 0.8 + rnd() * 2;
    const spot = { x: r.home.x + (rnd() - 0.5) * 220, y: r.home.y + (rnd() - 0.5) * 220 };
    if (isFree(spot, radius, ground)) r.route = findRoute(r.pos, spot, radius, ground) ?? [];
    return;
  }
  let left = speed * dt;
  while (left > 0 && r.route.length) {
    const next = r.route[0];
    const d = Math.hypot(next.x - r.pos.x, next.y - r.pos.y);
    if (d <= left) { r.pos = { ...next }; r.route.shift(); left -= d; }
    else { r.pos = { x: r.pos.x + ((next.x - r.pos.x) / d) * left, y: r.pos.y + ((next.y - r.pos.y) / d) * left }; left = 0; }
  }
}
