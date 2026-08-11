import { useMemo, useState } from 'react';
import { Check, RotateCw, Trash2, X } from 'lucide-react';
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
  /** Current world pose of selected cottage prop (for rotate) */
  selectedPose?: { x: number; z: number; rotation?: number } | null;
  onClose: () => void;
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
  selectedPose,
  onClose,
}: DecorModePanelProps) {
  const [message, setMessage] = useState<string | null>(null);

  const placeableOwned = useMemo(() => {
    const seen = new Set<string>();
    const rows: { itemId: string; name: string; thumb: string; subType: string; placed: number }[] = [];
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

  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-white/95 p-4 shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-stone-800">Decorate</p>
          <p className="text-[11px] text-stone-500">Tap an object, then drag it on the floor</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring flex items-center gap-1 rounded-full bg-mint-500 px-3 py-2 text-xs font-bold text-white"
          >
            <Check size={14} /> Save
          </button>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600"
            aria-label="Close decorate"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {message && <p className="mb-2 text-center text-xs font-medium text-amber-700">{message}</p>}

      {selectedPropId && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-mint-50 px-3 py-2">
          <p className="truncate text-xs font-semibold capitalize text-mint-900">
            {selectedLabel} · drag to move
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              className="focus-ring rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 shadow-sm"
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
              <button
                type="button"
                className="focus-ring rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-rose-600 shadow-sm"
                onClick={() => {
                  const next = removeFurniturePlacement(placements, selectedShop.id);
                  onUpdatePlacements(next);
                  onSelectProp(next[0] ? `shop-${next[0].id}` : null);
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <Trash2 size={12} /> Remove
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {!selectedPropId && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-3 py-2 text-center text-[11px] font-medium text-amber-800">
          Tap the bed, sofa, table, plants… then drag across the floor to rearrange.
        </p>
      )}

      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
        Add from shop inventory
      </p>
      <div className="flex max-h-28 gap-2 overflow-x-auto pb-1">
        {placeableOwned.length === 0 ? (
          <p className="text-xs text-stone-500">Buy furniture at Sprout & Sparkle to add more.</p>
        ) : (
          placeableOwned.map((row) => (
            <button
              key={row.itemId}
              type="button"
              onClick={() => {
                const result = onPlace(row.itemId);
                setMessage(result.message ?? (result.success ? 'Placed! Drag it to move.' : 'Could not place.'));
                window.setTimeout(() => setMessage(null), 1800);
              }}
              className="focus-ring flex w-20 shrink-0 flex-col items-center rounded-2xl border border-stone-100 bg-stone-50 p-2"
            >
              <span className="text-2xl">{row.thumb}</span>
              <span className="mt-1 line-clamp-2 text-center text-[10px] font-semibold text-stone-700">
                {row.name}
              </span>
              <span className="mt-0.5 text-[9px] text-stone-400">
                {CATEGORY_LABELS[row.subType] ?? 'Furniture'} · {row.placed} in room
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
