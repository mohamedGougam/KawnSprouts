import type { WorldPosition } from '../models';
import { WORLD_SCALE } from './worldConstants';

const s = (x: number, y: number): WorldPosition => ({
  x: Math.round(x * WORLD_SCALE),
  y: Math.round(y * WORLD_SCALE),
});

/** diamond/gold orbs, coin jars (+50 gold), blue gem rocks (+diamonds) */
export type TreasureType = 'diamond' | 'gold' | 'jar' | 'gem-rock';

export interface WorldTreasure {
  id: string;
  type: TreasureType;
  position: WorldPosition;
  amount: number;
}

/** Collectibles hidden around the village — respawn daily */
export const WORLD_TREASURES: WorldTreasure[] = [
  /* Floating diamonds */
  { id: 'gem-1', type: 'diamond', position: s(920, 1560), amount: 1 },
  { id: 'gem-2', type: 'diamond', position: s(1280, 1640), amount: 1 },
  { id: 'gem-3', type: 'diamond', position: s(620, 920), amount: 1 },
  { id: 'gem-4', type: 'diamond', position: s(1680, 1280), amount: 1 },
  { id: 'gem-5', type: 'diamond', position: s(380, 1580), amount: 1 },
  { id: 'gem-6', type: 'diamond', position: s(1420, 1880), amount: 1 },
  { id: 'gem-7', type: 'diamond', position: s(1920, 420), amount: 1 },
  { id: 'gem-8', type: 'diamond', position: s(1050, 1450), amount: 1 },

  /* Gold coin sparkles */
  { id: 'gold-1', type: 'gold', position: s(880, 1720), amount: 3 },
  { id: 'gold-2', type: 'gold', position: s(1350, 1820), amount: 3 },
  { id: 'gold-3', type: 'gold', position: s(540, 620), amount: 5 },
  { id: 'gold-4', type: 'gold', position: s(1750, 1550), amount: 3 },
  { id: 'gold-5', type: 'gold', position: s(1180, 1420), amount: 4 },
  { id: 'gold-6', type: 'gold', position: s(1620, 1980), amount: 5 },

  /* Coin jars — tap for a big gold splash */
  { id: 'jar-1', type: 'jar', position: s(1100, 1680), amount: 50 },
  { id: 'jar-2', type: 'jar', position: s(1480, 1520), amount: 50 },
  { id: 'jar-3', type: 'jar', position: s(720, 1480), amount: 50 },
  { id: 'jar-4', type: 'jar', position: s(1880, 1780), amount: 50 },
  { id: 'jar-5', type: 'jar', position: s(980, 1980), amount: 50 },
  { id: 'jar-6', type: 'jar', position: s(1580, 1180), amount: 50 },

  /* Blue gem rocks — tap for diamonds */
  { id: 'rock-1', type: 'gem-rock', position: s(860, 1520), amount: 2 },
  { id: 'rock-2', type: 'gem-rock', position: s(1320, 1920), amount: 2 },
  { id: 'rock-3', type: 'gem-rock', position: s(580, 1780), amount: 3 },
  { id: 'rock-4', type: 'gem-rock', position: s(1780, 1420), amount: 2 },
  { id: 'rock-5', type: 'gem-rock', position: s(1220, 1120), amount: 2 },
  { id: 'rock-6', type: 'gem-rock', position: s(2020, 1620), amount: 3 },
  { id: 'rock-7', type: 'gem-rock', position: s(450, 1250), amount: 2 },
  { id: 'rock-8', type: 'gem-rock', position: s(2150, 1950), amount: 2 },
];

export const SHOP_UNLOCK_DIAMONDS = 10;

export function treasureCurrency(type: TreasureType): 'diamonds' | 'gold' {
  return type === 'diamond' || type === 'gem-rock' ? 'diamonds' : 'gold';
}

export function treasureLabel(type: TreasureType): string {
  switch (type) {
    case 'jar':
      return 'coin jar';
    case 'gem-rock':
      return 'gem rock';
    case 'diamond':
      return 'diamond';
    default:
      return 'gold';
  }
}
