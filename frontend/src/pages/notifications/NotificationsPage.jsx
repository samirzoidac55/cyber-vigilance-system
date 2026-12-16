import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, ShieldAlert, Flame, Info, CheckCheck, Trash2,
  ChevronLeft, ChevronRight, AlertTriangle,
} from 'lucide-react';
import api from '../../services/api.js';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { timeAgo } from '../../utils/helpers.js';

const TYPE_ICONS = {
  ALERT: ShieldAlert,
  INCIDENT: Flame,
  INFO: Info,
  WARNING: AlertTriangle,
};

const TYPE_COLORS = {
  ALERT: 'text-red-400 bg-red-500/10',
  INCIDENT: 'text-orange-400 bg-orange-500/10',
  INFO: 'text-violet-400 bg-blue-500/10',
  WARNING: 'text-yellow-400 bg-yellow-500/10',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const { markAllRead, setUnreadCount } = useNotifications();
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (filter === 'unread') params.append('read', 'false');
      const res = await api.get(`/notifications?${params}`);
      setNotifications(res.data.data || []);
      if (res.data.meta) setPagination(p => ({ ...p, ...res.data.meta, page }));
    } catch {}
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { fetchNotifications(1); }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    await markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleMarkRead = async (notification) => {
    if (notification.read) return;
    try {
      await api.patch(`/notifications/${notification._id}/read`);
      setNotifications(prev => prev.map(n => n._id === notification._id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch {}
  };

  const handleClick = async (notification) => {
    await handleMarkRead(notification);
    if (notification.type === 'ALERT' && notification.referenceId) {
      navigate(`/alerts/${notification.referenceId}`);
    } else if (notification.type === 'INCIDENT' && notification.referenceId) {
      navigate(`/incidents/${notification.referenceId}`);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-gray-400 mt-0.5">{pagination.total} notification(s) au total</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 rounded-lg border border-gray-700/60 bg-gray-800 px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <CheckCheck className="h-4 w-4" />
            Tout marquer comme lu
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {[
          { id: 'all', label: 'Toutes' },
          { id: 'unread', label: 'Non lues' },
        ].map(opt => (
          <button
            key={opt.id}
            onClick={() => setFilter(opt.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              filter === opt.id
                ? 'bg-blue-600 text-white'
                : 'border border-gray-700/60 bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Notification list */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-gray-700/60 border-t-blue-400" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-600">
            <Bell className="h-10 w-10 mb-3" />
            <p className="text-sm">{filter === 'unread' ? 'Aucune notification non lue' : 'Aucune notification'}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#243044]/50">
            {notifications.map(notification => {
              const Icon = TYPE_ICONS[notification.type] || Bell;
              const colorClass = TYPE_COLORS[notification.type] || 'text-gray-400 bg-gray-500/10';

              return (
                <div
                  key={notification._id}
                  onClick={() => handleClick(notification)}
                  className={`flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-white/2 transition-colors ${
                    !notification.read ? 'bg-blue-500/5' : ''
                  }`}
                >
                  {/* Icon */}
                  <div className={`mt-0.5 rounded-lg p-2 shrink-0 ${colorClass}`}>
                    <Icon className="h-4 w-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium ${notification.read ? 'text-gray-300' : 'text-white'}`}>
                        {notification.title}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        {!notification.read && (
                          <span className="h-2 w-2 rounded-full bg-blue-500" />
                        )}
                        <span className="text-xs text-gray-500">{timeAgo(notification.createdAt)}</span>
                        <button
                          onClick={e => handleDelete(notification._id, e)}
                          className="p-1 text-gray-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {notification.message && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notification.message}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-700/60 px-5 py-3">
            <p className="text-xs text-gray-500">Page {pagination.page} sur {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => fetchNotifications(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="rounded-lg border border-gray-700/60 p-1.5 text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => fetchNotifications(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="rounded-lg border border-gray-700/60 p-1.5 text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
