import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getNotifications, markNotificationRead } from '../services/communicationService.js';

export default function NotificationCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getNotifications();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || !['mentor', 'mentee'].includes(user.role)) return undefined;
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => window.clearInterval(timer);
  }, [refresh, user]);

  const openNotification = async (notification) => {
    if (!notification.readAt) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((items) => items.map((item) => item.id === notification.id
          ? { ...item, readAt: new Date().toISOString() }
          : item));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (requestError) {
        setError(requestError.message);
      }
    }
    setOpen(false);
    if (user.role === 'mentor' && notification.type === 'message' && notification.requestId) {
      navigate(`/mentor/mentees?requestId=${encodeURIComponent(notification.requestId)}`);
      return;
    }
    navigate(user.role === 'mentor' ? '/mentor/mentees' : '/student/progress');
  };

  const toggleOpen = () => {
    if (!open) refresh();
    setOpen(!open);
  };

  if (!user || !['mentor', 'mentee'].includes(user.role)) return null;

  return (
    <div className="notification-center">
      <button
        type="button"
        className="notification-center__toggle"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={toggleOpen}
      >
        <span>Alerts</span>
        {unreadCount ? <span className="notification-center__count">{unreadCount}</span> : null}
      </button>
      {open ? (
        <section className="notification-center__panel" aria-label="Notifications">
          <div className="row row--between">
            <strong>Notifications</strong>
            <button type="button" className="btn btn--quiet btn--sm" onClick={refresh}>Refresh</button>
          </div>
          <p className="muted small">In-app alerts are active. Email delivery is not configured.</p>
          {error ? <p className="status status--warn" role="alert">{error}</p> : null}
          <div className="notification-center__list">
            {loading && notifications.length === 0 ? <p className="muted small" role="status">Checking for new alerts…</p> : null}
            {notifications.map((notification) => (
              <button
                type="button"
                key={notification.id}
                className={`notification-center__item${notification.readAt ? '' : ' is-unread'}`}
                onClick={() => openNotification(notification)}
              >
                <strong>{notification.title}</strong>
                <span>{notification.body}</span>
                <time dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
              </button>
            ))}
            {!loading && notifications.length === 0 ? <p className="empty">You’re all caught up.</p> : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
