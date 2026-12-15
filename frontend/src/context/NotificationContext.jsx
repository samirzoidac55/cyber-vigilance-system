import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { useSocket } from './SocketContext.jsx';
import { useAuth } from './AuthContext.jsx';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const { socket } = useSocket();
  const { user } = useAuth();

  const fetchUnread = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadCount(res.data.data.count);
    } catch {}
  }, [user]);

  useEffect(() => {
    fetchUnread();
  }, [fetchUnread]);

  useEffect(() => {
    if (!socket) return;
    const handleNewAlert = () => {
      setUnreadCount((c) => c + 1);
    };
    socket.on('new_alert', handleNewAlert);
    socket.on('new_incident', handleNewAlert);
    return () => {
      socket.off('new_alert', handleNewAlert);
      socket.off('new_incident', handleNewAlert);
    };
  }, [socket]);

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider
      value={{ unreadCount, notifications, fetchUnread, markAllRead, setUnreadCount }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
