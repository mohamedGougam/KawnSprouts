import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../app/store/gameStore';
import { createDefaultState } from '../data/initialData';
import {
  GARDEN_PLANT_PRICE_GOLD,
  GARDEN_SHELF_SLOTS,
  GARDEN_SHELF_SLOTS_PER_ROW,
  getPlantSpecies,
  shouldShowSecondShelf,
} from '../config/gardenCenterConfig';
import {
  collectDueCareReminders,
  getPlantCareStatus,
  placePlantInSoil,
  purchaseGardenPlant,
  sellGardenPlant,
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
    pendingGardenPlants: null,
    decorationMode: false,
    selectedDecorationId: null,
    selectedPlantId: null,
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
    expect(s.gardenPlants[0].location).toBe('shelf');
  });

  it('refunds gold when a plant is removed', () => {
    useGameStore.getState().purchaseGardenPlant('aloe-friend');
    const before = useGameStore.getState().currency.gold;
    const id = useGameStore.getState().gardenPlants[0].id;
    const sold = useGameStore.getState().sellGardenPlant(id);
    expect(sold.success).toBe(true);
    expect(useGameStore.getState().currency.gold).toBe(before + GARDEN_PLANT_PRICE_GOLD);
    expect(useGameStore.getState().gardenPlants).toHaveLength(0);
  });

  it('refuses purchase when both shelves are full', () => {
    for (let i = 0; i < GARDEN_SHELF_SLOTS; i++) {
      const r = useGameStore.getState().purchaseGardenPlant('sunny-daisy');
      expect(r.success).toBe(true);
    }
    const blocked = useGameStore.getState().purchaseGardenPlant('lavender-calm');
    expect(blocked.success).toBe(false);
    expect(blocked.message).toMatch(/full/i);
  });

  it('shows second shelf when the first row is full', () => {
    const slots = Array.from({ length: GARDEN_SHELF_SLOTS_PER_ROW }, (_, i) => i);
    expect(shouldShowSecondShelf(slots)).toBe(true);
    expect(shouldShowSecondShelf([0, 1, 2])).toBe(false);
  });

  it('waters and fertilizes based on plant need', () => {
    useGameStore.getState().purchaseGardenPlant('berry-bush');
    const plantId = useGameStore.getState().gardenPlants[0].id;
    const species = getPlantSpecies('berry-bush')!;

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
    expect(useGameStore.getState().fertilizerPacks).toBe(1);
  });

  it('keeps plants on the shelf until growth is ready for soil', () => {
    const mint = getPlantSpecies('mint-sprout')!;
    const plant = {
      id: 'p1',
      speciesId: 'mint-sprout' as const,
      purchasedAt: new Date().toISOString(),
      lastWateredAt: new Date(Date.now() - mint.waterIntervalMs - 1000).toISOString(),
      lastFertilizedAt: new Date().toISOString(),
      growthPoints: 0,
      shelfSlot: 0,
      health: 80,
      location: 'shelf' as const,
      soilPosition: null,
      watersGiven: 0,
      fertilizersGiven: 0,
    };
    const status = getPlantCareStatus(plant)!;
    expect(status.water.level).not.toBe('content');
    expect(status.soil.ready).toBe(false);
    expect(status.soil.message).toMatch(/more time on the shelf/i);

    const blocked = placePlantInSoil(plant.id, { x: 1, y: 1 }, [plant]);
    expect(blocked.success).toBe(false);

    const readyPlant = { ...plant, growthPoints: mint.shelfReadyGrowth };
    const moved = placePlantInSoil(readyPlant.id, { x: 2, y: 2 }, [readyPlant]);
    expect(moved.success).toBe(true);
    expect(moved.plants?.[0].location).toBe('soil');
    expect(moved.plants?.[0].shelfSlot).toBeNull();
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

  it('sellGardenPlant service refunds gold', () => {
    const bought = purchaseGardenPlant(
      'cactus-pip',
      [],
      { gardenCoins: 0, heartSeeds: 0, diamonds: 0, gold: 50 },
      [],
    );
    const sold = sellGardenPlant(
      bought.plant!.id,
      bought.plants!,
      bought.balance!,
      bought.transactions!,
    );
    expect(sold.success).toBe(true);
    expect(sold.balance?.gold).toBe(50);
  });
});
