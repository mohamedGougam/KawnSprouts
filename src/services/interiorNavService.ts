/**
 * Indoor navigation: walkable grid, furniture collisions, A* pathfinding.
 */

import type { CollisionBox, InteriorProp, InteriorPropType } from '../config/interiorSceneConfig';
import { getActiveCottageRoom } from '../config/cottageRoomConfig';

export interface WalkBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface NavPoint {
  x: number;
  z: number;
}

/** Types that block floor movement (tight footprints). Rugs / wall decor do not. */
const NO_FLOOR_COLLISION = new Set<InteriorPropType>([
  'rug',
  'doormat',
  'window',
  'curtain',
  'shelf',
  'painting',
  'clock',
  'heart-note',
  'teacup',
  'book',
  'vase',
  'slippers',
  'lamp', // sits on nightstand — nightstand blocks
]);

/** Collision half-extents matching visible bases (not inflated hitboxes). */
export function collisionHalfSize(type: InteriorPropType): { halfW: number; halfD: number } | null {
  if (NO_FLOOR_COLLISION.has(type)) return null;
  switch (type) {
    case 'bed':
      return { halfW: 0.7, halfD: 0.46 };
    case 'sofa':
      return { halfW: 0.58, halfD: 0.3 };
    case 'table':
      return { halfW: 0.36, halfD: 0.36 };
    case 'chair':
      return { halfW: 0.24, halfD: 0.24 };
    case 'nightstand':
      return { halfW: 0.2, halfD: 0.18 };
    case 'cabinet':
      return { halfW: 0.3, halfD: 0.26 };
    case 'chest':
    case 'storage-box':
      return { halfW: 0.24, halfD: 0.2 };
    case 'basket':
      return { halfW: 0.18, halfD: 0.16 };
    case 'plant-floor':
    case 'plant':
      return { halfW: 0.14, halfD: 0.14 };
    case 'cushion':
      return { halfW: 0.22, halfD: 0.22 };
    case 'teddy':
      return { halfW: 0.16, halfD: 0.14 };
    case 'door':
      return { halfW: 0.22, halfD: 0.14 };
    default:
      return { halfW: 0.22, halfD: 0.22 };
  }
}

/** Interaction stand points relative to prop facing (local +Z forward-ish). */
export function interactionPointFor(prop: InteriorProp): NavPoint {
  const room = getActiveCottageRoom();
  switch (prop.type) {
    case 'bed':
      return { x: prop.x + 0.15, z: prop.z + 0.7 };
    case 'chair':
      return { x: prop.x, z: prop.z + 0.45 };
    case 'sofa':
      return { x: prop.x, z: prop.z + 0.55 };
    case 'window':
      return { x: prop.x + 0.55, z: prop.z };
    case 'door':
      return { x: room.door.x - 0.45, z: room.door.z };
    case 'lamp':
    case 'nightstand':
      return { x: prop.x + 0.35, z: prop.z + 0.25 };
    case 'table':
      return { x: prop.x + 0.55, z: prop.z };
    default:
      return { x: prop.x, z: prop.z + 0.4 };
  }
}

export function buildCollisionsFromProps(props: InteriorProp[]): CollisionBox[] {
  const boxes: CollisionBox[] = [];
  for (const prop of props) {
    if (prop.y > 0.35 && prop.type !== 'door') continue; // wall-mounted / elevated
    const size = collisionHalfSize(prop.type);
    if (!size) continue;
    // Skip cushions sitting on bed (elevated y)
    if (prop.type === 'cushion' && prop.y > 0.2) continue;
    if (prop.type === 'teddy' && prop.y > 0.2) continue;
    boxes.push({
      id: prop.id,
      x: prop.x,
      z: prop.z,
      halfW: size.halfW,
      halfD: size.halfD,
    });
  }
  return boxes;
}

function pointInBox(x: number, z: number, box: CollisionBox, pad = 0): boolean {
  return Math.abs(x - box.x) <= box.halfW + pad && Math.abs(z - box.z) <= box.halfD + pad;
}

export function isWalkablePoint(
  x: number,
  z: number,
  bounds: WalkBounds,
  collisions: CollisionBox[],
  agentRadius = getActiveCottageRoom().agentRadius,
): boolean {
  if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false;
  for (const box of collisions) {
    if (box.id === 'door') continue; // door is a transition zone, walkable up to it
    if (pointInBox(x, z, box, agentRadius)) return false;
  }
  return true;
}

export interface InteriorNavGrid {
  cellSize: number;
  originX: number;
  originZ: number;
  cols: number;
  rows: number;
  walkable: boolean[][];
}

export function buildInteriorNavGrid(
  bounds: WalkBounds,
  collisions: CollisionBox[],
  cellSize = getActiveCottageRoom().navCellSize,
): InteriorNavGrid {
  const cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / cellSize));
  const rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / cellSize));
  const walkable: boolean[][] = [];
  for (let r = 0; r < rows; r++) {
    walkable[r] = [];
    for (let c = 0; c < cols; c++) {
      const x = bounds.minX + (c + 0.5) * cellSize;
      const z = bounds.minZ + (r + 0.5) * cellSize;
      walkable[r][c] = isWalkablePoint(x, z, bounds, collisions);
    }
  }
  return { cellSize, originX: bounds.minX, originZ: bounds.minZ, cols, rows, walkable };
}

function cellKey(c: number, r: number) {
  return `${c},${r}`;
}

function worldToCell(grid: InteriorNavGrid, x: number, z: number) {
  return {
    c: Math.floor((x - grid.originX) / grid.cellSize),
    r: Math.floor((z - grid.originZ) / grid.cellSize),
  };
}

function cellToWorld(grid: InteriorNavGrid, c: number, r: number): NavPoint {
  return {
    x: grid.originX + (c + 0.5) * grid.cellSize,
    z: grid.originZ + (r + 0.5) * grid.cellSize,
  };
}

function nearestWalkableCell(
  grid: InteriorNavGrid,
  c: number,
  r: number,
): { c: number; r: number } | null {
  if (grid.walkable[r]?.[c]) return { c, r };
  const maxR = Math.max(grid.cols, grid.rows);
  for (let rad = 1; rad <= maxR; rad++) {
    for (let dc = -rad; dc <= rad; dc++) {
      for (let dr = -rad; dr <= rad; dr++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
        const nc = c + dc;
        const nr = r + dr;
        if (grid.walkable[nr]?.[nc]) return { c: nc, r: nr };
      }
    }
  }
  return null;
}

/** A* on the indoor grid (8-connected). Returns world waypoints including start. */
export function findInteriorPath(
  start: NavPoint,
  goal: NavPoint,
  grid: InteriorNavGrid,
): NavPoint[] | null {
  const sc = nearestWalkableCell(grid, worldToCell(grid, start.x, start.z).c, worldToCell(grid, start.x, start.z).r);
  const gc = nearestWalkableCell(grid, worldToCell(grid, goal.x, goal.z).c, worldToCell(grid, goal.x, goal.z).r);
  if (!sc || !gc) return null;

  const open: { c: number; r: number; f: number; g: number }[] = [];
  const cameFrom = new Map<string, { c: number; r: number }>();
  const gScore = new Map<string, number>();
  const h = (c: number, r: number) => Math.hypot(c - gc.c, r - gc.r);

  gScore.set(cellKey(sc.c, sc.r), 0);
  open.push({ c: sc.c, r: sc.r, f: h(sc.c, sc.r), g: 0 });

  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const current = open.shift()!;
    if (current.c === gc.c && current.r === gc.r) {
      const cells: { c: number; r: number }[] = [];
      let cur: { c: number; r: number } | undefined = current;
      while (cur) {
        cells.unshift(cur);
        cur = cameFrom.get(cellKey(cur.c, cur.r));
      }
      const path = cells.map((cell) => cellToWorld(grid, cell.c, cell.r));
      if (path.length === 0) return null;
      path[0] = { ...start };
      path[path.length - 1] = cellToWorld(grid, gc.c, gc.r);
      return path;
    }

    for (const [dc, dr] of dirs) {
      const nc = current.c + dc;
      const nr = current.r + dr;
      if (!grid.walkable[nr]?.[nc]) continue;
      // Prevent corner cutting through blocked diagonals
      if (dc !== 0 && dr !== 0) {
        if (!grid.walkable[current.r]?.[nc] || !grid.walkable[nr]?.[current.c]) continue;
      }
      const step = dc !== 0 && dr !== 0 ? 1.414 : 1;
      const tentative = (gScore.get(cellKey(current.c, current.r)) ?? Infinity) + step;
      const nk = cellKey(nc, nr);
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { c: current.c, r: current.r });
        gScore.set(nk, tentative);
        if (!open.some((o) => o.c === nc && o.r === nr)) {
          open.push({ c: nc, r: nr, f: tentative + h(nc, nr), g: tentative });
        }
      }
    }
  }
  return null;
}

/** Resolve a tap: path to goal or nearest reachable cell. */
export function resolveWalkTarget(
  from: NavPoint,
  tap: NavPoint,
  bounds: WalkBounds,
  collisions: CollisionBox[],
): { path: NavPoint[]; goal: NavPoint } | null {
  const grid = buildInteriorNavGrid(bounds, collisions);
  const path = findInteriorPath(from, tap, grid);
  if (path && path.length > 0) {
    return { path, goal: path[path.length - 1] };
  }
  return null;
}

/** True if door → center and door → key furniture remain reachable. */
export function validateRoomWalkability(
  props: InteriorProp[],
  bounds: WalkBounds = getActiveCottageRoom().walkBounds,
): { ok: boolean; message?: string } {
  const room = getActiveCottageRoom();
  const collisions = buildCollisionsFromProps(props);
  const grid = buildInteriorNavGrid(bounds, collisions);
  const doorApproach = { x: room.door.x - 0.5, z: room.door.z };
  const center = { x: 0, z: 0.2 };

  if (!findInteriorPath(doorApproach, center, grid)) {
    return { ok: false, message: 'Keep a clear path from the door to the center of the room.' };
  }

  const bed = props.find((p) => p.type === 'bed');
  if (bed) {
    const bedSpot = interactionPointFor(bed);
    if (!findInteriorPath(doorApproach, bedSpot, grid)) {
      return { ok: false, message: 'The bed would become unreachable from the door.' };
    }
  }

  const sofa = props.find((p) => p.type === 'sofa');
  if (sofa) {
    const sofaSpot = interactionPointFor(sofa);
    if (!findInteriorPath(doorApproach, sofaSpot, grid)) {
      return { ok: false, message: 'The sofa would become unreachable from the door.' };
    }
  }

  return { ok: true };
}

export function clampToWalkBounds(x: number, z: number, bounds: WalkBounds): NavPoint {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  };
}
