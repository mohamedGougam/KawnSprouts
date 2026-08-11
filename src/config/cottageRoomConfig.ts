/**
 * Cottage room size tiers — active size drives floor, walk bounds, and camera framing.
 * Furniture stays roughly the same visual scale; only the shell/footprint grows.
 */

export type CottageSizeId = 'small' | 'medium' | 'large';

export interface CottageRoomConfig {
  id: CottageSizeId;
  /** Interior floor width (X) */
  floorW: number;
  /** Interior floor depth (Z) */
  floorD: number;
  wallH: number;
  wallThick: number;
  baseH: number;
  /** Walkable inset from walls */
  walkBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  door: { x: number; z: number; clearRadius: number };
  playerStart: { x: number; z: number };
  npcStart: { x: number; z: number };
  cameraPos: { x: number; y: number; z: number };
  cameraLook: { x: number; y: number; z: number };
  sceneViewWidth: number;
  sceneViewHeight: number;
  /** Higher = tighter crop. ~1.0 shows more floor than the old 1.18. */
  sceneViewZoom: number;
  navCellSize: number;
  agentRadius: number;
}

/** Current cottage — ~34% more floor area than the original 4.4×3.8 room. */
export const SMALL_COTTAGE: CottageRoomConfig = {
  id: 'small',
  floorW: 5.1,
  floorD: 4.4,
  wallH: 2.35,
  wallThick: 0.22,
  baseH: 0.18,
  walkBounds: { minX: -2.15, maxX: 2.15, minZ: -1.85, maxZ: 1.85 },
  door: { x: 1.95, z: 1.45, clearRadius: 0.55 },
  playerStart: { x: 0.15, z: 1.25 },
  npcStart: { x: -0.55, z: 0.35 },
  cameraPos: { x: 4.85, y: 5.55, z: 5.15 },
  cameraLook: { x: 0, y: 0.42, z: 0.05 },
  sceneViewWidth: 5.15,
  sceneViewHeight: 4.2,
  sceneViewZoom: 1.02,
  navCellSize: 0.2,
  agentRadius: 0.16,
};

/** Future house upgrades — not active yet */
export const MEDIUM_COTTAGE: CottageRoomConfig = {
  ...SMALL_COTTAGE,
  id: 'medium',
  floorW: 6.0,
  floorD: 5.1,
  walkBounds: { minX: -2.55, maxX: 2.55, minZ: -2.15, maxZ: 2.15 },
  door: { x: 2.25, z: 1.7, clearRadius: 0.55 },
  sceneViewWidth: 6.0,
  sceneViewHeight: 4.9,
  cameraPos: { x: 5.4, y: 6.1, z: 5.7 },
};

export const LARGE_COTTAGE: CottageRoomConfig = {
  ...SMALL_COTTAGE,
  id: 'large',
  floorW: 7.0,
  floorD: 5.8,
  walkBounds: { minX: -3.0, maxX: 3.0, minZ: -2.45, maxZ: 2.45 },
  door: { x: 2.6, z: 1.95, clearRadius: 0.6 },
  sceneViewWidth: 7.0,
  sceneViewHeight: 5.6,
  cameraPos: { x: 6.1, y: 6.8, z: 6.4 },
};

export const COTTAGE_ROOM_SIZES: Record<CottageSizeId, CottageRoomConfig> = {
  small: SMALL_COTTAGE,
  medium: MEDIUM_COTTAGE,
  large: LARGE_COTTAGE,
};

/** Active cottage size for the live game */
export const ACTIVE_COTTAGE_SIZE: CottageSizeId = 'small';

export function getActiveCottageRoom(): CottageRoomConfig {
  return COTTAGE_ROOM_SIZES[ACTIVE_COTTAGE_SIZE];
}
