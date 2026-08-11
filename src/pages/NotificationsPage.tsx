import { Link } from 'react-router-dom';
import { useGameStore } from '../app/store/gameStore';

const TYPE_LABEL: Record<string, string> = {
  care: '🌱 Care',
  gift: '🎁 Gift',
  discovery: '✨ Discovery',
  friend: '💛 Friend',
  mission: '⭐ Mission',
  info: 'ℹ️ Info',
};

export function NotificationsPage() {
  const notifications = useGameStore((s) => s.notifications);
  const dismissNotification = useGameStore((s) => s.dismissNotification);
  const markAllNotificationsRead = useGameStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useGameStore((s) => s.markNotificationRead);
  const syncCareNotifications = useGameStore((s) => s.syncCareNotifications);

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Notifications</h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => syncCareNotifications()}
            className="focus-ring text-xs text-emerald-600"
          >
            Check care
          </button>
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="focus-ring text-sm text-mint-500"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <p className="text-center text-gray-500">No notifications yet. Your garden is peaceful.</p>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`rounded-2xl p-4 ${
                n.read ? 'bg-white' : n.type === 'care' ? 'bg-emerald-50' : 'bg-mint-50'
              } shadow-sm`}
            >
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                {TYPE_LABEL[n.type] ?? n.type}
              </p>
              <p className="text-sm">{n.message}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {n.type === 'care' && (
                  <Link to="/activities" className="text-xs font-semibold text-emerald-600">
                    Open garden
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="text-xs text-mint-500"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissNotification(n.id)}
                  className="text-xs text-gray-400"
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
