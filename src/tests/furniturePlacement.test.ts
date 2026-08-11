import { describe, expect, it } from 'vitest';
import {
  addFurniturePlacement,
  moveFurniturePlacement,
  rotateFurniturePlacement,
  removeFurniturePlacement,
  validatePlacement,
} from '../features/shop/services/furnitureService';

describe('furniture placement', () => {
  it('adds a placement into a free slot', () => {
    const next = addFurniturePlacement([], 'honey-glow-lamp', 0);
    expect(next).toHaveLength(1);
    expect(next[0].itemId).toBe('honey-glow-lamp');
  });

  it('rotates and removes placements', () => {
    const [placed] = addFurniturePlacement([], 'strawberry-rug');
    const rotated = rotateFurniturePlacement([placed], placed.id);
    expect(rotated[0].rotation).toBeCloseTo(Math.PI / 2);
    const removed = removeFurniturePlacement(rotated, placed.id);
    expect(removed).toHaveLength(0);
  });

  it('blocks overlapping moves', () => {
    const a = addFurniturePlacement([], 'dancing-plant', 0);
    const b = addFurniturePlacement(a, 'heart-shelf', 1);
    const moved = moveFurniturePlacement(b, b[1].id, b[0].x, b[0].z);
    expect(moved).toBe(b);
    expect(validatePlacement(b, b[0].x, b[0].z, b[0].id)).toBe(true);
  });
});
