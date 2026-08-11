/**
 * Interior scene configuration — data-driven cutaway diorama rooms.
 * Furniture hugs walls/corners; center stays open for walking.
 */

import { getHouseTheme } from './houseThemes';
import { getActiveCottageRoom } from './cottageRoomConfig';
import { buildCollisionsFromProps } from '../services/interiorNavService';

export type InteriorPropType =
  | 'bed'
  | 'nightstand'
  | 'lamp'
  | 'rug'
  | 'table'
  | 'chair'
  | 'sofa'
  | 'teacup'
  | 'book'
  | 'vase'
  | 'window'
  | 'door'
  | 'shelf'
  | 'cabinet'
  | 'clock'
  | 'painting'
  | 'plant'
  | 'plant-floor'
  | 'chest'
  | 'slippers'
  | 'heart-note'
  | 'teddy'
  | 'doormat'
  | 'shop'
  | 'curtain'
  | 'cushion'
  | 'basket'
  | 'storage-box';

export interface InteriorProp {
  id: string;
  type: InteriorPropType;
  x: number;
  y: number;
  z: number;
  rotation?: number;
  scale?: number;
}

export interface CollisionBox {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface InteriorTheme {
  wallColor: string;
  floorColor: string;
  trimColor: string;
  accentColor: string;
  rugColor: string;
  fabricColor: string;
  roofColor: string;
  shellColor?: string;
  shellInner?: string;
  cushionColor?: string;
  secondaryFabric?: string;
}

export interface InteriorSceneConfig {
  houseId: string;
  ownerId: string;
  ownerName: string;
  theme: InteriorTheme;
  props: InteriorProp[];
  collisions: CollisionBox[];
  npcStart: { x: number; z: number };
  playerStart: { x: number; z: number };
  walkBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/**
 * Open-center layout (~55–65% clear floor).
 * Route: door → center → bed → sofa → window.
 */
function buildDefaultProps(personality: 'nature' | 'books' | 'adventure' | 'creative' | 'cozy'): InteriorProp[] {
  const room = getActiveCottageRoom();
  const door = room.door;

  const props: InteriorProp[] = [
    /* BACK LEFT — sleep nestled to wall */
    { id: 'bed', type: 'bed', x: -1.75, y: 0, z: -1.35, rotation: 0 },
    { id: 'nightstand', type: 'nightstand', x: -0.9, y: 0, z: -1.55 },
    { id: 'lamp', type: 'lamp', x: -0.9, y: 0.48, z: -1.55 },
    { id: 'slippers', type: 'slippers', x: -1.35, y: 0, z: -0.85 },
    { id: 'cushion-bed', type: 'cushion', x: -1.9, y: 0.42, z: -1.15, scale: 0.7 },

    /* WINDOW (left wall) */
    { id: 'window', type: 'window', x: -2.4, y: 1.25, z: -0.35, rotation: Math.PI / 2 },
    { id: 'curtain-l', type: 'curtain', x: -2.35, y: 1.15, z: -0.7 },
    { id: 'curtain-r', type: 'curtain', x: -2.35, y: 1.15, z: 0.0 },
    { id: 'plant-window', type: 'plant', x: -2.15, y: 0.85, z: 0.35, scale: 0.75 },

    /* Soft rug near table — walkable, no collision */
    { id: 'rug', type: 'rug', x: 1.05, y: 0.01, z: 0.45, scale: 0.82 },

    /* BACK RIGHT — sofa against wall */
    { id: 'sofa', type: 'sofa', x: 0.95, y: 0, z: -1.4, rotation: 0 },
    { id: 'plant-corner', type: 'plant-floor', x: 1.85, y: 0, z: -1.55, scale: 0.8 },

    /* RIGHT SIDE — table/chair off-center, storage along wall */
    { id: 'table', type: 'table', x: 1.35, y: 0, z: 0.35 },
    { id: 'chair', type: 'chair', x: 1.85, y: 0, z: 0.4, rotation: -0.5 },
    { id: 'teacup', type: 'teacup', x: 1.25, y: 0.36, z: 0.28 },
    { id: 'book', type: 'book', x: 1.45, y: 0.34, z: 0.4 },
    { id: 'vase', type: 'vase', x: 1.4, y: 0.36, z: 0.22 },

    /* BACK wall decorations (no floor collision) */
    { id: 'shelf', type: 'shelf', x: -0.2, y: 1.15, z: -2.0 },
    { id: 'painting', type: 'painting', x: -1.15, y: 1.35, z: -1.98 },
    { id: 'clock', type: 'clock', x: 0.55, y: 1.4, z: -1.98 },
    { id: 'heart-note', type: 'heart-note', x: 0.15, y: 1.15, z: -1.96 },
    { id: 'basket', type: 'basket', x: -0.55, y: 0, z: -1.7, scale: 0.85 },

    /* RIGHT wall — personal storage */
    { id: 'cabinet', type: 'cabinet', x: 2.0, y: 0, z: -0.55 },
    { id: 'chest', type: 'chest', x: 2.0, y: 0, z: 0.95 },
    { id: 'storage-box', type: 'storage-box', x: 2.05, y: 0, z: 0.25, scale: 0.75 },

    /* ENTRY — door clear, mat only */
    { id: 'door', type: 'door', x: door.x, y: 0, z: door.z, rotation: -0.12 },
    { id: 'doormat', type: 'doormat', x: door.x - 0.35, y: 0.01, z: door.z + 0.15 },

    /* LEFT front corner plant — not blocking center */
    { id: 'plant-l', type: 'plant-floor', x: -1.95, y: 0, z: 1.35, scale: 0.85 },
  ];

  if (personality === 'nature' || personality === 'cozy') {
    props.push(
      { id: 'teddy', type: 'teddy', x: -1.45, y: 0.48, z: -1.2, scale: 0.9 },
      { id: 'plant-extra', type: 'plant-floor', x: -1.9, y: 0, z: 0.55, scale: 0.7 },
    );
  }
  if (personality === 'books') {
    props.push(
      { id: 'book-extra-1', type: 'book', x: -0.35, y: 0.08, z: -1.75, scale: 1.1 },
      { id: 'book-extra-2', type: 'book', x: 1.95, y: 0.85, z: -0.55, scale: 0.9 },
      { id: 'cushion-read', type: 'cushion', x: -1.95, y: 0, z: -0.55, scale: 1.05 },
    );
  }
  if (personality === 'adventure') {
    props.push(
      { id: 'chest-map', type: 'chest', x: -1.95, y: 0, z: 0.15, scale: 0.85 },
      { id: 'note-map', type: 'heart-note', x: 1.0, y: 1.15, z: -1.96 },
    );
  }
  if (personality === 'creative') {
    props.push(
      { id: 'cushion-art', type: 'cushion', x: -1.95, y: 0, z: -0.45, scale: 0.95 },
      { id: 'vase-extra', type: 'vase', x: 2.0, y: 0.85, z: -0.55 },
      { id: 'teddy-art', type: 'teddy', x: -1.5, y: 0.48, z: -1.15, scale: 0.8 },
    );
  }

  return props;
}

const PERSONALITY_BY_HOUSE: Record<string, 'nature' | 'books' | 'adventure' | 'creative' | 'cozy'> = {
  'house-adam': 'cozy',
  'house-lina': 'creative',
  'house-sami': 'adventure',
  'house-noor': 'books',
  'house-player': 'nature',
  'house-community': 'cozy',
};

function buildScene(houseId: string, ownerId: string, ownerName: string): InteriorSceneConfig {
  const room = getActiveCottageRoom();
  const themeDef = getHouseTheme(houseId);
  const personality = PERSONALITY_BY_HOUSE[houseId] ?? 'cozy';
  const props = buildDefaultProps(personality);
  return {
    houseId,
    ownerId,
    ownerName,
    theme: themeDef.theme,
    props,
    collisions: buildCollisionsFromProps(props),
    playerStart: { ...room.playerStart },
    npcStart: { ...room.npcStart },
    walkBounds: { ...room.walkBounds },
  };
}

/** @deprecated Prefer getInteriorSceneConfig — kept for tests that reference Adam layout */
export const ADAM_HOUSE_SCENE: InteriorSceneConfig = buildScene('house-adam', 'adam', 'Adam');

export function getGenericCozyScene(
  houseId: string,
  ownerId: string,
  ownerName: string,
  theme: InteriorTheme,
): InteriorSceneConfig {
  const scene = buildScene(houseId, ownerId, ownerName);
  return { ...scene, theme };
}

export function getInteriorSceneConfig(
  houseId: string,
  ownerId: string,
  ownerName: string,
): InteriorSceneConfig {
  return buildScene(houseId, ownerId, ownerName);
}
