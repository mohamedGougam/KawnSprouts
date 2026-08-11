import type { CareNeedLevel, GardenPlantSpecies, OwnedGardenPlant } from '../models';
import {
  CARE_REMINDER_COOLDOWN_MS,
  FERTILIZER_PACK_PRICE_GOLD,
  FERTILIZER_PACK_SIZE,
  GARDEN_PLANT_PRICE_GOLD,
  getNextShelfSlot,
  getPlantSpecies,
} from '../config/gardenCenterConfig';
import { applyTransaction, canAfford } from './currencyService';
import type { CurrencyBalance, CurrencyTransaction } from '../models';
import { generateId } from '../utils/gameUtils';

export interface PlantNeedDetail {
  level: CareNeedLevel;
  hoursOverdue: number;
  message: string;
  actionLabel: string;
}

export interface PlantCareStatus {
  plant: OwnedGardenPlant;
  species: GardenPlantSpecies;
  water: PlantNeedDetail;
  fertilizer: PlantNeedDetail;
  /** Highest urgency across water + fertilizer */
  overall: CareNeedLevel;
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

export function getPlantCareStatus(plant: OwnedGardenPlant, now = Date.now()): PlantCareStatus | null {
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return null;

  const waterElapsed = now - new Date(plant.lastWateredAt).getTime();
  const fertElapsed = now - new Date(plant.lastFertilizedAt).getTime();

  const water = needFromElapsed(waterElapsed, species.waterIntervalMs, 'water', species.name);
  const fertilizer = needFromElapsed(
    fertElapsed,
    species.fertilizerIntervalMs,
    'fertilizer',
    species.name,
  );

  return {
    plant,
    species,
    water,
    fertilizer,
    overall: maxLevel(water.level, fertilizer.level),
  };
}

export function listPlantCareStatuses(
  plants: OwnedGardenPlant[],
  now = Date.now(),
): PlantCareStatus[] {
  return plants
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

  const slot = getNextShelfSlot(plants.map((p) => p.shelfSlot));
  if (slot === null) {
    return { success: false, message: 'Your pot shelf is full. Care for the plants you have first!' };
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
  };

  return {
    success: true,
    message: `${species.name} is on your shelf in a cozy pot!`,
    plants: [...plants, plant],
    balance: spent.balance,
    transactions: spent.transactions,
    plant,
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
  const idx = plants.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = plants[idx];
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return { success: false, message: 'Unknown plant type.' };

  const status = getPlantCareStatus(plant);
  if (status && status.water.level === 'content') {
    return { success: false, message: `${species.name} is already nicely watered.` };
  }

  const next = [...plants];
  next[idx] = {
    ...plant,
    lastWateredAt: new Date().toISOString(),
    growthPoints: plant.growthPoints + species.waterBoostGrowth,
    health: Math.min(100, plant.health + 12),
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
  const idx = plants.findIndex((p) => p.id === plantId);
  if (idx < 0) return { success: false, message: 'Plant not found.' };
  const plant = plants[idx];
  const species = getPlantSpecies(plant.speciesId);
  if (!species) return { success: false, message: 'Unknown plant type.' };

  const status = getPlantCareStatus(plant);
  if (status && status.fertilizer.level === 'content') {
    return { success: false, message: `${species.name} soil is already rich enough for now.` };
  }

  const next = [...plants];
  next[idx] = {
    ...plant,
    lastFertilizedAt: new Date().toISOString(),
    growthPoints: plant.growthPoints + species.fertilizeBoostGrowth,
    health: Math.min(100, plant.health + 15),
  };
  return {
    success: true,
    message: `You fed ${species.name} with soft fertilizer.`,
    plants: next,
    fertilizerPacks: fertilizerPacks - 1,
  };
}

export interface CareReminderCandidate {
  key: string;
  message: string;
}

/** Build Kawniee + plant care reminders that are due. */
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

  for (const plant of opts.plants) {
    const status = getPlantCareStatus(plant, now);
    if (!status) continue;
    const { species, water, fertilizer } = status;

    if (water.level !== 'content' && canRemind(`plant-${plant.id}-water`)) {
      due.push({
        key: `plant-${plant.id}-water`,
        message: `${species.emoji} ${water.message} Open your garden to care for it.`,
      });
    }

    if (fertilizer.level !== 'content' && canRemind(`plant-${plant.id}-fertilizer`)) {
      // Prefer fertilizer reminder for nutrient-loving types when both are due
      if (species.prefersFertilizer || fertilizer.level === 'urgent' || water.level === 'content') {
        due.push({
          key: `plant-${plant.id}-fertilizer`,
          message: `${species.emoji} ${fertilizer.message} Grab a fertilizer pack if you need one.`,
        });
      }
    }
  }

  return due;
}
