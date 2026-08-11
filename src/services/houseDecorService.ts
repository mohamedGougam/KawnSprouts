import type { InteriorProp } from '../config/interiorSceneConfig';

/**
 * Cottage purchases enhance an already-furnished room.
 * Core furniture is always visible — owned items add extras / skins.
 */
export function buildHouseInteriorProps(
  baseProps: InteriorProp[],
  ownedItemIds: string[],
): InteriorProp[] {
  const owned = new Set(ownedItemIds);
  const props = [...baseProps];
  const extra: InteriorProp[] = [];

  const extraChairs = ownedItemIds.filter((id) => id === 'extra-chair').length;
  for (let i = 0; i < extraChairs; i++) {
    extra.push({
      id: `owned-chair-${i}`,
      type: 'chair',
      x: -0.55 - i * 0.12,
      y: 0,
      z: 0.45 + i * 0.08,
      rotation: Math.PI * 0.15,
    });
  }

  if (owned.has('wind-chime')) {
    extra.push({ id: 'owned-wind-chime', type: 'heart-note', x: -1.9, y: 1.55, z: -0.55, scale: 0.85 });
  }

  if (owned.has('plush-cloud')) {
    extra.push({ id: 'owned-plush', type: 'teddy', x: -1.15, y: 0.5, z: -0.55, scale: 0.95 });
  }

  if (owned.has('lace-curtains')) {
    extra.push(
      { id: 'owned-curtain-l', type: 'curtain', x: -2.0, y: 1.15, z: -0.7, scale: 1.1 },
      { id: 'owned-curtain-r', type: 'curtain', x: -2.0, y: 1.15, z: 0.3, scale: 1.1 },
    );
  }

  if (owned.has('wooden-toy')) {
    extra.push({
      id: 'owned-toy',
      type: 'teddy',
      x: 0.35,
      y: 0.36,
      z: 0.28,
      scale: 1.15,
    });
  }

  if (owned.has('star-lantern')) {
    extra.push({ id: 'owned-star-glow', type: 'lamp', x: 1.35, y: 0.9, z: -0.9, scale: 0.7 });
  }

  return [...props, ...extra];
}

export function hasHouseOwnedItem(ownedItemIds: string[], itemId: string): boolean {
  return ownedItemIds.includes(itemId);
}
