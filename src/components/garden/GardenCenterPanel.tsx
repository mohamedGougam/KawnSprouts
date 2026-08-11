import { useMemo, useState } from 'react';
import { Droplets, Leaf, X } from 'lucide-react';
import { useGameStore } from '../../app/store/gameStore';
import {
  FERTILIZER_PACK_PRICE_GOLD,
  GARDEN_PLANT_PRICE_GOLD,
  GARDEN_PLANT_SPECIES,
  GARDEN_SHELF_SLOTS,
  formatFertilizerCadence,
  formatWaterCadence,
  getShelfPlants,
} from '../../config/gardenCenterConfig';
import { normalizeGardenPlants } from '../../services/plantCareService';

interface GardenCenterPanelProps {
  onClose: () => void;
}

export function GardenCenterPanel({ onClose }: GardenCenterPanelProps) {
  const gold = useGameStore((s) => s.currency.gold);
  const plants = useGameStore((s) => s.gardenPlants);
  const fertilizerPacks = useGameStore((s) => s.fertilizerPacks);
  const purchaseGardenPlant = useGameStore((s) => s.purchaseGardenPlant);
  const purchaseFertilizerPack = useGameStore((s) => s.purchaseFertilizerPack);
  const [message, setMessage] = useState('');

  const shelfCount = getShelfPlants(normalizeGardenPlants(plants ?? [])).length;
  const slotsLeft = GARDEN_SHELF_SLOTS - shelfCount;

  const careHints = useMemo(
    () =>
      GARDEN_PLANT_SPECIES.map((sp) => ({
        id: sp.id,
        tip: `Water ${formatWaterCadence(sp)} · Fertilizer ${formatFertilizerCadence(sp)} · Soil at ${sp.shelfReadyGrowth} growth`,
      })),
    [],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 pb-24 sm:items-center">
      <div
        className="max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl"
        role="dialog"
        aria-label="Garden Center"
      >
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Garden Center</h2>
            <p className="text-xs text-stone-500">
              Living plants · {GARDEN_PLANT_PRICE_GOLD} gold each · shelf {slotsLeft} free
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-full bg-stone-100 p-2 text-stone-600"
            aria-label="Close Garden Center"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-3 flex gap-2 text-xs font-semibold">
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800">🪙 {gold} gold</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-800">
            <Leaf size={12} className="mr-1 inline" />
            {fertilizerPacks} fertilizer
          </span>
        </div>

        <p className="mb-2 text-[11px] text-stone-500">
          Each plant has its own watering and fertilizer rhythm. Nurture pots on the shelf until they
          are ready for soil.
        </p>

        <ul className="space-y-2">
          {GARDEN_PLANT_SPECIES.map((sp) => {
            const tip = careHints.find((h) => h.id === sp.id)?.tip;
            return (
              <li
                key={sp.id}
                className="flex items-center gap-3 rounded-2xl bg-emerald-50/80 p-3 ring-1 ring-emerald-100"
              >
                <span className="text-3xl" aria-hidden="true">
                  {sp.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-stone-900">{sp.name}</p>
                  <p className="text-xs text-stone-600">{sp.description}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-emerald-700">{tip}</p>
                  <p className="mt-0.5 text-[10px] italic text-stone-500">{sp.careLesson}</p>
                </div>
                <button
                  type="button"
                  disabled={slotsLeft <= 0 || gold < GARDEN_PLANT_PRICE_GOLD}
                  onClick={() => {
                    const r = purchaseGardenPlant(sp.id);
                    setMessage(r.message);
                  }}
                  className="focus-ring shrink-0 rounded-full bg-amber-400 px-3 py-2 text-xs font-bold text-amber-950 disabled:opacity-40"
                >
                  Buy · {GARDEN_PLANT_PRICE_GOLD}🪙
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 rounded-2xl bg-lime-50 p-3 ring-1 ring-lime-100">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-stone-900">Soft fertilizer pack</p>
              <p className="text-xs text-stone-600">
                Use on plants that need nutrients — Berry, Basil, Rose & Moon Fern love these.
              </p>
            </div>
            <button
              type="button"
              disabled={gold < FERTILIZER_PACK_PRICE_GOLD}
              onClick={() => {
                const r = purchaseFertilizerPack(1);
                setMessage(r.message);
              }}
              className="focus-ring shrink-0 rounded-full bg-lime-500 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              Buy · {FERTILIZER_PACK_PRICE_GOLD}🪙
            </button>
          </div>
        </div>

        {message && (
          <p className="mt-3 text-center text-sm text-stone-700" role="status">
            {message}
          </p>
        )}

        <p className="mt-3 flex items-center justify-center gap-1 text-[10px] text-stone-400">
          <Droplets size={12} /> Purchased plants appear on your garden pot shelves
        </p>
      </div>
    </div>
  );
}
