import { Link } from 'react-router-dom';
import { Droplets, Leaf } from 'lucide-react';
import { useGameStore } from '../../app/store/gameStore';
import { getCareNeed } from '../../services/careNeedsService';
import { listPlantCareStatuses } from '../../services/plantCareService';

export function CareNeedsBanner() {
  const sprout = useGameStore((s) => s.sprout);
  const lastWateredAt = useGameStore((s) => s.lastWateredAt);
  const gardenPlants = useGameStore((s) => s.gardenPlants);
  const waterSprout = useGameStore((s) => s.waterSprout);
  const syncCareNotifications = useGameStore((s) => s.syncCareNotifications);

  const care = getCareNeed(lastWateredAt, sprout.name);
  const plantNeeds = listPlantCareStatuses(gardenPlants ?? []).filter((p) => p.overall !== 'content');

  if (care.level === 'content' && plantNeeds.length === 0) return null;

  const urgent = care.level === 'urgent' || plantNeeds.some((p) => p.overall === 'urgent');
  const topPlant = plantNeeds[0];

  return (
    <div
      className={`mx-3 mt-2 rounded-2xl p-4 shadow-sm ${
        urgent ? 'bg-orange-50 ring-1 ring-orange-200' : 'bg-sky-50 ring-1 ring-sky-100'
      }`}
      role="status"
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden="true">
          {urgent ? '🥺' : '💧'}
        </span>
        <div className="flex-1">
          {care.level !== 'content' && (
            <p className={`text-sm font-medium ${urgent ? 'text-orange-800' : 'text-sky-800'}`}>
              {care.message}
            </p>
          )}
          {topPlant && (
            <p
              className={`text-sm font-medium ${
                care.level !== 'content' ? 'mt-1' : ''
              } ${urgent ? 'text-orange-800' : 'text-emerald-800'}`}
            >
              {topPlant.species.emoji}{' '}
              {topPlant.water.level !== 'content'
                ? topPlant.water.message
                : topPlant.fertilizer.message}
              {plantNeeds.length > 1 ? ` (+${plantNeeds.length - 1} more)` : ''}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {care.level !== 'content' && (
              <button
                type="button"
                onClick={() => waterSprout()}
                className={`focus-ring flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white ${
                  urgent ? 'bg-orange-400' : 'bg-sky-400'
                }`}
              >
                <Droplets size={16} />
                {care.actionLabel}
              </button>
            )}
            {topPlant && (
              <button
                type="button"
                onClick={() => {
                  syncCareNotifications();
                  document.getElementById('garden-pot-shelf')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="focus-ring flex min-h-[44px] items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white"
              >
                <Leaf size={16} />
                Care for plants
              </button>
            )}
            <Link
              to="/notifications"
              className="focus-ring flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm text-gray-600"
            >
              Notifications
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
