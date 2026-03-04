import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  FileText,
  FileCheck,
  UserPlus,
  FileX2,
  X,
  Info,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import Pagination from '../../components/Pagination';
import { notificationAPI } from '../../services/api';

const FILTERS = [
  { id: 'all', label: 'All', pillClass: 'bg-gray-200 dark:bg-slate-500/30 text-slate-600 dark:text-slate-300' },
  { id: 'unread', label: 'Unread', pillClass: 'bg-gray-200 dark:bg-slate-500/30 text-slate-600 dark:text-slate-300' },
  { id: 'Info', label: 'Info', pillClass: 'bg-gray-200 dark:bg-slate-500/30 text-slate-600 dark:text-slate-300' },
  { id: 'Warning', label: 'Warning', pillClass: 'bg-amber-500/30 text-amber-300' },
  { id: 'Urgent', label: 'Urgent', pillClass: 'bg-red-500/30 text-red-300' },
  { id: 'Success', label: 'Success', pillClass: 'bg-green-500/30 text-green-300' },
];

const getIcon = (type) => {
  switch (type) {
    case 'Warning': return AlertTriangle;
    case 'Urgent': return AlertCircle;
    case 'Success': return CheckCircle;
    default: return Info;
  }
};

const getIconBg = (type) => {
  switch (type) {
    case 'Warning': return 'bg-amber-500/20 text-amber-400';
    case 'Urgent': return 'bg-red-500/20 text-red-400';
    case 'Success': return 'bg-green-500/20 text-green-400';
    default: return 'bg-sky-500/20 text-sky-400';
  }
};

function NotificationCard({ notification, onDismiss, onRead }) {
  const Icon = getIcon(notification.type);
  const iconBg = getIconBg(notification.type);
  
  return (
    <div 
      onClick={() => !notification.is_read && onRead(notification.notification_id)}
      className={`flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-slate-600 bg-white/90 dark:bg-slate-800/80 px-4 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-5 cursor-pointer ${!notification.is_read ? 'border-amber-400 dark:border-amber-500/50' : ''}`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900 dark:text-white">{notification.message}</h3>
        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">{new Date(notification.created_at).toLocaleString()}</p>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(notification.notification_id);
        }}
        className="self-end rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white sm:self-auto"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function Notifications() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 6;

  const fetchNotifications = async () => {
    try {
      const res = await notificationAPI.getNotifications();
      setItems(res.data);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const filteredItems = items.filter((item) => {
    if (activeFilter === 'all') {
      return true;
    }
    if (activeFilter === 'unread') {
      return !item.is_read;
    }
    return item.type === activeFilter;
  });
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / rowsPerPage));
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    return start + index;
  }).filter((page) => page <= totalPages);
  const filtersWithCounts = FILTERS.map((filter) => {
    const count =
      filter.id === 'all'
        ? items.length
        : filter.id === 'unread'
          ? items.filter((item) => item.unread).length
          : items.filter((item) => item.type === filter.id).length;
    return { ...filter, count };
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, items.length]);

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      await fetchNotifications();
    } catch (err) {
      console.error("Error marking all as read:", err);
    }
  };

  const handleRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      await fetchNotifications();
    } catch (err) {
      console.error("Error marking as read:", err);
    }
  };

  const handleDismiss = async (id) => {
    try {
      await notificationAPI.deleteNotification(id);
      setItems((prev) => prev.filter((n) => n.notification_id !== id));
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications & Alerts</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">System notifications and important alerts</p>
        </div>
        <button
          type="button"
          onClick={handleMarkAllRead}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 sm:w-auto"
        >
          <Check className="h-4 w-4" />
          Mark All as Read
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {filtersWithCounts.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActiveFilter(f.id)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeFilter === f.id
                ? 'bg-gray-200 dark:bg-slate-600 text-slate-900 dark:text-white'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700'
            }`}
          >
            {f.label}
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${f.pillClass}`}>
              {f.count}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {paginatedItems.map((notification) => (
          <NotificationCard
            key={notification.notification_id}
            notification={notification}
            onDismiss={handleDismiss}
            onRead={handleRead}
          />
        ))}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pages={pageNumbers}
        variant="slate"
        className="border-t border-gray-200 dark:border-slate-700 pt-4 text-sm text-slate-500 dark:text-slate-400"
        onPageChange={setCurrentPage}
        onPrev={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
        onNext={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
      />
    </div>
  );
}

export default Notifications;
