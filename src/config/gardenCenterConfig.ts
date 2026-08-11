import type { GardenPlantSpecies, PlantSpeciesId } from '../models';

/** All living plants at the Garden Center cost 5 gold. */
export const GARDEN_PLANT_PRICE_GOLD = 5;

/** Soft fertilizer pack — used when a plant's type asks for nutrients. */
export const FERTILIZER_PACK_PRICE_GOLD = 3;
export const FERTILIZER_PACK_SIZE = 1;
export const STARTING_FERTILIZER_PACKS = 2;

/** Max pots that fit on the garden shelf. */
export const GARDEN_SHELF_SLOTS = 6;

/** Reminder cadence so care alerts don't spam. */
export const CARE_REMINDER_COOLDOWN_MS = 4 * 60 * 60 * 1000;

const HOUR = 60 * 60 * 1000;

/**
 * Care rules vary by species:
 * - thirsty types want frequent water
 * - nutrient lovers want fertilizer more often
 */
export const GARDEN_PLANT_SPECIES: GardenPlantSpecies[] = [
  {
    id: 'mint-sprout',
    name: 'Mint Sprout',
    description: 'A peppy little mint. Loves frequent sips of water.',
    emoji: '🌿',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 6 * HOUR,
    fertilizerIntervalMs: 36 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 8,
    fertilizeBoostGrowth: 4,
  },
  {
    id: 'berry-bush',
    name: 'Berry Bush',
    description: 'Sweet berries ahead — keep the soil rich with fertilizer.',
    emoji: '🫐',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 12 * HOUR,
    fertilizerIntervalMs: 18 * HOUR,
    prefersFertilizer: true,
    waterBoostGrowth: 5,
    fertilizeBoostGrowth: 10,
  },
  {
    id: 'lavender-calm',
    name: 'Lavender Calm',
    description: 'Soft purple blooms. Prefers gentle, less frequent watering.',
    emoji: '💜',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 24 * HOUR,
    fertilizerIntervalMs: 48 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 6,
    fertilizeBoostGrowth: 6,
  },
  {
    id: 'sunny-daisy',
    name: 'Sunny Daisy',
    description: 'Bright and thirsty. Water often; fertilizer only now and then.',
    emoji: '🌼',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 8 * HOUR,
    fertilizerIntervalMs: 40 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 9,
    fertilizeBoostGrowth: 3,
  },
  {
    id: 'moon-fern',
    name: 'Moon Fern',
    description: 'A shady fern that drinks rarely but craves rich soil.',
    emoji: '🌙',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 30 * HOUR,
    fertilizerIntervalMs: 16 * HOUR,
    prefersFertilizer: true,
    waterBoostGrowth: 4,
    fertilizeBoostGrowth: 11,
  },
];

export function getPlantSpecies(id: PlantSpeciesId | string): GardenPlantSpecies | undefined {
  return GARDEN_PLANT_SPECIES.find((s) => s.id === id);
}

export function getNextShelfSlot(usedSlots: number[]): number | null {
  for (let i = 0; i < GARDEN_SHELF_SLOTS; i++) {
    if (!usedSlots.includes(i)) return i;
  }
  return null;
}
