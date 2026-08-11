import { describe, expect, it } from 'vitest';
import { getInteriorSceneConfig } from '../config/interiorSceneConfig';
import { getActiveCottageRoom } from '../config/cottageRoomConfig';
import {
  buildCollisionsFromProps,
  buildInteriorNavGrid,
  collisionHalfSize,
  findInteriorPath,
  resolveWalkTarget,
  validateRoomWalkability,
} from '../services/interiorNavService';

describe('interiorNavService', () => {
  const scene = getInteriorSceneConfig('house-player', 'player', 'Pip');
  const room = getActiveCottageRoom();

  it('does not collide rugs or wall decor', () => {
    expect(collisionHalfSize('rug')).toBeNull();
    expect(collisionHalfSize('doormat')).toBeNull();
    expect(collisionHalfSize('painting')).toBeNull();
    expect(collisionHalfSize('window')).toBeNull();
    expect(collisionHalfSize('bed')).toEqual({ halfW: 0.7, halfD: 0.46 });
  });

  it('keeps default open-center layout walkable door→center→bed→sofa', () => {
    const check = validateRoomWalkability(scene.props);
    expect(check.ok).toBe(true);

    const collisions = buildCollisionsFromProps(scene.props);
    const grid = buildInteriorNavGrid(scene.walkBounds, collisions);
    const door = { x: room.door.x - 0.5, z: room.door.z };
    const center = { x: 0, z: 0.2 };
    const bed = scene.props.find((p) => p.type === 'bed')!;
    const sofa = scene.props.find((p) => p.type === 'sofa')!;

    expect(findInteriorPath(door, center, grid)).not.toBeNull();
    expect(findInteriorPath(door, { x: bed.x, z: bed.z + 0.7 }, grid)).not.toBeNull();
    expect(findInteriorPath(door, { x: sofa.x, z: sofa.z + 0.55 }, grid)).not.toBeNull();
  });

  it('paths around furniture instead of cutting through the table', () => {
    const collisions = buildCollisionsFromProps(scene.props);
    const from = { x: 0, z: 1.2 };
    const to = { x: 1.35, z: 0.35 }; // into table footprint
    const resolved = resolveWalkTarget(from, to, scene.walkBounds, collisions);
    expect(resolved).not.toBeNull();
    expect(resolved!.path.length).toBeGreaterThan(1);
    // Final goal should be near table but not inside collision
    const table = collisions.find((c) => c.id === 'table')!;
    const goal = resolved!.goal;
    const inside =
      Math.abs(goal.x - table.x) <= table.halfW && Math.abs(goal.z - table.z) <= table.halfD;
    expect(inside).toBe(false);
  });

  it('rejects layouts when door cannot reach the center', () => {
    const barrier = Array.from({ length: 16 }, (_, i) => ({
      id: `barrier-${i}`,
      type: 'cabinet' as const,
      x: room.walkBounds.minX + 0.2 + i * 0.28,
      y: 0,
      z: 0.65,
    }));
    const props = [
      { id: 'door', type: 'door' as const, x: room.door.x, y: 0, z: room.door.z },
      { id: 'bed', type: 'bed' as const, x: -1.75, y: 0, z: -1.35 },
      { id: 'sofa', type: 'sofa' as const, x: 0.95, y: 0, z: -1.4 },
      ...barrier,
    ];
    const blocked = validateRoomWalkability(props);
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toMatch(/door/i);
  });

  it('uses an expanded cottage footprint', () => {
    expect(room.floorW * room.floorD).toBeGreaterThan(4.4 * 3.8 * 1.25);
    expect(room.id).toBe('small');
  });
});
