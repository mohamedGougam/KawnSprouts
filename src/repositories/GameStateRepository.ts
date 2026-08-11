import type { PersistedGameState } from '../models';
import { STORAGE_KEY, STORAGE_VERSION, STARTING_GOLD } from '../config/gameConfig';
import { normalizeWorldPosition } from '../config/villageConfig';
import { migrateLegacyChats } from '../services/villageChatService';
import { ensureTreasureDay } from '../services/treasureService';
import { createDefaultState } from '../data/initialData';
import { normalizeGardenPlants } from '../services/plantCareService';

export interface GameStateRepository {
  /** May be async (API-backed) or sync-wrapped-in-Promise (localStorage) */
  load(): Promise<PersistedGameState | null> | PersistedGameState | null;
  save(state: PersistedGameState): void;
  clear(): void;
}

export class LocalStorageGameStateRepository implements GameStateRepository {
  private key: string;

  constructor(key = STORAGE_KEY) {
    this.key = key;
  }

  load(): PersistedGameState | null {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedGameState;
      return this.migrate(parsed);
    } catch {
      return null;
    }
  }

  save(state: PersistedGameState): void {
    try {
      localStorage.setItem(this.key, JSON.stringify({ ...state, version: STORAGE_VERSION }));
    } catch {
      // Storage full or unavailable — fail silently for prototype
    }
  }

  clear(): void {
    localStorage.removeItem(this.key);
  }

  private migrate(state: PersistedGameState): PersistedGameState {
    const defaults = createDefaultState();
    const previousVersion = typeof state.version === 'number' ? state.version : 0;
    const merged = { ...defaults, ...state, version: STORAGE_VERSION };
    if (!state.lastWateredAt) merged.lastWateredAt = defaults.lastWateredAt;
    if (!state.villagePosition) merged.villagePosition = defaults.villagePosition;
    if (!state.discoveredWorldObjects) merged.discoveredWorldObjects = [];
    if (!state.discoveredSecrets) merged.discoveredSecrets = [];
    if (!state.villageMessages?.length) {
      if (state.villageChats && Object.keys(state.villageChats).length > 0) {
        merged.villageMessages = migrateLegacyChats(state.villageChats);
      } else {
        merged.villageMessages = defaults.villageMessages;
      }
    }
    delete (merged as { villageChats?: unknown }).villageChats;
    merged.villagePosition = normalizeWorldPosition(merged.villagePosition);
    if (!merged.currency) merged.currency = { ...defaults.currency };
    if (merged.currency.diamonds === undefined) merged.currency.diamonds = 0;
    if (merged.currency.gold === undefined) merged.currency.gold = 0;
    // One-time top-up to the new starting wallet for older saves
    if (previousVersion < 10 && merged.currency.gold < STARTING_GOLD) {
      merged.currency.gold = STARTING_GOLD;
    }
    if (!merged.houseProgress) merged.houseProgress = defaults.houseProgress;
    if (!merged.houseProgress.furnitureLayout) merged.houseProgress.furnitureLayout = [];
    if (!merged.houseProgress.interiorState) {
      merged.houseProgress.interiorState = {
        curtainsOpen: true,
        windowOpen: false,
        lampOn: false,
        nightstandOpen: false,
        cabinetOpen: false,
      };
    }
    if (!merged.treasureCollection) merged.treasureCollection = defaults.treasureCollection;
    if (!merged.shopInventory) merged.shopInventory = defaults.shopInventory;
    if (!merged.equippedCosmetics) merged.equippedCosmetics = defaults.equippedCosmetics;
    if (!merged.equippedVehicle) merged.equippedVehicle = defaults.equippedVehicle;
    if (!merged.furniturePlacements) merged.furniturePlacements = defaults.furniturePlacements;
    if (!merged.shopPurchaseHistory) merged.shopPurchaseHistory = defaults.shopPurchaseHistory;
    if (!merged.shopState) merged.shopState = defaults.shopState;
    if (!merged.gardenPlants) merged.gardenPlants = defaults.gardenPlants;
    else merged.gardenPlants = normalizeGardenPlants(merged.gardenPlants);
    if (typeof merged.fertilizerPacks !== 'number') {
      merged.fertilizerPacks = defaults.fertilizerPacks;
    }
    if (!merged.lastCareReminders) merged.lastCareReminders = {};
    // Migrate legacy house shop items into unified inventory
    for (const legacyId of merged.houseProgress.ownedItemIds ?? []) {
      if (!merged.shopInventory.some((o) => o.itemId === legacyId)) {
        merged.shopInventory.push({
          itemId: legacyId,
          purchasedAt: new Date().toISOString(),
          source: 'legacy',
          quantity: 1,
        });
      }
    }
    merged.treasureCollection = ensureTreasureDay(merged.treasureCollection);
    return merged;
  }
}

export async function loadStateWithFallback(repo: GameStateRepository): Promise<PersistedGameState> {
  const loaded = await repo.load();
  if (loaded) return loaded;
  return createDefaultState();
}
