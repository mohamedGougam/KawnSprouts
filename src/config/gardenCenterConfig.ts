import type { GardenPlantSpecies, PlantSpeciesId } from '../models';

/** All living plants at the Garden Center cost 5 gold. */
export const GARDEN_PLANT_PRICE_GOLD = 5;
export const PLANT_SELL_REFUND_GOLD = 5;

/** Soft fertilizer pack — used when a plant's type asks for nutrients. */
export const FERTILIZER_PACK_PRICE_GOLD = 3;
export const FERTILIZER_PACK_SIZE = 1;
export const STARTING_FERTILIZER_PACKS = 2;

/** Two shelf rows × 6 pots (second row unlocks when the first is full). */
export const GARDEN_SHELF_SLOTS_PER_ROW = 6;
export const GARDEN_SHELF_ROWS = 2;
export const GARDEN_SHELF_SLOTS = GARDEN_SHELF_SLOTS_PER_ROW * GARDEN_SHELF_ROWS;

/** Reminder cadence so care alerts don't spam. */
export const CARE_REMINDER_COOLDOWN_MS = 4 * 60 * 60 * 1000;

const HOUR = 60 * 60 * 1000;

/**
 * Care rules vary by species — educational nursery plants.
 * shelfReadyGrowth = growth points needed before transplanting to soil.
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
    shelfReadyGrowth: 16,
    waterTimesPerDay: 4,
    fertilizerEveryDays: 1.5,
    careLesson:
      'Mint roots stay shallow — small, frequent watering keeps leaves bright without drowning them.',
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
    shelfReadyGrowth: 20,
    waterTimesPerDay: 2,
    fertilizerEveryDays: 0.75,
    careLesson:
      'Berry bushes are hungry growers. Fertilizer builds strong stems before they move outdoors.',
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
    shelfReadyGrowth: 12,
    waterTimesPerDay: 1,
    fertilizerEveryDays: 2,
    careLesson:
      'Lavender likes to dry between drinks. Overwatering on the shelf can slow its bloom.',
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
    shelfReadyGrowth: 18,
    waterTimesPerDay: 3,
    fertilizerEveryDays: 1.5,
    careLesson:
      'Daisies drink sunshine and water. Keep them hydrated on the shelf before soil transplant.',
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
    shelfReadyGrowth: 22,
    waterTimesPerDay: 0.8,
    fertilizerEveryDays: 0.7,
    careLesson:
      'Ferns love humidity and nutrients more than frequent pours. Feed the soil, then plant.',
  },
  {
    id: 'snake-plant',
    name: 'Snake Plant',
    description: 'Tall sturdy leaves. Very patient — water sparingly.',
    emoji: '🪴',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 48 * HOUR,
    fertilizerIntervalMs: 72 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 5,
    fertilizeBoostGrowth: 5,
    shelfReadyGrowth: 10,
    waterTimesPerDay: 0.5,
    fertilizerEveryDays: 3,
    careLesson:
      'Snake plants store water in their leaves. Waiting between waterings teaches patience.',
  },
  {
    id: 'aloe-friend',
    name: 'Aloe Friend',
    description: 'A spiky succulent that thrives on light care.',
    emoji: '🌵',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 36 * HOUR,
    fertilizerIntervalMs: 60 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 6,
    fertilizeBoostGrowth: 4,
    shelfReadyGrowth: 12,
    waterTimesPerDay: 0.7,
    fertilizerEveryDays: 2.5,
    careLesson:
      'Succulents dislike soggy roots. A little water goes a long way on the nursery shelf.',
  },
  {
    id: 'basil-buddy',
    name: 'Basil Buddy',
    description: 'Kitchen-herb energy. Needs steady water and a soft feed.',
    emoji: '🥬',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 10 * HOUR,
    fertilizerIntervalMs: 28 * HOUR,
    prefersFertilizer: true,
    waterBoostGrowth: 7,
    fertilizeBoostGrowth: 8,
    shelfReadyGrowth: 18,
    waterTimesPerDay: 2.5,
    fertilizerEveryDays: 1.2,
    careLesson:
      'Basil grows fast when watered regularly and given nutrients — great for learning balance.',
  },
  {
    id: 'rose-bud',
    name: 'Rose Bud',
    description: 'A delicate bud that needs both water and fertilizer love.',
    emoji: '🌹',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 14 * HOUR,
    fertilizerIntervalMs: 20 * HOUR,
    prefersFertilizer: true,
    waterBoostGrowth: 6,
    fertilizeBoostGrowth: 9,
    shelfReadyGrowth: 24,
    waterTimesPerDay: 1.7,
    fertilizerEveryDays: 0.8,
    careLesson:
      'Roses are balanced carers: keep moisture steady and feed the soil before planting out.',
  },
  {
    id: 'cactus-pip',
    name: 'Cactus Pip',
    description: 'Desert tough. Almost never thirsty; fertilizer is rare.',
    emoji: '🌵',
    priceGold: GARDEN_PLANT_PRICE_GOLD,
    waterIntervalMs: 72 * HOUR,
    fertilizerIntervalMs: 96 * HOUR,
    prefersFertilizer: false,
    waterBoostGrowth: 4,
    fertilizeBoostGrowth: 3,
    shelfReadyGrowth: 8,
    waterTimesPerDay: 0.3,
    fertilizerEveryDays: 4,
    careLesson:
      'Desert plants teach us that “less is more.” Overcare can hurt more than neglect.',
  },
];

export function getPlantSpecies(id: PlantSpeciesId | string): GardenPlantSpecies | undefined {
  return GARDEN_PLANT_SPECIES.find((s) => s.id === id);
}

export function getShelfPlants<T extends { location?: string; shelfSlot: number | null }>(
  plants: T[],
): T[] {
  return plants.filter((p) => (p.location ?? 'shelf') !== 'soil' && p.shelfSlot !== null);
}

export function getSoilPlants<T extends { location?: string }>(plants: T[]): T[] {
  return plants.filter((p) => p.location === 'soil');
}

export function getNextShelfSlot(usedSlots: number[]): number | null {
  for (let i = 0; i < GARDEN_SHELF_SLOTS; i++) {
    if (!usedSlots.includes(i)) return i;
  }
  return null;
}

export function isFirstShelfFull(shelfSlotsInUse: number[]): boolean {
  const firstRow = new Set(
    shelfSlotsInUse.filter((s) => s >= 0 && s < GARDEN_SHELF_SLOTS_PER_ROW),
  );
  return firstRow.size >= GARDEN_SHELF_SLOTS_PER_ROW;
}

export function shouldShowSecondShelf(shelfSlotsInUse: number[]): boolean {
  return isFirstShelfFull(shelfSlotsInUse) || shelfSlotsInUse.some((s) => s >= GARDEN_SHELF_SLOTS_PER_ROW);
}

export function formatWaterCadence(species: GardenPlantSpecies): string {
  const hours = Math.round(species.waterIntervalMs / HOUR);
  return hours >= 24 ? `about every ${Math.round(hours / 24)} day(s)` : `about every ${hours} hours`;
}

export function formatFertilizerCadence(species: GardenPlantSpecies): string {
  const hours = Math.round(species.fertilizerIntervalMs / HOUR);
  return hours >= 24 ? `about every ${Math.round(hours / 24)} day(s)` : `about every ${hours} hours`;
}
