import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { requestPermissionAndSyncFcm } from '../../utils/fcmHelper';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import Modal from '../../components/common/Modal';
import {
  IoNotificationsOutline,
  IoCheckmarkDoneOutline,
  IoRefreshOutline,
  IoSearchOutline,
  IoOpenOutline
} from 'react-icons/io5';
import { MdMarkEmailUnread, MdDoneAll, MdPhonelinkRing } from 'react-icons/md';

const PanelNotifications = () => {
  const { user, role } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [fcmTokenCount, setFcmTokenCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [readFilter, setReadFilter] = useState('All'); // All | Unread | Read
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [savingFcm, setSavingFcm] = useState(false);
  const [viewingNotif, setViewingNotif] = useState(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationService.getMy({ limit: 50 });
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setFcmTokenCount(res.data?.fcmTokenCount || 0);
    } catch {
      toast.error('Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.read) {
        await notificationService.markRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, read: true, readAt: new Date().toISOString() } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      toast.error('Could not mark notification as read.');
    }
  };

  const handleOpenNotification = async (notif) => {
    await handleMarkRead(notif);
    setViewingNotif(notif);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, readAt: n.readAt || new Date().toISOString() })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark all notifications as read.');
    }
  };

  const handleRegisterFcm = async () => {
    if (savingFcm) return;
    setSavingFcm(true);
    try {
      const result = await requestPermissionAndSyncFcm({
        userId: user?._id || user?.id
      });
      if (!result.granted) {
        toast.warning('Browser notifications are blocked. Please click Allow in your browser address bar.');
        return;
      }
      setFcmTokenCount(result.fcmTokenCount || 1);
      toast.success('Push alerts enabled & synced for this panel!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to enable push alerts.');
    } finally {
      setSavingFcm(false);
    }
  };

  const filtered = notifications.filter((n) => {
    if (readFilter === 'Unread' && n.read) return false;
    if (readFilter === 'Read' && !n.read) return false;
    if (priorityFilter !== 'All' && n.priority !== priorityFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (n.title || '').toLowerCase().includes(q) ||
      (n.message || '').toLowerCase().includes(q) ||
      (n.senderName || '').toLowerCase().includes(q)
    );
  });

  const readCount = Math.max(0, notifications.length - unreadCount);

  return (
    <div>
      <PageHeader
        title="Notifications & Push Alerts"
        subtitle={`Real-time hospital alerts and FCM push notifications for your ${role || ''} panel`}
        actionButton={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={fetchNotifications}
              disabled={loading}
              className="btn-secondary-custom d-flex align-items-center gap-1"
            >
              <IoRefreshOutline size={17} /> Refresh
            </button>
            {!(fcmTokenCount > 0 && typeof window !== 'undefined' && window.Notification?.permission === 'granted') && (
              <button
                type="button"
                disabled={savingFcm}
                onClick={handleRegisterFcm}
                className="btn-secondary-custom d-flex align-items-center gap-1"
              >
                {savingFcm ? 'Enabling...' : 'Enable Push Alerts'}
              </button>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="btn-primary-custom d-flex align-items-center gap-1"
              >
                <IoCheckmarkDoneOutline size={17} /> Mark All Read ({unreadCount})
              </button>
            )}
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard title="Total Notifications" value={notifications.length} icon={IoNotificationsOutline} variant="primary" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Unread Alerts" value={unreadCount} icon={MdMarkEmailUnread} variant="warning" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Read Alerts" value={readCount} icon={MdDoneAll} variant="success" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            title="FCM Push Devices"
            value={fcmTokenCount}
            subtitle={fcmTokenCount > 0 ? 'Device token active' : 'Enable push alerts above'}
            icon={MdPhonelinkRing}
            variant="info"
          />
        </div>
      </div>

      <GlassCard>
        <div className="row g-2 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="position-relative">
              <IoSearchOutline
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                type="text"
                className="form-control-custom ps-5"
                placeholder="Search title, message, or sender..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-4">
            <select className="form-select-custom" value={readFilter} onChange={(e) => setReadFilter(e.target.value)}>
              <option value="All">Status: All</option>
              <option value="Unread">Unread Only</option>
              <option value="Read">Read Only</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select-custom" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="All">Priority: All</option>
              <option value="Normal">Normal</option>
              <option value="Important">Important</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-secondary">Loading notifications...</div>
        ) : filtered.length === 0 ? (
          <div className="p-4 text-center text-secondary">No notifications match your filter.</div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {filtered.map((n) => (
              <div
                key={n._id}
                onClick={() => handleOpenNotification(n)}
                className="p-3 rounded-2 border d-flex flex-wrap justify-content-between align-items-start gap-2"
                style={{
                  cursor: 'pointer',
                  backgroundColor: n.read ? '#FFFFFF' : '#F0FDF4',
                  borderColor: n.read ? '#E2E8F0' : '#86EFAC'
                }}
              >
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {!n.read && (
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#10B981',
                          display: 'inline-block'
                        }}
                      />
                    )}
                    <strong style={{ color: '#0F172A', fontSize: '0.94rem' }}>{n.title}</strong>
                    {n.priority && n.priority !== 'Normal' && (
                      <span className={`badge ${n.priority === 'Urgent' ? 'bg-danger' : 'bg-warning text-dark'}`}>
                        {n.priority}
                      </span>
                    )}
                    {!n.read && <span className="badge bg-success">New</span>}
                  </div>
                  <p className="mb-1 mt-1" style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.45 }}>
                    {n.message}
                  </p>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    From: <strong>{n.senderName || 'Hospital System'}</strong> ({n.senderRole || 'system'}) •{' '}
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  {n.actionUrl && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkRead(n);
                        navigate(n.actionUrl);
                      }}
                    >
                      <IoOpenOutline size={14} /> Open
                    </button>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      className="btn btn-sm btn-light border"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkRead(n);
                      }}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <Modal
        isOpen={Boolean(viewingNotif)}
        onClose={() => setViewingNotif(null)}
        title={viewingNotif?.title || 'Notification Details'}
        maxWidth="520px"
      >
        {viewingNotif && (
          <div className="d-flex flex-column gap-3">
            <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  From: <strong>{viewingNotif.senderName || 'Hospital System'}</strong> ({viewingNotif.senderRole || 'system'})
                </span>
                <span className={`badge ${viewingNotif.priority === 'Urgent' ? 'bg-danger' : viewingNotif.priority === 'Important' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                  {viewingNotif.priority || 'Normal'}
                </span>
              </div>
              <p className="mb-2" style={{ fontSize: '0.9rem', color: '#0F172A', lineHeight: 1.55 }}>
                {viewingNotif.message}
              </p>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                Received: {new Date(viewingNotif.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2">
              {viewingNotif.actionUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const url = viewingNotif.actionUrl;
                    setViewingNotif(null);
                    navigate(url);
                  }}
                  className="btn-primary-custom d-flex align-items-center gap-1"
                >
                  <IoOpenOutline size={15} /> Open Page
                </button>
              )}
              <button type="button" onClick={() => setViewingNotif(null)} className="btn-secondary-custom">
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PanelNotifications;
