import { useMemo, useState } from 'react';
import { Droplets, Leaf, X } from 'lucide-react';
import { useGameStore } from '../../app/store/gameStore';
import { getPlantSpecies } from '../../config/gardenCenterConfig';
import { getPlantCareStatus } from '../../services/plantCareService';
import type { OwnedGardenPlant } from '../../models';

interface PlantCareSheetProps {
  plant: OwnedGardenPlant;
  onClose: () => void;
}

export function PlantCareSheet({ plant, onClose }: PlantCareSheetProps) {
  const waterGardenPlant = useGameStore((s) => s.waterGardenPlant);
  const fertilizeGardenPlant = useGameStore((s) => s.fertilizeGardenPlant);
  const fertilizerPacks = useGameStore((s) => s.fertilizerPacks);
  const livePlant = useGameStore((s) => s.gardenPlants.find((p) => p.id === plant.id) ?? plant);
  const [message, setMessage] = useState('');

  const status = useMemo(() => getPlantCareStatus(livePlant), [livePlant]);
  const species = status?.species ?? getPlantSpecies(livePlant.speciesId);
  if (!species || !status) return null;

  const waterNeeds = status.water.level !== 'content';
  const fertNeeds = status.fertilizer.level !== 'content';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-3 pb-24">
      <div
        className="w-full max-w-md rounded-3xl bg-white p-4 shadow-2xl"
        role="dialog"
        aria-label={`Care for ${species.name}`}
      >
        <div className="mb-3 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="text-4xl" aria-hidden="true">
              🪴{species.emoji}
            </span>
            <div>
              <h3 className="font-bold text-stone-900">{species.name}</h3>
              <p className="text-xs text-stone-500">
                Growth {livePlant.growthPoints} · Health {Math.round(livePlant.health)}%
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-full bg-stone-100 p-2"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mb-3 text-sm text-stone-600">{species.description}</p>

        <div className="mb-3 space-y-2 text-xs">
          <p
            className={`rounded-xl px-3 py-2 ${
              waterNeeds ? 'bg-sky-50 text-sky-800' : 'bg-stone-50 text-stone-600'
            }`}
          >
            💧 {status.water.message}
          </p>
          <p
            className={`rounded-xl px-3 py-2 ${
              fertNeeds ? 'bg-lime-50 text-lime-800' : 'bg-stone-50 text-stone-600'
            }`}
          >
            🌿 {status.fertilizer.message}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!waterNeeds}
            onClick={() => {
              const r = waterGardenPlant(livePlant.id);
              setMessage(r.message);
            }}
            className="focus-ring flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-400 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Droplets size={16} />
            Water
          </button>
          <button
            type="button"
            disabled={!fertNeeds || fertilizerPacks < 1}
            onClick={() => {
              const r = fertilizeGardenPlant(livePlant.id);
              setMessage(r.message);
            }}
            className="focus-ring flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-lime-500 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Leaf size={16} />
            Fertilize ({fertilizerPacks})
          </button>
        </div>

        {message && (
          <p className="mt-3 text-center text-sm text-stone-700" role="status">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
