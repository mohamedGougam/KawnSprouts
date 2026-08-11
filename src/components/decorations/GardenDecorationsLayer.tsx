import { useGameStore } from '../../app/store/gameStore';
import { getPlantSpecies, getSoilPlants } from '../../config/gardenCenterConfig';
import { normalizeGardenPlants } from '../../services/plantCareService';

const DECORATION_EMOJI: Record<string, string> = {
  bench: '🪑',
  'flower-pot': '🪴',
  'mushroom-lamp': '🍄',
  'tiny-pond': '💧',
  'wooden-sign': '🪧',
  'heart-stone': '💗',
  lantern: '🏮',
  'picnic-blanket': '🧺',
  'mini-windmill': '🌀',
  birdhouse: '🏠',
  'cloud-cushion': '☁️',
  'tiny-mailbox': '📬',
};

export function GardenDecorationsLayer() {
  const garden = useGameStore((s) => s.garden);
  const decorations = useGameStore((s) => s.decorations);
  const pendingLayout = useGameStore((s) => s.pendingGardenLayout);
  const gardenPlants = useGameStore((s) => s.gardenPlants);
  const pendingPlants = useGameStore((s) => s.pendingGardenPlants);
  const layout = pendingLayout ?? garden.placements;
  const plants = getSoilPlants(normalizeGardenPlants(pendingPlants ?? gardenPlants ?? []));

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-36 z-10 h-28" aria-hidden="true">
      {layout.map((p) => {
        const dec = decorations.find((d) => d.id === p.decorationId);
        if (!dec) return null;
        return (
          <span
            key={p.id}
            className="absolute text-2xl"
            style={{
              left: `${(p.position.x / garden.gridWidth) * 100}%`,
              bottom: `${(p.position.y / garden.gridHeight) * 60}%`,
            }}
          >
            {DECORATION_EMOJI[dec.id] ?? '✨'}
          </span>
        );
      })}
      {plants.map((plant) => {
        if (!plant.soilPosition) return null;
        const species = getPlantSpecies(plant.speciesId);
        return (
          <span
            key={plant.id}
            className="absolute text-2xl"
            style={{
              left: `${(plant.soilPosition.x / garden.gridWidth) * 100}%`,
              bottom: `${(plant.soilPosition.y / garden.gridHeight) * 60}%`,
            }}
            title={species?.name}
          >
            🪴{species?.emoji ?? '🌱'}
          </span>
        );
      })}
    </div>
  );
}
