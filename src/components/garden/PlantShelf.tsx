import { useMemo } from 'react';
import { useGameStore } from '../../app/store/gameStore';
import {
  GARDEN_SHELF_SLOTS_PER_ROW,
  getPlantSpecies,
  getShelfPlants,
  shouldShowSecondShelf,
} from '../../config/gardenCenterConfig';
import { getPlantCareStatus, normalizeGardenPlants } from '../../services/plantCareService';
import type { OwnedGardenPlant } from '../../models';

interface PlantShelfProps {
  onSelectPlant: (plant: OwnedGardenPlant) => void;
}

function ShelfRow({
  rowIndex,
  plants,
  onSelectPlant,
}: {
  rowIndex: number;
  plants: OwnedGardenPlant[];
  onSelectPlant: (plant: OwnedGardenPlant) => void;
}) {
  const start = rowIndex * GARDEN_SHELF_SLOTS_PER_ROW;
  return (
    <div className="grid grid-cols-6 gap-1">
      {Array.from({ length: GARDEN_SHELF_SLOTS_PER_ROW }).map((_, i) => {
        const slot = start + i;
        const plant = plants.find((p) => p.shelfSlot === slot);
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
        const ready = status?.soil.ready;
        return (
          <button
            key={plant.id}
            type="button"
            onClick={() => onSelectPlant(plant)}
            className={`focus-ring relative flex h-14 flex-col items-center justify-end rounded-lg bg-amber-950/35 pb-0.5 transition hover:bg-amber-950/50 ${
              needsCare ? 'ring-2 ring-sky-300' : ready ? 'ring-2 ring-emerald-300' : ''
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
            {ready && !needsCare && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function PlantShelf({ onSelectPlant }: PlantShelfProps) {
  const plants = useGameStore((s) => s.gardenPlants);

  const shelfPlants = useMemo(
    () => getShelfPlants(normalizeGardenPlants(plants ?? [])),
    [plants],
  );

  const slotsInUse = shelfPlants.map((p) => p.shelfSlot as number);
  const showSecond = shouldShowSecondShelf(slotsInUse);

  if (shelfPlants.length === 0) {
    return (
      <div className="relative z-20 mx-auto mt-3 w-full max-w-sm rounded-2xl bg-white/80 px-3 py-2 text-center shadow-sm backdrop-blur-sm">
        <p className="text-xs text-stone-600">
          Your pot shelf is empty. Visit the <strong>Garden Center</strong> to buy a plant for 5
          gold.
        </p>
      </div>
    );
  }

  return (
    <div className="relative z-20 mx-auto mt-3 w-full max-w-sm">
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-stone-500">
        Pot shelf · tap a plant to care
      </p>
      <div
        className="relative space-y-2 rounded-2xl px-2 pb-2 pt-3 shadow-md"
        style={{
          backgroundImage: 'linear-gradient(180deg, #a16207 0%, #78350f 55%, #451a03 100%)',
        }}
      >
        <div className="absolute inset-x-3 top-1 h-1.5 rounded-full bg-amber-950/40" aria-hidden="true" />
        <ShelfRow rowIndex={0} plants={shelfPlants} onSelectPlant={onSelectPlant} />
        {showSecond && (
          <>
            <p className="text-center text-[9px] font-medium text-amber-100/80">Second shelf</p>
            <ShelfRow rowIndex={1} plants={shelfPlants} onSelectPlant={onSelectPlant} />
          </>
        )}
      </div>
    </div>
  );
}
