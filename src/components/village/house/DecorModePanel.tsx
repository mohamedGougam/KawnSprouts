import { useMemo, useState } from 'react';
import { Check, ChevronUp, RotateCw, Trash2, X, Coins } from 'lucide-react';
import { getShopItem } from '../../../features/shop/data/shopCatalog';
import {
  rotateFurniturePlacement,
  removeFurniturePlacement,
} from '../../../features/shop/services/furnitureService';
import type { FurniturePlacement, OwnedShopItem } from '../../../features/shop/models/shopTypes';
import type { HouseFurniturePose } from '../../../models';
import { rotateFurniturePoseAt } from '../../../services/houseLayoutService';

interface DecorModePanelProps {
  inventory: OwnedShopItem[];
  placements: FurniturePlacement[];
  furnitureLayout: HouseFurniturePose[];
  selectedPropId: string | null;
  onSelectProp: (id: string | null) => void;
  onPlace: (itemId: string, slotIndex?: number) => { success: boolean; message?: string };
  onUpdatePlacements: (next: FurniturePlacement[]) => void;
  onUpdateLayout: (next: HouseFurniturePose[]) => void;
  onSellItem?: (itemId: string) => { success: boolean; message?: string };
  selectedPose?: { x: number; z: number; rotation?: number } | null;
  onClose: () => void;
  onCancel?: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  bed: 'Beds',
  lamp: 'Lighting',
  lighting: 'Lighting',
  rug: 'Rugs',
  table: 'Tables',
  chair: 'Chairs',
  shelf: 'Storage',
  plant: 'Plants',
  clock: 'Wall Decor',
  cushion: 'Special',
  window: 'Wall Decor',
};

export function DecorModePanel({
  inventory,
  placements,
  furnitureLayout,
  selectedPropId,
  onSelectProp,
  onPlace,
  onUpdatePlacements,
  onUpdateLayout,
  onSellItem,
  selectedPose,
  onClose,
  onCancel,
}: DecorModePanelProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);

  const placeableOwned = useMemo(() => {
    const seen = new Set<string>();
    const rows: {
      itemId: string;
      name: string;
      thumb: string;
      subType: string;
      placed: number;
      price: number;
      currency: string;
    }[] = [];
    for (const owned of inventory) {
      if (seen.has(owned.itemId)) continue;
      const item = getShopItem(owned.itemId);
      if (!item?.placeable) continue;
      seen.add(owned.itemId);
      const placed = placements.filter((p) => p.itemId === owned.itemId).length;
      rows.push({
        itemId: item.id,
        name: item.name,
        thumb: item.thumbnail,
        subType: item.subType ?? item.itemType,
        placed,
        price: item.price,
        currency: item.currencyType,
      });
    }
    return rows;
  }, [inventory, placements]);

  const selectedShop = selectedPropId?.startsWith('shop-')
    ? placements.find((p) => `shop-${p.id}` === selectedPropId) ?? null
    : null;

  const selectedLabel = selectedShop
    ? getShopItem(selectedShop.itemId)?.name ?? 'Shop item'
    : selectedPropId
      ? selectedPropId.replace(/^owned-/, '').replace(/-/g, ' ')
      : null;

  const refundHint = selectedShop
    ? Math.max(1, Math.round((getShopItem(selectedShop.itemId)?.price ?? 0) * 0.8))
    : 0;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-stretch">
      {/* Keep most of the room free for finger-dragging on mobile */}
      <div className="pointer-events-auto mx-auto mb-2 w-[min(100%-1rem,420px)] rounded-3xl bg-white/95 p-3 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-stone-800">Decorate</p>
            <p className="text-[11px] text-stone-500">
              {selectedPropId
                ? 'Drag with your finger to move'
                : 'Tap furniture, then drag on the floor'}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="focus-ring flex min-h-[44px] items-center gap-1 rounded-full bg-mint-500 px-3 py-2 text-xs font-bold text-white"
            >
              <Check size={14} /> Save
            </button>
            <button
              type="button"
              onClick={() => (onCancel ?? onClose)()}
              className="focus-ring flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-600"
              aria-label="Cancel decorate"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {message && <p className="mt-2 text-center text-xs font-medium text-amber-700">{message}</p>}

        {selectedPropId && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mint-50 px-3 py-2">
            <p className="truncate text-xs font-semibold capitalize text-mint-900">{selectedLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                className="focus-ring min-h-[40px] rounded-full bg-white px-3 py-2 text-[11px] font-bold text-stone-700 shadow-sm"
                onClick={() => {
                  if (selectedShop) {
                    onUpdatePlacements(rotateFurniturePlacement(placements, selectedShop.id));
                    return;
                  }
                  if (!selectedPose) return;
                  onUpdateLayout(
                    rotateFurniturePoseAt(
                      furnitureLayout,
                      selectedPropId,
                      selectedPose.x,
                      selectedPose.z,
                      selectedPose.rotation ?? 0,
                    ),
                  );
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <RotateCw size={12} /> Rotate
                </span>
              </button>
              {selectedShop && (
                <>
                  <button
                    type="button"
                    className="focus-ring min-h-[40px] rounded-full bg-white px-3 py-2 text-[11px] font-bold text-stone-600 shadow-sm"
                    onClick={() => {
                      const next = removeFurniturePlacement(placements, selectedShop.id);
                      onUpdatePlacements(next);
                      onSelectProp(next[0] ? `shop-${next[0].id}` : null);
                    }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Trash2 size={12} /> Put away
                    </span>
                  </button>
                  {onSellItem && (
                    <button
                      type="button"
                      className="focus-ring min-h-[40px] rounded-full bg-amber-400 px-3 py-2 text-[11px] font-bold text-amber-950 shadow-sm"
                      onClick={() => {
                        const result = onSellItem(selectedShop.itemId);
                        setMessage(result.message ?? (result.success ? 'Sold!' : 'Could not sell.'));
                        window.setTimeout(() => setMessage(null), 2000);
                        if (result.success) onSelectProp(null);
                      }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Coins size={12} /> Sell (+{refundHint})
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setInventoryOpen((v) => !v)}
          className="focus-ring mt-2 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-2xl bg-stone-100 text-xs font-semibold text-stone-700"
        >
          <ChevronUp
            size={14}
            className={`transition ${inventoryOpen ? 'rotate-180' : ''}`}
          />
          {inventoryOpen ? 'Hide inventory' : 'Inventory · place or sell'}
        </button>

        {inventoryOpen && (
          <div className="mt-2 max-h-[28vh] overflow-y-auto">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {placeableOwned.length === 0 ? (
                <p className="text-xs text-stone-500">Buy furniture at Sprout & Sparkle to add more.</p>
              ) : (
                placeableOwned.map((row) => (
                  <div
                    key={row.itemId}
                    className="flex w-[88px] shrink-0 flex-col items-center rounded-2xl border border-stone-100 bg-stone-50 p-2"
                  >
                    <span className="text-2xl">{row.thumb}</span>
                    <span className="mt-1 line-clamp-2 text-center text-[10px] font-semibold text-stone-700">
                      {row.name}
                    </span>
                    <span className="text-[9px] text-stone-400">
                      {CATEGORY_LABELS[row.subType] ?? 'Furniture'} · {row.placed}
                    </span>
                    <div className="mt-1.5 flex w-full flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const result = onPlace(row.itemId);
                          setMessage(result.message ?? (result.success ? 'Placed!' : 'Could not place.'));
                          window.setTimeout(() => setMessage(null), 1800);
                        }}
                        className="focus-ring min-h-[36px] rounded-full bg-mint-400 px-2 py-1 text-[10px] font-bold text-white"
                      >
                        Place
                      </button>
                      {onSellItem && (
                        <button
                          type="button"
                          onClick={() => {
                            const result = onSellItem(row.itemId);
                            setMessage(result.message ?? (result.success ? 'Sold!' : 'Could not sell.'));
                            window.setTimeout(() => setMessage(null), 2000);
                          }}
                          className="focus-ring min-h-[36px] rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900"
                        >
                          Sell
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
