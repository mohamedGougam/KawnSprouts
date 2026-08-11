import { useMemo, useState } from 'react';
import { Droplets, Leaf, X, Coins } from 'lucide-react';
import { useGameStore } from '../../app/store/gameStore';
import { PLANT_SELL_REFUND_GOLD, getPlantSpecies } from '../../config/gardenCenterConfig';
import { getPlantCareStatus } from '../../services/plantCareService';
import type { OwnedGardenPlant } from '../../models';

interface PlantCareSheetProps {
  plant: OwnedGardenPlant;
  onClose: () => void;
}

export function PlantCareSheet({ plant, onClose }: PlantCareSheetProps) {
  const waterGardenPlant = useGameStore((s) => s.waterGardenPlant);
  const fertilizeGardenPlant = useGameStore((s) => s.fertilizeGardenPlant);
  const sellGardenPlant = useGameStore((s) => s.sellGardenPlant);
  const enterDecorationMode = useGameStore((s) => s.enterDecorationMode);
  const fertilizerPacks = useGameStore((s) => s.fertilizerPacks);
  const livePlant = useGameStore((s) => s.gardenPlants.find((p) => p.id === plant.id) ?? plant);
  const [message, setMessage] = useState('');

  const status = useMemo(() => getPlantCareStatus(livePlant), [livePlant]);
  const species = status?.species ?? getPlantSpecies(livePlant.speciesId);
  if (!species || !status) return null;

  const waterNeeds = status.water.level !== 'content';
  const fertNeeds = status.fertilizer.level !== 'content';
  const onShelf = (livePlant.location ?? 'shelf') === 'shelf';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-3 pb-24">
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl"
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
                Growth {livePlant.growthPoints} · Health {Math.round(livePlant.health)}% ·{' '}
                {onShelf ? 'On shelf' : 'In soil'}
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

        <p className="mb-2 text-sm text-stone-600">{species.description}</p>

        <div className="mb-3 rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-900 ring-1 ring-emerald-100">
          <p className="mb-1 font-semibold">How this plant likes to be cared for</p>
          <p className="mb-2">{status.lesson}</p>
          <ul className="space-y-1 text-emerald-800">
            <li>💧 Water {status.waterCadence} (~{species.waterTimesPerDay}/day)</li>
            <li>🌿 Fertilize {status.fertilizerCadence}</li>
            <li>
              🪴 Shelf growth needed before soil: {status.soil.growthPoints}/{status.soil.required}
            </li>
            <li>
              ✅ Watered {livePlant.watersGiven}× · Fertilized {livePlant.fertilizersGiven}×
            </li>
          </ul>
        </div>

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
          <p
            className={`rounded-xl px-3 py-2 ${
              status.soil.ready ? 'bg-amber-50 text-amber-900' : 'bg-orange-50 text-orange-900'
            }`}
          >
            🌱 {status.soil.message}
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

        {onShelf && status.soil.ready && (
          <button
            type="button"
            onClick={() => {
              onClose();
              enterDecorationMode();
            }}
            className="focus-ring mt-2 w-full rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white"
          >
            Plant in soil (Decorate)
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const r = sellGardenPlant(livePlant.id);
            setMessage(r.message);
            if (r.success) window.setTimeout(onClose, 700);
          }}
          className="focus-ring mt-2 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-stone-100 py-2 text-sm font-semibold text-stone-700"
        >
          <Coins size={16} />
          Remove & refund {PLANT_SELL_REFUND_GOLD} gold
        </button>

        {message && (
          <p className="mt-3 text-center text-sm text-stone-700" role="status">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
