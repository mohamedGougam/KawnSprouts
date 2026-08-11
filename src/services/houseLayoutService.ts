import type { InteriorProp, InteriorPropType } from '../config/interiorSceneConfig';
import type { HouseFurniturePose } from '../models';
import { getActiveCottageRoom } from '../config/cottageRoomConfig';
import { validateRoomWalkability } from './interiorNavService';

/** Floor / freestanding props players can drag in decorate mode */
export const MOVABLE_PROP_TYPES: ReadonlySet<InteriorPropType> = new Set([
  'bed',
  'sofa',
  'table',
  'chair',
  'nightstand',
  'plant-floor',
  'plant',
  'chest',
  'cabinet',
  'cushion',
  'basket',
  'storage-box',
  'rug',
  'lamp',
  'teddy',
  'slippers',
  'doormat',
  'book',
  'teacup',
  'vase',
]);

export function isMovableProp(prop: InteriorProp): boolean {
  if (prop.id === 'door' || prop.type === 'door') return false;
  if (prop.type === 'window' || prop.type === 'curtain') return false;
  if (prop.type === 'shelf' || prop.type === 'painting' || prop.type === 'clock') return false;
  if (prop.type === 'heart-note') return false;
  return MOVABLE_PROP_TYPES.has(prop.type);
}

export function applyFurnitureLayout(
  props: InteriorProp[],
  layout: HouseFurniturePose[] | undefined,
): InteriorProp[] {
  if (!layout?.length) return props;
  const byId = new Map(layout.map((p) => [p.propId, p]));
  return props.map((prop) => {
    const pose = byId.get(prop.id);
    if (!pose) return prop;
    // Migrate older smaller-room saves into current walk bounds
    const clamped = clampFurniturePosition(pose.x, pose.z);
    return {
      ...prop,
      x: clamped.x,
      z: clamped.z,
      rotation: pose.rotation ?? prop.rotation,
    };
  });
}

export function upsertFurniturePose(
  layout: HouseFurniturePose[],
  propId: string,
  x: number,
  z: number,
  rotation?: number,
): HouseFurniturePose[] {
  const next = layout.filter((p) => p.propId !== propId);
  next.push({ propId, x, z, rotation });
  return next;
}

export function rotateFurniturePose(
  layout: HouseFurniturePose[],
  propId: string,
  currentRotation = 0,
  delta = Math.PI / 2,
): HouseFurniturePose[] {
  const existing = layout.find((p) => p.propId === propId);
  const rotation = ((existing?.rotation ?? currentRotation) + delta) % (Math.PI * 2);
  if (existing) {
    return layout.map((p) => (p.propId === propId ? { ...p, rotation } : p));
  }
  return layout;
}

export function rotateFurniturePoseAt(
  layout: HouseFurniturePose[],
  propId: string,
  x: number,
  z: number,
  currentRotation = 0,
  delta = Math.PI / 2,
): HouseFurniturePose[] {
  const rotation = (currentRotation + delta) % (Math.PI * 2);
  return upsertFurniturePose(layout, propId, x, z, rotation);
}

export function clampFurniturePosition(x: number, z: number): { x: number; z: number; valid: boolean } {
  const room = getActiveCottageRoom();
  const BOUNDS = room.walkBounds;
  const DOOR = room.door;
  let nx = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, x));
  let nz = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, z));
  let valid = true;
  if (Math.hypot(nx - DOOR.x, nz - DOOR.z) < DOOR.clearRadius) {
    valid = false;
    const ang = Math.atan2(nz - DOOR.z, nx - DOOR.x);
    nx = DOOR.x + Math.cos(ang) * DOOR.clearRadius;
    nz = DOOR.z + Math.sin(ang) * DOOR.clearRadius;
    nx = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, nx));
    nz = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, nz));
  }
  return { x: nx, z: nz, valid };
}

export function snapFurniturePosition(x: number, z: number, step = 0.2): { x: number; z: number } {
  const snapped = {
    x: Math.round(x / step) * step,
    z: Math.round(z / step) * step,
  };
  return clampFurniturePosition(snapped.x, snapped.z);
}

/** Before saving decor: ensure door → center (and key furniture) stay reachable. */
export function validateDecorWalkPaths(
  baseProps: InteriorProp[],
  layout: HouseFurniturePose[],
  extraProps: InteriorProp[] = [],
): { ok: boolean; message?: string } {
  const props = [...applyFurnitureLayout(baseProps, layout), ...extraProps];
  return validateRoomWalkability(props);
}
