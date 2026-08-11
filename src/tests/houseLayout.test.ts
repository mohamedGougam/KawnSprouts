import { describe, expect, it } from 'vitest';
import {
  applyFurnitureLayout,
  isMovableProp,
  snapFurniturePosition,
  upsertFurniturePose,
} from '../services/houseLayoutService';
import type { InteriorProp } from '../config/interiorSceneConfig';

describe('houseLayoutService', () => {
  const bed: InteriorProp = { id: 'bed', type: 'bed', x: -1.35, y: 0, z: -0.85 };
  const door: InteriorProp = { id: 'door', type: 'door', x: 1.55, y: 0, z: 1.15 };

  it('marks floor furniture as movable but not the door', () => {
    expect(isMovableProp(bed)).toBe(true);
    expect(isMovableProp(door)).toBe(false);
  });

  it('applies saved poses onto props', () => {
    const next = applyFurnitureLayout([bed], [{ propId: 'bed', x: 0.5, z: 0.2, rotation: 1 }]);
    expect(next[0]).toMatchObject({ x: 0.5, z: 0.2, rotation: 1 });
  });

  it('upserts layout poses', () => {
    const layout = upsertFurniturePose([], 'sofa', 0.2, -0.4, 0);
    expect(layout).toEqual([{ propId: 'sofa', x: 0.2, z: -0.4, rotation: 0 }]);
    const moved = upsertFurniturePose(layout, 'sofa', 1, 0.5, Math.PI / 2);
    expect(moved).toHaveLength(1);
    expect(moved[0].x).toBe(1);
  });

  it('snaps and keeps positions inside the room', () => {
    const snapped = snapFurniturePosition(0.11, -0.09);
    expect(snapped.x).toBeCloseTo(0.2);
    expect(snapped.z).toBeCloseTo(0);
  });
});
