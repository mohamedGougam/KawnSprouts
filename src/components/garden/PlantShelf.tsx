import { useMemo } from 'react';
import { useGameStore } from '../../app/store/gameStore';
import { GARDEN_SHELF_SLOTS, getPlantSpecies } from '../../config/gardenCenterConfig';
import { getPlantCareStatus } from '../../services/plantCareService';
import type { OwnedGardenPlant } from '../../models';

interface PlantShelfProps {
  onSelectPlant: (plant: OwnedGardenPlant) => void;
}

export function PlantShelf({ onSelectPlant }: PlantShelfProps) {
  const plants = useGameStore((s) => s.gardenPlants);

  const sorted = useMemo(
    () => [...(plants ?? [])].sort((a, b) => a.shelfSlot - b.shelfSlot),
    [plants],
  );

  if (sorted.length === 0) {
    return (
      <div className="mx-auto mt-3 w-full max-w-sm rounded-2xl bg-white/70 px-3 py-2 text-center shadow-sm backdrop-blur-sm">
        <p className="text-xs text-stone-600">
          Your pot shelf is empty. Visit the <strong>Garden Center</strong> to buy a plant for 5
          gold.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-3 w-full max-w-sm">
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-stone-500">
        Pot shelf · tap a plant to care
      </p>
      <div
        className="relative rounded-2xl bg-amber-800/90 px-2 pb-2 pt-3 shadow-md"
        style={{
          backgroundImage: 'linear-gradient(180deg, #a16207 0%, #78350f 55%, #451a03 100%)',
        }}
      >
        <div className="absolute inset-x-3 top-1 h-1.5 rounded-full bg-amber-950/40" aria-hidden="true" />
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: GARDEN_SHELF_SLOTS }).map((_, slot) => {
            const plant = sorted.find((p) => p.shelfSlot === slot);
            if (!plant) {
              return (
                <div
                  key={`empty-${slot}`}
                  className="flex h-14 items-end justify-center rounded-lg bg-amber-950/25"
                  aria-hidden="true"
                >
                  <span className="mb-1 text-lg opacity-30">🪴</span>
                </div>
              );
            }
            const species = getPlantSpecies(plant.speciesId);
            const status = getPlantCareStatus(plant);
            const needsCare = status && status.overall !== 'content';
            return (
              <button
                key={plant.id}
                type="button"
                onClick={() => onSelectPlant(plant)}
                className={`focus-ring relative flex h-14 flex-col items-center justify-end rounded-lg bg-amber-950/35 pb-0.5 transition hover:bg-amber-950/50 ${
                  needsCare ? 'ring-2 ring-sky-300' : ''
                }`}
                aria-label={`Care for ${species?.name ?? 'plant'}`}
              >
                <span className="text-lg leading-none" aria-hidden="true">
                  {species?.emoji ?? '🌱'}
                </span>
                <span className="text-[10px] leading-none" aria-hidden="true">
                  🪴
                </span>
                {needsCare && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-sky-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
