import { useNotifications } from "../../context/NotificationContext";

export default function Notifications() {
  const { notifications, loading } = useNotifications();

  const latestNotifications = notifications.slice(0, 6);

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div className="card dashboard-notifications-card">
      <h3>Notifications</h3>

      {loading ? (
        <p className="p-4 text-sm text-slate-500">Loading...</p>
      ) : latestNotifications.length === 0 ? (
        <p className="p-4 text-sm text-slate-500">No notifications.</p>
      ) : (
        <ul className="notification-list">
          {latestNotifications.map(n => (
            <li key={n.id}>
              {n.message}
              <span>{formatTime(n.time)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
