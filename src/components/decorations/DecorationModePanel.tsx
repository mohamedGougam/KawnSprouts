import { useState } from 'react';
import { useGameStore } from '../../app/store/gameStore';
import { GARDEN_GRID } from '../../config/gameConfig';
import { getPlantSpecies, getShelfPlants, getSoilPlants } from '../../config/gardenCenterConfig';
import { canPlaceDecoration, getDecorationById } from '../../services/gardenService';
import { getPlantCareStatus, normalizeGardenPlants } from '../../services/plantCareService';

type DecorTab = 'plants' | 'decor';

export function DecorationModePanel() {
  const decorations = useGameStore((s) => s.decorations);
  const pendingLayout = useGameStore((s) => s.pendingGardenLayout);
  const pendingPlants = useGameStore((s) => s.pendingGardenPlants);
  const garden = useGameStore((s) => s.garden);
  const gardenPlants = useGameStore((s) => s.gardenPlants);
  const selectedDecorationId = useGameStore((s) => s.selectedDecorationId);
  const selectedPlantId = useGameStore((s) => s.selectedPlantId);
  const selectDecoration = useGameStore((s) => s.selectDecoration);
  const selectPlantForDecor = useGameStore((s) => s.selectPlantForDecor);
  const placeDecoration = useGameStore((s) => s.placeDecoration);
  const placePlantInSoil = useGameStore((s) => s.placePlantInSoil);
  const returnPlantToShelfFromDecor = useGameStore((s) => s.returnPlantToShelfFromDecor);
  const removePlacement = useGameStore((s) => s.removePlacement);
  const exitDecorationMode = useGameStore((s) => s.exitDecorationMode);
  const player = useGameStore((s) => s.player);
  const [tab, setTab] = useState<DecorTab>('plants');
  const [message, setMessage] = useState('');

  const layout = pendingLayout ?? garden.placements;
  const plants = normalizeGardenPlants(pendingPlants ?? gardenPlants ?? []);
  const available = decorations.filter((d) => d.inventoryCount > 0 && d.unlockLevel <= player.level);
  const shelfReady = getShelfPlants(plants).filter((p) => {
    const st = getPlantCareStatus(p);
    return st?.soil.ready;
  });
  const shelfNotReady = getShelfPlants(plants).filter((p) => {
    const st = getPlantCareStatus(p);
    return !st?.soil.ready;
  });
  const soilPlants = getSoilPlants(plants);

  const handleCellClick = (x: number, y: number) => {
    const soilHere = soilPlants.find((p) => p.soilPosition?.x === x && p.soilPosition?.y === y);
    if (soilHere) {
      if (selectedPlantId === soilHere.id) {
        const r = returnPlantToShelfFromDecor(soilHere.id);
        setMessage(r.message);
        return;
      }
      if (selectedPlantId) {
        const r = placePlantInSoil({ x, y });
        setMessage(r.message);
        return;
      }
      selectPlantForDecor(soilHere.id);
      setMessage(`Selected ${getPlantSpecies(soilHere.speciesId)?.name ?? 'plant'} — tap empty soil to move, or tap again to return to shelf.`);
      return;
    }

    const existing = layout.find((p) => p.position.x === x && p.position.y === y);
    if (existing && tab === 'decor') {
      removePlacement(existing.id);
      return;
    }

    if (tab === 'plants' && selectedPlantId) {
      const r = placePlantInSoil({ x, y });
      setMessage(r.message);
      return;
    }

    if (tab === 'decor' && selectedDecorationId) {
      const r = placeDecoration({ x, y });
      if (!r.success && r.message) setMessage(r.message);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] rounded-t-3xl bg-white p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold">Decorate garden</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exitDecorationMode(false)}
            className="focus-ring rounded-full px-4 py-2 text-sm text-gray-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => exitDecorationMode(true)}
            className="focus-ring rounded-full bg-mint-400 px-4 py-2 text-sm font-semibold text-white"
          >
            Save
          </button>
        </div>
      </div>

      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('plants');
            selectDecoration(null);
          }}
          className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
            tab === 'plants' ? 'bg-emerald-500 text-white' : 'bg-stone-100 text-stone-600'
          }`}
        >
          Living pots
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('decor');
            selectPlantForDecor(null);
          }}
          className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
            tab === 'decor' ? 'bg-mint-400 text-white' : 'bg-stone-100 text-stone-600'
          }`}
        >
          Decorations
        </button>
      </div>

      <div
        className="mb-4 grid gap-1 rounded-xl bg-green-100 p-2"
        style={{
          gridTemplateColumns: `repeat(${GARDEN_GRID.width}, 1fr)`,
        }}
        role="grid"
        aria-label="Garden placement grid"
      >
        {Array.from({ length: GARDEN_GRID.height * GARDEN_GRID.width }).map((_, i) => {
          const x = i % GARDEN_GRID.width;
          const y = Math.floor(i / GARDEN_GRID.width);
          const soilPlant = soilPlants.find(
            (p) => p.soilPosition?.x === x && p.soilPosition?.y === y,
          );
          const placement = layout.find((p) => {
            const dec = getDecorationById(decorations, p.decorationId);
            if (!dec) return false;
            return (
              x >= p.position.x &&
              x < p.position.x + dec.width &&
              y >= p.position.y &&
              y < p.position.y + dec.height
            );
          });
          const canPlaceDecor =
            tab === 'decor' &&
            selectedDecorationId &&
            canPlaceDecoration(
              { x, y },
              getDecorationById(decorations, selectedDecorationId)!,
              layout,
              decorations,
            );
          const canPlacePlant = tab === 'plants' && selectedPlantId && !soilPlant;

          return (
            <button
              key={i}
              type="button"
              onClick={() => handleCellClick(x, y)}
              className={`aspect-square rounded text-sm ${
                soilPlant
                  ? selectedPlantId === soilPlant.id
                    ? 'bg-emerald-400 ring-2 ring-emerald-700'
                    : 'bg-emerald-300'
                  : placement
                    ? 'bg-green-300'
                    : canPlaceDecor || canPlacePlant
                      ? 'bg-green-200'
                      : 'bg-green-50'
              }`}
              aria-label={`Grid cell ${x}, ${y}`}
            >
              {soilPlant
                ? getPlantSpecies(soilPlant.speciesId)?.emoji ?? '🪴'
                : placement
                  ? '✓'
                  : ''}
            </button>
          );
        })}
      </div>

      {tab === 'plants' ? (
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
            Ready for soil
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {shelfReady.length === 0 && (
              <p className="text-xs text-stone-500">No plants ready yet — nurture them on the shelf.</p>
            )}
            {shelfReady.map((p) => {
              const sp = getPlantSpecies(p.speciesId);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    selectPlantForDecor(selectedPlantId === p.id ? null : p.id)
                  }
                  className={`focus-ring shrink-0 rounded-xl px-3 py-2 text-xs ${
                    selectedPlantId === p.id ? 'bg-emerald-500 text-white' : 'bg-emerald-50'
                  }`}
                >
                  {sp?.emoji} {sp?.name}
                </button>
              );
            })}
          </div>
          {shelfNotReady.length > 0 && (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Still need shelf time
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {shelfNotReady.map((p) => {
                  const st = getPlantCareStatus(p);
                  const sp = getPlantSpecies(p.speciesId);
                  return (
                    <div
                      key={p.id}
                      className="shrink-0 rounded-xl bg-orange-50 px-3 py-2 text-[10px] text-orange-900"
                      title={st?.soil.message}
                    >
                      {sp?.emoji} {sp?.name} · {st?.soil.growthPoints}/{st?.soil.required}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {available.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => selectDecoration(selectedDecorationId === d.id ? null : d.id)}
              className={`focus-ring shrink-0 rounded-xl px-3 py-2 text-xs ${
                selectedDecorationId === d.id ? 'bg-mint-400 text-white' : 'bg-gray-100'
              }`}
            >
              {d.name} (×{d.inventoryCount})
            </button>
          ))}
        </div>
      )}

      {message && (
        <p className="mt-2 text-center text-xs text-stone-600" role="status">
          {message}
        </p>
      )}
      <p className="mt-1 text-center text-[10px] text-gray-400">
        {tab === 'plants'
          ? 'Select a ready pot · Tap soil to plant/move · Tap selected pot again to return to shelf'
          : 'Tap grid to place · Tap placed item to remove'}
      </p>
    </div>
  );
}
