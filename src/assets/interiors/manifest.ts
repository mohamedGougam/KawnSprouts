/**
 * Interior asset manifest — procedural R3F geometry (project-owned).
 * Replace individual entries with licensed GLB/WebP when art pipeline expands.
 *
 * License: All current interior meshes are original procedural geometry (CC0 / project-owned).
 * No third-party models shipped in this build.
 * Visual language inspired by cozy isometric mobile rooms; artwork is original, not copied.
 */

export type InteriorAssetType = 'mesh' | 'texture' | 'audio' | 'sprite';

export interface InteriorAssetEntry {
  id: string;
  name: string;
  category: string;
  type: InteriorAssetType;
  source: 'procedural' | string;
  license: string;
  file?: string;
  attribution?: string;
  width?: number;
  height?: number;
  anchor?: string;
  depthLayer: number;
  placementSize?: { w: number; d: number };
  collisionBounds?: { halfW: number; halfD: number };
  wallRequired?: boolean;
  floorRequired?: boolean;
  rotatable?: boolean;
  interactive?: boolean;
  animationId?: string;
  soundId?: string;
}

/** Design grid — world units (character height ≈ 0.72) */
export const INTERIOR_DESIGN_GRID = {
  roomWidth: 4.4,
  roomDepth: 3.8,
  characterHeight: 0.72,
  doorHeight: 1.15,
  bed: { w: 1.45, d: 0.95 },
  tableRadius: 0.42,
  rugRadius: 0.95,
  chair: { w: 0.48, d: 0.46 },
  sofa: { w: 1.15, d: 0.55 },
} as const;

export const INTERIOR_ASSET_MANIFEST: InteriorAssetEntry[] = [
  { id: 'shell-base', name: 'Room Base', category: 'shell', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 0, floorRequired: true },
  { id: 'shell-walls', name: 'Cutaway Walls', category: 'shell', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 1 },
  { id: 'shell-window', name: 'Window', category: 'shell', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 5, wallRequired: true, interactive: true, soundId: 'wind-window', animationId: 'curtain-sway' },
  { id: 'bed', name: 'Cozy Bed', category: 'beds', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.72, halfD: 0.48 }, floorRequired: true, interactive: true, soundId: 'cushion' },
  { id: 'sofa', name: 'Soft Sofa', category: 'furniture', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.55, halfD: 0.28 }, floorRequired: true, interactive: true, soundId: 'cushion' },
  { id: 'nightstand', name: 'Nightstand', category: 'storage', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.22, halfD: 0.2 }, floorRequired: true, interactive: true, soundId: 'wood-knock' },
  { id: 'lamp', name: 'Glow Lamp', category: 'lighting', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 4, interactive: true, soundId: 'chime-soft', animationId: 'lamp-glow' },
  { id: 'rug', name: 'Round Rug', category: 'rugs', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 2, floorRequired: true, interactive: true, soundId: 'cushion' },
  { id: 'table', name: 'Tea Table', category: 'tables', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.38, halfD: 0.38 }, floorRequired: true, rotatable: true, interactive: true, soundId: 'wood-knock' },
  { id: 'chair', name: 'Cozy Chair', category: 'chairs', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.26, halfD: 0.26 }, floorRequired: true, rotatable: true, interactive: true, soundId: 'wood-bounce' },
  { id: 'cabinet', name: 'Storage Cabinet', category: 'storage', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, collisionBounds: { halfW: 0.32, halfD: 0.28 }, floorRequired: true, interactive: true, soundId: 'wood-knock' },
  { id: 'door', name: 'Cottage Door', category: 'shell', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 4, collisionBounds: { halfW: 0.28, halfD: 0.18 }, interactive: true, soundId: 'door-creak', animationId: 'door-swing' },
  { id: 'shelf', name: 'Wall Shelf', category: 'storage', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 5, wallRequired: true, interactive: true, soundId: 'page-turn' },
  { id: 'clock', name: 'Wall Clock', category: 'wall-decor', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 5, wallRequired: true, interactive: true, soundId: 'clock-tick', animationId: 'pendulum' },
  { id: 'plant', name: 'Floor Plant', category: 'plants', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 3, floorRequired: true, interactive: true, soundId: 'leaf-rustle' },
  { id: 'painting', name: 'Wall Art', category: 'wall-decor', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 5, wallRequired: true, interactive: true },
  { id: 'cushion', name: 'Floor Cushion', category: 'special', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 2, floorRequired: true, rotatable: true, interactive: true, soundId: 'cushion' },
  { id: 'basket', name: 'Wicker Basket', category: 'storage', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 2, floorRequired: true, interactive: true },
  { id: 'teddy', name: 'Plush Friend', category: 'special', type: 'mesh', source: 'procedural', license: 'CC0', depthLayer: 4, interactive: true, soundId: 'cushion' },
  { id: 'indoor-ambience', name: 'Indoor Ambience', category: 'audio', type: 'audio', source: 'procedural-web-audio', license: 'CC0', depthLayer: 0 },
];

/** @deprecated alias */
export const ADAM_HOUSE_MANIFEST = INTERIOR_ASSET_MANIFEST;

export function getInteriorManifest(_houseId: string): InteriorAssetEntry[] {
  return INTERIOR_ASSET_MANIFEST;
}
