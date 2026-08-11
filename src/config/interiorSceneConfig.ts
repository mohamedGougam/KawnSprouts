/**
 * Interior scene configuration — data-driven cutaway diorama rooms.
 * Art direction: pastel toy-like isometric miniature (original procedural assets).
 * Graphics: stylized 3D via React Three Fiber.
 */

import { getHouseTheme } from './houseThemes';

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
  /** Outer shell / frame color (pastel toy box) */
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

/** Shared walk bounds for the compact cutaway room */
const WALK = { minX: -1.85, maxX: 1.85, minZ: -1.55, maxZ: 1.65 };

const BASE_COLLISIONS: CollisionBox[] = [
  { id: 'bed', x: -1.35, z: -0.85, halfW: 0.72, halfD: 0.48 },
  { id: 'nightstand', x: -0.55, z: -1.15, halfW: 0.22, halfD: 0.2 },
  { id: 'table', x: 0.15, z: 0.25, halfW: 0.38, halfD: 0.38 },
  { id: 'chair', x: 0.85, z: 0.35, halfW: 0.26, halfD: 0.26 },
  { id: 'sofa', x: 0.2, z: -0.55, halfW: 0.55, halfD: 0.28 },
  { id: 'cabinet', x: 1.45, z: -0.9, halfW: 0.32, halfD: 0.28 },
  { id: 'chest', x: 1.4, z: -0.15, halfW: 0.26, halfD: 0.22 },
  { id: 'door', x: 1.55, z: 1.15, halfW: 0.28, halfD: 0.18 },
  { id: 'plant-r', x: 1.5, z: 0.45, halfW: 0.18, halfD: 0.18 },
];

/** Dense default layout — fully furnished miniature room */
function buildDefaultProps(personality: 'nature' | 'books' | 'adventure' | 'creative' | 'cozy'): InteriorProp[] {
  const props: InteriorProp[] = [
    /* LEFT — sleep */
    { id: 'bed', type: 'bed', x: -1.35, y: 0, z: -0.85, rotation: 0 },
    { id: 'nightstand', type: 'nightstand', x: -0.55, y: 0, z: -1.15 },
    { id: 'lamp', type: 'lamp', x: -0.55, y: 0.48, z: -1.15 },
    { id: 'slippers', type: 'slippers', x: -0.95, y: 0, z: -0.35 },
    { id: 'cushion-bed', type: 'cushion', x: -1.55, y: 0.42, z: -0.55, scale: 0.7 },

    /* WINDOW (left wall) */
    { id: 'window', type: 'window', x: -2.05, y: 1.25, z: -0.2, rotation: Math.PI / 2 },
    { id: 'curtain-l', type: 'curtain', x: -2.0, y: 1.15, z: -0.55 },
    { id: 'curtain-r', type: 'curtain', x: -2.0, y: 1.15, z: 0.15 },
    { id: 'plant-window', type: 'plant', x: -1.85, y: 0.85, z: 0.45, scale: 0.75 },

    /* CENTER — living */
    { id: 'rug', type: 'rug', x: 0.2, y: 0.01, z: 0.15, scale: 1.15 },
    { id: 'sofa', type: 'sofa', x: 0.2, y: 0, z: -0.55, rotation: 0 },
    { id: 'table', type: 'table', x: 0.15, y: 0, z: 0.35 },
    { id: 'chair', type: 'chair', x: 0.9, y: 0, z: 0.4, rotation: -0.4 },
    { id: 'teacup', type: 'teacup', x: 0.05, y: 0.36, z: 0.28 },
    { id: 'book', type: 'book', x: 0.28, y: 0.34, z: 0.4 },
    { id: 'vase', type: 'vase', x: 0.22, y: 0.36, z: 0.22 },

    /* BACK wall storage */
    { id: 'shelf', type: 'shelf', x: -0.15, y: 1.15, z: -1.72 },
    { id: 'painting', type: 'painting', x: -1.0, y: 1.35, z: -1.7 },
    { id: 'clock', type: 'clock', x: 0.75, y: 1.4, z: -1.7 },
    { id: 'heart-note', type: 'heart-note', x: 0.35, y: 1.15, z: -1.68 },
    { id: 'book-stack', type: 'book', x: 0.95, y: 0.08, z: -1.35, scale: 1.2 },
    { id: 'basket', type: 'basket', x: -0.7, y: 0, z: -1.35, scale: 0.85 },

    /* RIGHT — personal / entry */
    { id: 'cabinet', type: 'cabinet', x: 1.45, y: 0, z: -0.9 },
    { id: 'chest', type: 'chest', x: 1.4, y: 0, z: -0.15 },
    { id: 'plant-r', type: 'plant-floor', x: 1.5, y: 0, z: 0.45 },
    { id: 'door', type: 'door', x: 1.55, y: 0, z: 1.15, rotation: -0.15 },
    { id: 'doormat', type: 'doormat', x: 1.2, y: 0.01, z: 1.35 },
    { id: 'storage-box', type: 'storage-box', x: 0.85, y: 0, z: 1.15, scale: 0.8 },
    { id: 'plant-l', type: 'plant-floor', x: -1.55, y: 0, z: 0.95, scale: 0.85 },
  ];

  if (personality === 'nature' || personality === 'cozy') {
    props.push(
      { id: 'teddy', type: 'teddy', x: -1.1, y: 0.48, z: -0.7, scale: 0.9 },
      { id: 'plant-extra', type: 'plant-floor', x: -0.35, y: 0, z: 1.2, scale: 0.7 },
    );
  }
  if (personality === 'books') {
    props.push(
      { id: 'book-extra-1', type: 'book', x: -0.4, y: 0.08, z: -1.4, scale: 1.1 },
      { id: 'book-extra-2', type: 'book', x: 1.2, y: 0.85, z: -0.9, scale: 0.9 },
      { id: 'cushion-read', type: 'cushion', x: -0.2, y: 0, z: 0.85, scale: 1.1 },
    );
  }
  if (personality === 'adventure') {
    props.push(
      { id: 'chest-map', type: 'chest', x: -1.6, y: 0, z: 0.35, scale: 0.85 },
      { id: 'note-map', type: 'heart-note', x: 1.15, y: 1.15, z: -1.68 },
    );
  }
  if (personality === 'creative') {
    props.push(
      { id: 'cushion-art', type: 'cushion', x: 0.55, y: 0, z: 1.0, scale: 0.95 },
      { id: 'vase-extra', type: 'vase', x: 1.45, y: 0.85, z: -0.9 },
      { id: 'teddy-art', type: 'teddy', x: -1.15, y: 0.48, z: -0.65, scale: 0.8 },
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

function buildScene(
  houseId: string,
  ownerId: string,
  ownerName: string,
): InteriorSceneConfig {
  const themeDef = getHouseTheme(houseId);
  const personality = PERSONALITY_BY_HOUSE[houseId] ?? 'cozy';
  return {
    houseId,
    ownerId,
    ownerName,
    theme: themeDef.theme,
    props: buildDefaultProps(personality),
    collisions: BASE_COLLISIONS,
    playerStart: { x: 0.55, z: 1.2 },
    npcStart: { x: -0.15, z: 0.05 },
    walkBounds: WALK,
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
