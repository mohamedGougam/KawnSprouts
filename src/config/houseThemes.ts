/**
 * Shared pastel diorama themes for all house interiors.
 * Original palette — inspired by cozy isometric mobile rooms, not copied assets.
 */

import type { InteriorTheme } from './interiorSceneConfig';

export type HouseThemeId = 'cozy-mint' | 'berry-pink' | 'moon-lavender' | 'sunny-meadow';

export interface HouseThemeDefinition {
  id: HouseThemeId;
  name: string;
  description: string;
  theme: InteriorTheme;
}

export const HOUSE_THEMES: Record<HouseThemeId, HouseThemeDefinition> = {
  'cozy-mint': {
    id: 'cozy-mint',
    name: 'Cozy Mint',
    description: 'Mint, cream, warm wood, soft yellow, and plants.',
    theme: {
      wallColor: '#f3faf7',
      floorColor: '#c4a484',
      trimColor: '#8b6b4a',
      accentColor: '#5ec4a8',
      rugColor: '#a7e8d4',
      fabricColor: '#7dd3c0',
      roofColor: '#6bb8a0',
      shellColor: '#7ec8b3',
      shellInner: '#fff8f0',
      cushionColor: '#fde68a',
      secondaryFabric: '#fef3c7',
    },
  },
  'berry-pink': {
    id: 'berry-pink',
    name: 'Berry Pink',
    description: 'Blush pink, cream, coral, warm wood, lavender accents.',
    theme: {
      wallColor: '#fff5f7',
      floorColor: '#c9a88a',
      trimColor: '#a67c5d',
      accentColor: '#f4a4b8',
      rugColor: '#f9c5d1',
      fabricColor: '#f7a8be',
      roofColor: '#e891a8',
      shellColor: '#f0a0b4',
      shellInner: '#fff8fb',
      cushionColor: '#c4b5fd',
      secondaryFabric: '#fde2e8',
    },
  },
  'moon-lavender': {
    id: 'moon-lavender',
    name: 'Moon Lavender',
    description: 'Lavender, soft blue, warm cream, muted purple glow.',
    theme: {
      wallColor: '#f7f4ff',
      floorColor: '#b8a48c',
      trimColor: '#8f7a66',
      accentColor: '#b4a0e0',
      rugColor: '#d4c8f5',
      fabricColor: '#c5b6ea',
      roofColor: '#9b8bc9',
      shellColor: '#a794d4',
      shellInner: '#f8f6ff',
      cushionColor: '#bae6fd',
      secondaryFabric: '#e9e0ff',
    },
  },
  'sunny-meadow': {
    id: 'sunny-meadow',
    name: 'Sunny Meadow',
    description: 'Light yellow, mint, soft green, orange accents, flowers.',
    theme: {
      wallColor: '#fffbeb',
      floorColor: '#c9a878',
      trimColor: '#9a7348',
      accentColor: '#f5b84a',
      rugColor: '#fde68a',
      fabricColor: '#86efac',
      roofColor: '#f0b429',
      shellColor: '#f2c14e',
      shellInner: '#fffdf5',
      cushionColor: '#fdba74',
      secondaryFabric: '#d9f99d',
    },
  },
};

/** Map each village house to a theme + personality accent */
export const HOUSE_THEME_ASSIGNMENT: Record<string, HouseThemeId> = {
  'house-player': 'sunny-meadow',
  'house-adam': 'cozy-mint',
  'house-lina': 'berry-pink',
  'house-noor': 'moon-lavender',
  'house-sami': 'sunny-meadow',
  'house-community': 'berry-pink',
};

export function getHouseTheme(houseId: string): HouseThemeDefinition {
  const id = HOUSE_THEME_ASSIGNMENT[houseId] ?? 'cozy-mint';
  return HOUSE_THEMES[id];
}
