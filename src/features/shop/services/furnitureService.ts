import type { InteriorProp, InteriorPropType } from '../../../config/interiorSceneConfig';
import type { FurniturePlacement } from '../models/shopTypes';
import { getShopItem } from '../data/shopCatalog';
import { generateId } from '../../../utils/gameUtils';

const FURNITURE_PROP_MAP: Record<string, InteriorPropType> = {
  bed: 'bed',
  lamp: 'lamp',
  rug: 'rug',
  table: 'table',
  shelf: 'shelf',
  plant: 'plant-floor',
  clock: 'clock',
  cushion: 'cushion',
  window: 'window',
  lighting: 'lamp',
};

export function placementsToInteriorProps(placements: FurniturePlacement[]): InteriorProp[] {
  return placements.map((p) => {
    const item = getShopItem(p.itemId);
    const propKey = item?.furniturePropType;
    const mapped = propKey ? FURNITURE_PROP_MAP[propKey] : undefined;
    const type: InteriorPropType = mapped ?? 'plant-floor';
    return {
      id: `shop-${p.id}`,
      type,
      x: p.x,
      y: type === 'lamp' ? 0.48 : type === 'clock' || type === 'painting' ? 1.2 : 0,
      z: p.z,
      rotation: p.rotation,
    };
  });
}

/** Default placement slots for player house (world units) — avoid door & bed */
export const PLACEMENT_SLOTS: { x: number; z: number; label: string }[] = [
  { x: -0.9, z: 0.55, label: 'Near plants' },
  { x: 0.55, z: 0.95, label: 'Living corner' },
  { x: 1.05, z: -0.45, label: 'By cabinet' },
  { x: -0.25, z: -1.15, label: 'Back wall' },
  { x: 0.75, z: -1.2, label: 'Shelf side' },
  { x: -1.5, z: 0.35, label: 'Sleep side' },
];

export function addFurniturePlacement(
  placements: FurniturePlacement[],
  itemId: string,
  slotIndex = 0,
): FurniturePlacement[] {
  const occupied = new Set(placements.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`));
  let idx = slotIndex;
  let s = PLACEMENT_SLOTS[idx % PLACEMENT_SLOTS.length];
  while (occupied.has(`${s.x.toFixed(2)},${s.z.toFixed(2)}`) && idx < PLACEMENT_SLOTS.length + 6) {
    idx++;
    s = PLACEMENT_SLOTS[idx % PLACEMENT_SLOTS.length];
  }
  return [
    ...placements,
    { id: generateId('furn'), itemId, x: s.x, z: s.z, rotation: 0 },
  ];
}

export function removeFurniturePlacement(placements: FurniturePlacement[], id: string): FurniturePlacement[] {
  return placements.filter((p) => p.id !== id);
}

export function moveFurniturePlacement(
  placements: FurniturePlacement[],
  id: string,
  x: number,
  z: number,
): FurniturePlacement[] {
  const snapped = {
    x: snapToGrid(x),
    z: snapToGrid(z),
  };
  if (snapped.x < -1.85 || snapped.x > 1.85 || snapped.z < -1.55 || snapped.z > 1.65) {
    return placements;
  }
  if (Math.hypot(snapped.x - 1.55, snapped.z - 1.15) < 0.5) return placements;
  if (!validatePlacement(placements, snapped.x, snapped.z, id)) return placements;
  return placements.map((p) => (p.id === id ? { ...p, x: snapped.x, z: snapped.z } : p));
}

/** Soft move used while dragging — snaps but skips overlap rejection until release if needed */
export function dragFurniturePlacement(
  placements: FurniturePlacement[],
  id: string,
  x: number,
  z: number,
): FurniturePlacement[] {
  let nx = snapToGrid(x);
  let nz = snapToGrid(z);
  nx = Math.max(-1.85, Math.min(1.85, nx));
  nz = Math.max(-1.55, Math.min(1.65, nz));
  if (Math.hypot(nx - 1.55, nz - 1.15) < 0.5) {
    const ang = Math.atan2(nz - 1.15, nx - 1.55);
    nx = 1.55 + Math.cos(ang) * 0.5;
    nz = 1.15 + Math.sin(ang) * 0.5;
  }
  return placements.map((p) => (p.id === id ? { ...p, x: nx, z: nz } : p));
}

export function rotateFurniturePlacement(
  placements: FurniturePlacement[],
  id: string,
  delta = Math.PI / 2,
): FurniturePlacement[] {
  return placements.map((p) =>
    p.id === id ? { ...p, rotation: ((p.rotation ?? 0) + delta) % (Math.PI * 2) } : p,
  );
}

export function validatePlacement(
  placements: FurniturePlacement[],
  x: number,
  z: number,
  excludeId?: string,
): boolean {
  const minDist = 0.4;
  return !placements.some((p) => {
    if (p.id === excludeId) return false;
    return Math.hypot(p.x - x, p.z - z) < minDist;
  });
}

export function snapToGrid(value: number, step = 0.25): number {
  return Math.round(value / step) * step;
}
