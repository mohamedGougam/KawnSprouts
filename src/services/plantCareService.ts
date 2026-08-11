import type {
  CareNeedLevel,
  CurrencyBalance,
  CurrencyTransaction,
  GardenCell,
  GardenPlantSpecies,
  OwnedGardenPlant,
} from '../models';
import {
  CARE_REMINDER_COOLDOWN_MS,
  FERTILIZER_PACK_PRICE_GOLD,
  FERTILIZER_PACK_SIZE,
  GARDEN_PLANT_PRICE_GOLD,
  PLANT_SELL_REFUND_GOLD,
  formatFertilizerCadence,
  formatWaterCadence,
  getNextShelfSlot,
  getPlantSpecies,
  getShelfPlants,
} from '../config/gardenCenterConfig';
import { applyTransaction, canAfford } from './currencyService';
import { generateId } from '../utils/gameUtils';

export interface PlantNeedDetail {
  level: CareNeedLevel;
  hoursOverdue: number;
  message: string;
  actionLabel: string;
}

export interface PlantSoilReadiness {
  ready: boolean;
  growthPoints: number;
  required: number;
  remaining: number;
  message: string;
}

export interface PlantCareStatus {
  plant: OwnedGardenPlant;
  species: GardenPlantSpecies;
  water: PlantNeedDetail;
  fertilizer: PlantNeedDetail;
  overall: CareNeedLevel;
  soil: PlantSoilReadiness;
  lesson: string;
  waterCadence: string;
  fertilizerCadence: string;
}

export function normalizeGardenPlant(plant: OwnedGardenPlant): OwnedGardenPlant {
  return {
    ...plant,
    location: plant.location ?? 'shelf',
    shelfSlot: plant.location === 'soil' ? null : (plant.shelfSlot ?? 0),
    soilPosition: plant.soilPosition ?? null,
    watersGiven: plant.watersGiven ?? 0,
    fertilizersGiven: plant.fertilizersGiven ?? 0,
  };
}

export function normalizeGardenPlants(plants: OwnedGardenPlant[]): OwnedGardenPlant[] {
  return (plants ?? []).map(normalizeGardenPlant);
}

function needFromElapsed(
  elapsedMs: number,
  intervalMs: number,
  kind: 'water' | 'fertilizer',
  plantName: string,
): PlantNeedDetail {
  const overdue = elapsedMs - intervalMs;
  const hoursOverdue = Math.max(0, overdue / (60 * 60 * 1000));

  if (elapsedMs >= intervalMs * 2.5) {
    return {
      level: 'urgent',
      hoursOverdue,
      message:
        kind === 'water'
          ? `${plantName} is wilting for a drink.`
          : `${plantName} soil is tired — fertilizer would help a lot.`,
      actionLabel: kind === 'water' ? 'Water plant' : 'Add fertilizer',
    };
  }

  if (elapsedMs >= intervalMs) {
    return {
      level: 'gentle',
      hoursOverdue,
      message:
        kind === 'water'
          ? `${plantName} would love a little water.`
          : `${plantName} could use a soft fertilizer boost.`,
      actionLabel: kind === 'water' ? 'Water plant' : 'Add fertilizer',
    };
  }

  return {
    level: 'content',
    hoursOverdue: 0,
    message:
      kind === 'water'
        ? `${plantName} is nicely watered.`
        : `${plantName} soil feels rich and happy.`,
    actionLabel: '',
  };
}

function maxLevel(a: CareNeedLevel, b: CareNeedLevel): CareNeedLevel {
  const rank = { content: 0, gentle: 1, urgent: 2 } as const;
  return rank[a] >= rank[b] ? a : b;
}

export function getSoilReadiness(plant: OwnedGardenPlant, species: GardenPlantSpecies): PlantSoilReadiness {
  const required = species.shelfReadyGrowth;
  const remaining = Math.max(0, required - plant.growthPoints);
  const ready = remaining === 0;
  if (plant.location === 'soil') {
    return {
      ready: true,
      growthPoints: plant.growthPoints,
      required,
      remaining: 0,
      message: `${species.name} is growing in the garden soil.`,
    };
  }
  if (ready) {
    return {
      ready: true,
      growthPoints: plant.growthPoints,
      required,
      remaining: 0,
      message: `${species.name} is ready to move to the soil! Open Decorate to plant it.`,
    };
  }
  return {
    ready: false,
    growthPoints: plant.growthPoints,
    required,
    remaining,
    message: `${species.name} needs more time on the shelf (${plant.growthPoints}/${required} growth). Keep watering and fertilizing.`,
  };
}

export function getPlantCareStatus(plant: OwnedGardenPlant, now = Date.now()): PlantCareStatus | null {
  const normalized = normalizeGardenPlant(plant);
  const species = getPlantSpecies(normalized.speciesId);
  if (!species) return null;

  const waterElapsed = now - new Date(normalized.lastWateredAt).getTime();
  const fertElapsed = now - new Date(normalized.lastFertilizedAt).getTime();

  const water = needFromElapsed(waterElapsed, species.waterIntervalMs, 'water', species.name);
  const fertilizer = needFromElapsed(
    fertElapsed,
    species.fertilizerIntervalMs,
    'fertilizer',
    species.name,
  );

  return {
    plant: normalized,
    species,
    water,
    fertilizer,
    overall: maxLevel(water.level, fertilizer.level),
    soil: getSoilReadiness(normalized, species),
    lesson: species.careLesson,
    waterCadence: formatWaterCadence(species),
    fertilizerCadence: formatFertilizerCadence(species),
  };
}

export function listPlantCareStatuses(
  plants: OwnedGardenPlant[],
  now = Date.now(),
): PlantCareStatus[] {
  return normalizeGardenPlants(plants)
    .map((p) => getPlantCareStatus(p, now))
    .filter((s): s is PlantCareStatus => s !== null)
    .sort((a, b) => {
      const rank = { urgent: 0, gentle: 1, content: 2 };
      return rank[a.overall] - rank[b.overall];
    });
}

export function purchaseGardenPlant(
  speciesId: string,
  plants: OwnedGardenPlant[],
  balance: CurrencyBalance,
  transactions: CurrencyTransaction[],
): {
  success: boolean;
  message: string;
  plants?: OwnedGardenPlant[];
  balance?: CurrencyBalance;
  transactions?: CurrencyTransaction[];
  plant?: OwnedGardenPlant;
} {
  const species = getPlantSpecies(speciesId);
  if (!species) return { success: false, message: 'Plant not found at the Garden Center.' };

  const normalized = normalizeGardenPlants(plants);
  const shelf = getShelfPlants(normalized);
  const slot = getNextShelfSlot(shelf.map((p) => p.shelfSlot as number));
  if (slot === null) {
    return { success: false, message: 'Both pot shelves are full. Sell or plant some in soil first!' };
  }

  const price = species.priceGold ?? GARDEN_PLANT_PRICE_GOLD;
  if (!canAfford(balance, 'gold', price)) {
    return {
      success: false,
      message: `Need ${price} gold coins (you have ${balance.gold}).`,
    };
  }

  const spent = applyTransaction(
    balance,
    transactions,
    'gold',
    price,
    'spend',
    `Garden Center: ${species.name}`,
  );
  if (!spent.success) {
    return { success: false, message: 'Could not complete the purchase.' };
  }

  const now = new Date().toISOString();
  const plant: OwnedGardenPlant = {
    id: generateId('plant'),
    speciesId: species.id,
    purchasedAt: now,
    lastWateredAt: now,
    lastFertilizedAt: now,
    growthPoints: 0,
    shelfSlot: slot,
    health: 100,
    location: 'shelf',
    soilPosition: null,
    watersGiven: 0,
    fertilizersGiven: 0,
  };

  return {
    success: true,
    message: `${species.name} is on your shelf in a cozy pot!`,
    plants: [...normalized, plant],
    balance: spent.balance,
    transactions: spent.transactions,
    plant,
  };
}

export function sellGardenPlant(
  plantId: string,
  plants: OwnedGardenPlant[],
  balance: CurrencyBalance,
  transactions: CurrencyTransaction[],
): {
  success: boolean;
  message: string;
  plants?: OwnedGardenPlant[];
  balance?: CurrencyBalance;
  transactions?: CurrencyTransaction[];
} {
  const normalized = normalizeGardenPlants(plants);
  const plant = normalized.find((p) => p.id === plantId);
  if (!plant) return { success: false, message: 'Plant not found.' };
  const species = getPlantSpecies(plant.speciesId);
  const refund = species?.priceGold ?? PLANT_SELL_REFUND_GOLD;

  const earned = applyTransaction(
    balance,
    transactions,
    'gold',
    refund,
    'earn',
    `Sold plant: ${species?.name ?? 'plant'}`,
  );
  if (!earned.success) return { success: false, message: 'Could not refund gold.' };

  return {
    success: true,
    message: `Returned ${species?.name ?? 'plant'} for ${refund} gold.`,
    plants: normalized.filter((p) => p.id !== plantId),
    balance: earned.balance,
    transactions: earned.transactions,
  };
}

export function purchaseFertilizerPack(
  balance: CurrencyBalance,
  transactions: CurrencyTransaction[],
  fertilizerPacks: number,
  packs = FERTILIZER_PACK_SIZE,
): {
  success: boolean;
  message: string;
  balance?: CurrencyBalance;
  transactions?: CurrencyTransaction[];
  fertilizerPacks?: number;
} {
  const price = FERTILIZER_PACK_PRICE_GOLD * packs;
  if (!canAfford(balance, 'gold', price)) {
    return {
      success: false,
      message: `Need ${price} gold for fertilizer (you have ${balance.gold}).`,
    };
  }
  const spent = applyTransaction(
    balance,
    transactions,
    'gold',
    price,
    'spend',
    'Garden Center: fertilizer pack',
  );
  if (!spent.success) return { success: false, message: 'Could not buy fertilizer.' };

  return {
    success: true,
    message: `Got ${packs} fertilizer pack${packs === 1 ? '' : 's'}!`,
    balance: spent.balance,
    transactions: spent.transactions,
    fertilizerPacks: fertilizerPacks + packs,
  };
}

export function waterGardenPlant(
  plantId: string,
  plants: OwnedGardenPlant[],
): { success: boolean; message: string; plants?: OwnedGardenPlant[] } {
  const normalized = normalizeGardenPlants(plants);
  const idx = normalized.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = normalized[idx];
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return { success: false, message: 'Unknown plant type.' };

  const status = getPlantCareStatus(plant);
  if (status && status.water.level === 'content') {
    return { success: false, message: `${species.name} is already nicely watered.` };
  }

  const next = [...normalized];
  next[idx] = {
    ...plant,
    lastWateredAt: new Date().toISOString(),
    growthPoints: plant.growthPoints + species.waterBoostGrowth,
    health: Math.min(100, plant.health + 12),
    watersGiven: plant.watersGiven + 1,
  };
  return {
    success: true,
    message: `You watered ${species.name}. It looks happier already!`,
    plants: next,
  };
}

export function fertilizeGardenPlant(
  plantId: string,
  plants: OwnedGardenPlant[],
  fertilizerPacks: number,
): {
  success: boolean;
  message: string;
  plants?: OwnedGardenPlant[];
  fertilizerPacks?: number;
} {
  if (fertilizerPacks < 1) {
    return { success: false, message: 'No fertilizer packs left. Visit the Garden Center!' };
  }
  const normalized = normalizeGardenPlants(plants);
  const idx = normalized.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = normalized[idx];
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return { success: false, message: 'Unknown plant type.' };

  const status = getPlantCareStatus(plant);
  if (status && status.fertilizer.level === 'content') {
    return { success: false, message: `${species.name} soil is already rich enough for now.` };
  }

  const next = [...normalized];
  next[idx] = {
    ...plant,
    lastFertilizedAt: new Date().toISOString(),
    growthPoints: plant.growthPoints + species.fertilizeBoostGrowth,
    health: Math.min(100, plant.health + 15),
    fertilizersGiven: plant.fertilizersGiven + 1,
  };
  return {
    success: true,
    message: `You fed ${species.name} with soft fertilizer.`,
    plants: next,
    fertilizerPacks: fertilizerPacks - 1,
  };
}

function soilCellTaken(plants: OwnedGardenPlant[], cell: GardenCell, exceptId?: string): boolean {
  return plants.some(
    (p) =>
      p.id !== exceptId &&
      p.location === 'soil' &&
      p.soilPosition?.x === cell.x &&
      p.soilPosition?.y === cell.y,
  );
}

export function placePlantInSoil(
  plantId: string,
  cell: GardenCell,
  plants: OwnedGardenPlant[],
): { success: boolean; message: string; plants?: OwnedGardenPlant[] } {
  const normalized = normalizeGardenPlants(plants);
  const idx = normalized.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = normalized[idx];
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return { success: false, message: 'Unknown plant type.' };

  if (plant.location === 'shelf') {
    const readiness = getSoilReadiness(plant, species);
    if (!readiness.ready) {
      return { success: false, message: readiness.message };
    }
  }

  if (soilCellTaken(normalized, cell, plantId)) {
    return { success: false, message: 'Another plant is already in that soil spot.' };
  }

  const next = [...normalized];
  next[idx] = {
    ...plant,
    location: 'soil',
    shelfSlot: null,
    soilPosition: { ...cell },
  };

  return {
    success: true,
    message:
      plant.location === 'soil'
        ? `Moved ${species.name} to a new soil spot.`
        : `${species.name} left the shelf and is planted in the soil!`,
    plants: next,
  };
}

export function returnPlantToShelf(
  plantId: string,
  plants: OwnedGardenPlant[],
): { success: boolean; message: string; plants?: OwnedGardenPlant[] } {
  const normalized = normalizeGardenPlants(plants);
  const idx = normalized.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = normalized[idx];
  if (plant.location !== 'soil') {
    return { success: false, message: 'That plant is already on the shelf.' };
  }
  const species = getPlantSpecies(plant.speciesId);
  const shelf = getShelfPlants(normalized.filter((p) => p.id !== plantId));
  const slot = getNextShelfSlot(shelf.map((p) => p.shelfSlot as number));
  if (slot === null) {
    return { success: false, message: 'No free shelf slot. Sell a plant or free a spot first.' };
  }

  const next = [...normalized];
  next[idx] = {
    ...plant,
    location: 'shelf',
    shelfSlot: slot,
    soilPosition: null,
  };
  return {
    success: true,
    message: `${species?.name ?? 'Plant'} is back on the pot shelf.`,
    plants: next,
  };
}

export interface CareReminderCandidate {
  key: string;
  message: string;
}

export function collectDueCareReminders(opts: {
  sproutName: string;
  lastWateredAt: string;
  plants: OwnedGardenPlant[];
  lastCareReminders: Record<string, string>;
  kawnieeGentleMs: number;
  now?: number;
}): CareReminderCandidate[] {
  const now = opts.now ?? Date.now();
  const due: CareReminderCandidate[] = [];

  const canRemind = (key: string) => {
    const prev = opts.lastCareReminders[key];
    if (!prev) return true;
    return now - new Date(prev).getTime() >= CARE_REMINDER_COOLDOWN_MS;
  };

  const kawnieeElapsed = now - new Date(opts.lastWateredAt).getTime();
  if (kawnieeElapsed >= opts.kawnieeGentleMs && canRemind('kawniee-water')) {
    due.push({
      key: 'kawniee-water',
      message: `Time to water ${opts.sproutName} — your Kawniee is getting thirsty.`,
    });
  }

  for (const plant of normalizeGardenPlants(opts.plants)) {
    const status = getPlantCareStatus(plant, now);
    if (!status) continue;
    const { species, water, fertilizer, soil } = status;

    if (water.level !== 'content' && canRemind(`plant-${plant.id}-water`)) {
      due.push({
        key: `plant-${plant.id}-water`,
        message: `${species.emoji} ${water.message} Open your garden to care for it.`,
      });
    }

    if (fertilizer.level !== 'content' && canRemind(`plant-${plant.id}-fertilizer`)) {
      if (species.prefersFertilizer || fertilizer.level === 'urgent' || water.level === 'content') {
        due.push({
          key: `plant-${plant.id}-fertilizer`,
          message: `${species.emoji} ${fertilizer.message} Grab a fertilizer pack if you need one.`,
        });
      }
    }

    if (
      plant.location === 'shelf' &&
      soil.ready &&
      canRemind(`plant-${plant.id}-transplant`)
    ) {
      due.push({
        key: `plant-${plant.id}-transplant`,
        message: `${species.emoji} ${species.name} is ready for soil — use Decorate to plant it in the ground.`,
      });
    }
  }

  return due;
}
