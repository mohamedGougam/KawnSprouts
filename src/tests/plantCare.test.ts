import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../app/store/gameStore';
import { createDefaultState } from '../data/initialData';
import {
  GARDEN_PLANT_PRICE_GOLD,
  GARDEN_SHELF_SLOTS,
  getPlantSpecies,
} from '../config/gardenCenterConfig';
import {
  collectDueCareReminders,
  getPlantCareStatus,
  purchaseGardenPlant,
  waterGardenPlant,
  fertilizeGardenPlant,
} from '../services/plantCareService';
import { WATER_GENTLE_MS } from '../services/careNeedsService';

function resetStore() {
  const fresh = createDefaultState();
  useGameStore.setState({
    ...fresh,
    hydrated: true,
    pendingGardenLayout: null,
    decorationMode: false,
    selectedDecorationId: null,
    activeButterflyId: null,
    showWelcomeBack: false,
    welcomeBackMessage: '',
    speechBubble: null,
    lastTapTime: 0,
  });
}

describe('Garden Center plant care', () => {
  beforeEach(() => {
    localStorage.clear();
    resetStore();
  });

  it('sells plants for 5 gold and places them on the pot shelf', () => {
    const before = useGameStore.getState().currency.gold;
    const result = useGameStore.getState().purchaseGardenPlant('mint-sprout');
    expect(result.success).toBe(true);
    const s = useGameStore.getState();
    expect(s.currency.gold).toBe(before - GARDEN_PLANT_PRICE_GOLD);
    expect(s.gardenPlants).toHaveLength(1);
    expect(s.gardenPlants[0].speciesId).toBe('mint-sprout');
    expect(s.gardenPlants[0].shelfSlot).toBe(0);
  });

  it('refuses purchase when the shelf is full', () => {
    for (let i = 0; i < GARDEN_SHELF_SLOTS; i++) {
      const r = useGameStore.getState().purchaseGardenPlant('sunny-daisy');
      expect(r.success).toBe(true);
    }
    const blocked = useGameStore.getState().purchaseGardenPlant('lavender-calm');
    expect(blocked.success).toBe(false);
    expect(blocked.message).toMatch(/shelf is full/i);
  });

  it('waters and fertilizes based on plant need', () => {
    useGameStore.getState().purchaseGardenPlant('berry-bush');
    const plantId = useGameStore.getState().gardenPlants[0].id;
    const species = getPlantSpecies('berry-bush')!;

    // Fresh plant is content — watering blocked
    const tooSoon = useGameStore.getState().waterGardenPlant(plantId);
    expect(tooSoon.success).toBe(false);

    const overdueIso = new Date(
      Date.now() - Math.max(species.waterIntervalMs, species.fertilizerIntervalMs) - 1000,
    ).toISOString();
    useGameStore.setState({
      gardenPlants: useGameStore.getState().gardenPlants.map((p) => ({
        ...p,
        lastWateredAt: overdueIso,
        lastFertilizedAt: overdueIso,
      })),
    });

    const watered = useGameStore.getState().waterGardenPlant(plantId);
    expect(watered.success).toBe(true);

    const fert = useGameStore.getState().fertilizeGardenPlant(plantId);
    expect(fert.success).toBe(true);
    expect(useGameStore.getState().fertilizerPacks).toBe(1); // started with 2
  });

  it('uses species-specific care intervals', () => {
    const mint = getPlantSpecies('mint-sprout')!;
    const fern = getPlantSpecies('moon-fern')!;
    expect(mint.waterIntervalMs).toBeLessThan(fern.waterIntervalMs);
    expect(fern.prefersFertilizer).toBe(true);
    expect(mint.prefersFertilizer).toBe(false);

    const plant = {
      id: 'p1',
      speciesId: 'mint-sprout' as const,
      purchasedAt: new Date().toISOString(),
      lastWateredAt: new Date(Date.now() - mint.waterIntervalMs - 1000).toISOString(),
      lastFertilizedAt: new Date().toISOString(),
      growthPoints: 0,
      shelfSlot: 0,
      health: 80,
    };
    const status = getPlantCareStatus(plant)!;
    expect(status.water.level).not.toBe('content');
    expect(status.fertilizer.level).toBe('content');
  });

  it('creates Kawniee and plant care reminder notifications', () => {
    const plantResult = purchaseGardenPlant(
      'sunny-daisy',
      [],
      { gardenCoins: 0, heartSeeds: 0, diamonds: 0, gold: 100 },
      [],
    );
    expect(plantResult.success).toBe(true);
    const plant = plantResult.plant!;
    const species = getPlantSpecies(plant.speciesId)!;
    const thirstyPlant = {
      ...plant,
      lastWateredAt: new Date(Date.now() - species.waterIntervalMs * 3).toISOString(),
    };

    const due = collectDueCareReminders({
      sproutName: 'Pip',
      lastWateredAt: new Date(Date.now() - WATER_GENTLE_MS - 1000).toISOString(),
      plants: [thirstyPlant],
      lastCareReminders: {},
      kawnieeGentleMs: WATER_GENTLE_MS,
    });

    expect(due.some((d) => d.key === 'kawniee-water')).toBe(true);
    expect(due.some((d) => d.key === `plant-${plant.id}-water`)).toBe(true);

    useGameStore.setState({
      lastWateredAt: new Date(Date.now() - WATER_GENTLE_MS - 1000).toISOString(),
      gardenPlants: [thirstyPlant],
      lastCareReminders: {},
      notifications: [],
    });
    useGameStore.getState().syncCareNotifications();
    const notes = useGameStore.getState().notifications;
    expect(notes.some((n) => n.type === 'care')).toBe(true);
    expect(notes.some((n) => /Pip/.test(n.message))).toBe(true);
  });

  it('service helpers reject fertilize without packs', () => {
    const plantResult = purchaseGardenPlant(
      'moon-fern',
      [],
      { gardenCoins: 0, heartSeeds: 0, diamonds: 0, gold: 100 },
      [],
    );
    const plant = {
      ...plantResult.plant!,
      lastFertilizedAt: new Date(Date.now() - 40 * 60 * 60 * 1000).toISOString(),
    };
    const r = fertilizeGardenPlant(plant.id, [plant], 0);
    expect(r.success).toBe(false);
    const watered = waterGardenPlant(plant.id, [
      {
        ...plant,
        lastWateredAt: new Date(Date.now() - 40 * 60 * 60 * 1000).toISOString(),
      },
    ]);
    expect(watered.success).toBe(true);
  });
});
