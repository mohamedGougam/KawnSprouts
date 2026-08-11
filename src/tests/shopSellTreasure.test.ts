import { describe, expect, it } from 'vitest';
import { sellShopItem } from '../features/shop/services/shopService';
import { STARTING_GOLD } from '../config/gameConfig';
import { treasureCurrency, WORLD_TREASURES } from '../config/treasureConfig';

describe('shop sell refund', () => {
  it('refunds 80% and removes inventory + placement', () => {
    const result = sellShopItem('cozy-leaf-bed', {
      balance: { gardenCoins: 0, heartSeeds: 0, diamonds: 10, gold: 1000 },
      transactions: [],
      inventory: [{ itemId: 'cozy-leaf-bed', purchasedAt: new Date().toISOString(), source: 'shop', quantity: 1 }],
      playerLevel: 1,
      butterfliesDiscovered: 0,
      furniturePlacements: [{ id: 'furn-1', itemId: 'cozy-leaf-bed', x: 0, z: 0 }],
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.refund).toBe(Math.max(1, Math.round(220 * 0.8)));
    expect(result.inventory.some((o) => o.itemId === 'cozy-leaf-bed')).toBe(false);
    expect(result.furniturePlacements).toHaveLength(0);
    expect(result.balance.gold).toBe(1000 + result.refund);
  });
});

describe('starting gold and treasures', () => {
  it('starts new players with 3000 gold', () => {
    expect(STARTING_GOLD).toBe(3000);
  });

  it('includes coin jars and blue gem rocks', () => {
    expect(WORLD_TREASURES.some((t) => t.type === 'jar' && t.amount === 50)).toBe(true);
    expect(WORLD_TREASURES.some((t) => t.type === 'gem-rock')).toBe(true);
    expect(treasureCurrency('jar')).toBe('gold');
    expect(treasureCurrency('gem-rock')).toBe('diamonds');
  });
});
