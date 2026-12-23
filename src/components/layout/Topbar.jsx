import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { notificationService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { requestPermissionAndSyncFcm, listenForegroundFcm } from '../../utils/fcmHelper';
import { resolveAssetUrl } from '../../utils/fileUrl';
import {
  IoMenu,
  IoLogOutOutline,
  IoPersonOutline,
  IoSettingsOutline,
  IoChevronDown,
  IoChevronBack,
  IoChevronForward,
  IoNotificationsOutline,
  IoCheckmarkDoneOutline
} from 'react-icons/io5';

const Topbar = ({ toggleMobile, collapsed, toggleCollapsed }) => {
  const { user, role, logout, confirmLogout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [fcmTokenCount, setFcmTokenCount] = useState(0);
  const [avatarError, setAvatarError] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const lastSeenNotifIdRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  // Compute title from pathname
  const getPageTitle = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length === 0) return 'Dashboard';
    const last = parts[parts.length - 1];
    if (last.toLowerCase() === 'dashboard') return 'Dashboard';
    return last
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const getUserDisplayName = (fullName) => {
    if (!fullName) return 'User';
    const clean = fullName.replace(/\s*\(.*?\)\s*/g, '').trim();
    const parts = clean.split(/\s+/);
    if (parts[0].toLowerCase().startsWith('dr') && parts.length > 1) {
      return `${parts[0]} ${parts[1]}`;
    }
    return parts[0];
  };

  const getUserInitial = (fullName) => {
    if (!fullName) return 'U';
    const clean = fullName.replace(/^dr\.?\s+/i, '').replace(/\s*\(.*?\)\s*/g, '').trim();
    return clean ? clean.charAt(0).toUpperCase() : fullName.charAt(0).toUpperCase();
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const fetchMyNotifications = async (notifyBrowser = false) => {
    if (!user) return;
    try {
      const res = await notificationService.getMy({ limit: 15 });
      const list = res.data?.notifications || [];
      setNotifications(list);
      setUnreadCount(res.data?.unreadCount || 0);
      setFcmTokenCount(res.data?.fcmTokenCount || 0);

      const latestUnread = list.find((n) => !n.read);
      if (
        notifyBrowser &&
        latestUnread &&
        lastSeenNotifIdRef.current &&
        latestUnread._id !== lastSeenNotifIdRef.current &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        new window.Notification(latestUnread.title, { body: latestUnread.message });
      }
      if (list[0]?._id) {
        lastSeenNotifIdRef.current = list[0]._id;
      }
    } catch {
      // Keep polling silent
    }
  };

  useEffect(() => {
    if (!user) return undefined;
    fetchMyNotifications(false);
    const interval = setInterval(() => fetchMyNotifications(true), 25000);
    let unsubscribeFcm = () => {};
    listenForegroundFcm((payload) => {
      const title = payload?.notification?.title || payload?.data?.title || 'Hospital Alert';
      const body = payload?.notification?.body || payload?.data?.body || '';
      toast.info(body || title, { title });
      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
        new window.Notification(title, { body, icon: '/favicon.svg' });
      }
      fetchMyNotifications(false);
    }).then((unsub) => {
      if (typeof unsub === 'function') unsubscribeFcm = unsub;
    }).catch(() => {});

    return () => {
      clearInterval(interval);
      unsubscribeFcm();
    };
  }, [user?.id, user?._id]);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.read) {
        await notificationService.markRead(notif._id);
        setNotifications((prev) => prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore mark read failure during navigation
    }
    setShowNotifMenu(false);
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      toast.error('Could not mark notifications as read.');
    }
  };

  const handleEnableBrowserAndFcm = async () => {
    try {
      const result = await requestPermissionAndSyncFcm({
        userId: user?._id || user?.id
      });
      if (!result.granted) {
        toast.warning('Browser notifications are blocked/denied. Allow notifications in browser site settings.');
        return;
      }
      setFcmTokenCount(result.fcmTokenCount || 1);
      toast.success('Push alerts enabled & synced!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to enable push alerts.');
    }
  };

  return (
    <header className="h-[70px] sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 bg-white/85 backdrop-blur-md border-b border-slate-200/70 shadow-xs">
      {/* Left side: mobile toggle + desktop collapse toggle + page title */}
      <div className="d-flex align-items-center gap-3">
        <button
          onClick={toggleMobile}
          className="btn btn-sm d-lg-none btn-light border"
          style={{ width: 38, height: 38, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="Toggle Navigation Menu"
        >
          <IoMenu size={22} color="var(--primary-green)" />
        </button>

        {toggleCollapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden lg:flex items-center justify-center w-8 h-8 rounded-[5px] bg-white border !border-slate-200 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 hover:!border-emerald-300 transition-colors cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar collapse"
          >
            {collapsed ? <IoChevronForward size={16} /> : <IoChevronBack size={16} />}
          </button>
        )}

        {/* Page Title */}
        <div style={{ fontWeight: 700, fontSize: '1.25rem', color: '#0F172A', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
          {getPageTitle()}
        </div>
      </div>

      {/* Right side: notifications bell & profile */}
      <div className="d-flex align-items-center gap-2">
        {/* In-App + FCM Notification Bell */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              const next = !showNotifMenu;
              setShowNotifMenu(next);
              setShowProfileMenu(false);
              if (next) fetchMyNotifications(false);
            }}
            className="btn btn-sm d-flex align-items-center justify-content-center border position-relative"
            style={{
              width: 38,
              height: 38,
              borderRadius: '5px',
              backgroundColor: showNotifMenu ? '#ECFDF5' : '#FFFFFF',
              borderColor: showNotifMenu ? '#10B981' : '#E2E8F0',
              color: showNotifMenu ? '#059669' : '#334155'
            }}
            title="Panel Notifications & FCM Push Alerts"
          >
            <IoNotificationsOutline size={19} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  minWidth: '18px',
                  height: '18px',
                  padding: '0 4px',
                  borderRadius: '999px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid #FFFFFF'
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div
              className="glass-dropdown"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: 'min(360px, calc(100vw - 24px))',
                backgroundColor: '#FFFFFF',
                borderRadius: '5px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 14px 35px -4px rgba(15, 23, 42, 0.16), 0 6px 14px -2px rgba(15, 23, 42, 0.08)',
                zIndex: 1050,
                overflow: 'hidden'
              }}
            >
              <div className="d-flex justify-content-between align-items-center px-3 py-2.5 border-bottom" style={{ backgroundColor: '#F8FAFC' }}>
                <div>
                  <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>Notifications</strong>
                  {unreadCount > 0 && (
                    <span className="ms-2 badge bg-danger" style={{ fontSize: '0.68rem' }}>{unreadCount} new</span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="btn btn-sm btn-link p-0 text-decoration-none d-flex align-items-center gap-1"
                    style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669' }}
                  >
                    <IoCheckmarkDoneOutline size={14} /> Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: '310px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div className="p-4 text-center" style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    No panel notifications yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      onClick={() => handleNotificationClick(n)}
                      className="px-3 py-2.5 border-bottom"
                      style={{
                        cursor: 'pointer',
                        backgroundColor: n.read ? '#FFFFFF' : '#F0FDF4',
                        transition: 'background-color 0.15s ease'
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div style={{ fontWeight: n.read ? 600 : 800, fontSize: '0.82rem', color: '#0F172A' }}>
                          {!n.read && (
                            <span
                              style={{
                                display: 'inline-block',
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                backgroundColor: '#10B981',
                                marginRight: '6px'
                              }}
                            />
                          )}
                          {n.title}
                        </div>
                        {n.priority && n.priority !== 'Normal' && (
                          <span
                            className={`badge ${n.priority === 'Urgent' ? 'bg-danger' : 'bg-warning text-dark'}`}
                            style={{ fontSize: '0.64rem' }}
                          >
                            {n.priority}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '2px', lineHeight: 1.4 }}>
                        {n.message}
                      </div>
                      <div className="d-flex justify-content-between align-items-center mt-1" style={{ fontSize: '0.68rem', color: '#94A3B8' }}>
                        <span>{n.senderName || 'Hospital Desk'} ({n.senderRole || 'system'})</span>
                        <span>{new Date(n.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-3 py-2 border-top" style={{ backgroundColor: '#F8FAFC', fontSize: '0.74rem' }}>
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span style={{ color: '#475569', fontWeight: 600 }}>
                    Push Alerts:{' '}
                    <strong style={{ color: fcmTokenCount > 0 && typeof window !== 'undefined' && window.Notification?.permission === 'granted' ? '#059669' : '#D97706' }}>
                      {fcmTokenCount > 0 && typeof window !== 'undefined' && window.Notification?.permission === 'granted' ? 'Active' : 'Disabled'}
                    </strong>
                  </span>
                  <div className="d-flex align-items-center gap-3">
                    {!(fcmTokenCount > 0 && typeof window !== 'undefined' && window.Notification?.permission === 'granted') && (
                      <button
                        type="button"
                        onClick={handleEnableBrowserAndFcm}
                        className="btn btn-sm btn-link p-0 text-decoration-none"
                        style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669' }}
                      >
                        Enable Push
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifMenu(false);
                        const base = role === 'radiologist' ? 'radiology' : role;
                        navigate(`/${base}/notifications`);
                      }}
                      className="btn btn-sm btn-link p-0 text-decoration-none"
                      style={{ fontSize: '0.73rem', fontWeight: 700, color: '#0F172A' }}
                    >
                      View All →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill & Dropdown */}
        <div ref={profileRef} style={{ position: 'relative' }}>
          <div
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="d-flex align-items-center gap-2 px-2 py-1 border"
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '5px',
              borderColor: showProfileMenu ? 'var(--primary-green, #059669)' : 'var(--border-subtle, #E2E8F0)',
              boxShadow: showProfileMenu ? '0 0 0 2px rgba(16, 185, 129, 0.15)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              userSelect: 'none'
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '5px',
                backgroundColor: 'var(--primary-green, #059669)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.84rem',
                boxShadow: '0 2px 5px rgba(5, 150, 105, 0.25)',
                overflow: 'hidden'
              }}
            >
              {user?.avatar && !avatarError ? (
                <img
                  src={resolveAssetUrl(user.avatar)}
                  alt={user?.name || 'User'}
                  onError={() => setAvatarError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                getUserInitial(user?.name)
              )}
            </div>
            <div className="d-none d-sm-block text-start" style={{ lineHeight: 1.15 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main, #0F172A)', whiteSpace: 'nowrap' }}>
                {getUserDisplayName(user?.name)}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary, #64748B)', textTransform: 'capitalize', fontWeight: 500 }}>
                {role}
              </div>
            </div>
            <IoChevronDown
              size={13}
              color="#94A3B8"
              style={{
                transform: showProfileMenu ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease'
              }}
            />
          </div>

          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div
              className="glass-dropdown"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: 270,
                backgroundColor: '#FFFFFF',
                borderRadius: '5px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 14px 35px -4px rgba(15, 23, 42, 0.16), 0 6px 14px -2px rgba(15, 23, 42, 0.08)',
                padding: '0.6rem',
                zIndex: 1050
              }}
            >
              <div
                className="p-2.5 mb-2 rounded"
                style={{
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #F1F5F9'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0F172A', lineHeight: 1.3 }}>
                  {user?.name}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', wordBreak: 'break-all', marginTop: '0.2rem' }}>
                  {user?.email}
                </div>
                <div
                  className="mt-1.5 d-inline-block px-2 py-0.5 rounded-pill"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    backgroundColor: '#E0F2FE',
                    color: '#0284C7'
                  }}
                >
                  {role} Portal
                </div>
              </div>

              <div className="d-flex flex-column gap-1">
                {role === 'patient' && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate('/patient/profile');
                    }}
                    className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                    style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> My Medical Profile
                  </button>
                )}

                {role === 'driver' && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate('/driver/profile');
                    }}
                    className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                    style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> Driver Profile
                  </button>
                )}

                {role === 'doctor' && (
                  <>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/doctor/profile');
                      }}
                      className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                      style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> Physician Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/doctor/schedule');
                      }}
                      className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                      style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <IoSettingsOutline size={16} color="#64748B" /> Schedule & Hours
                    </button>
                  </>
                )}

                {role === 'admin' && (
                  <>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/admin/profile');
                      }}
                      className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                      style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> Admin Profile & Security
                    </button>
                    {user?.permissions?.canManageSettings !== false && (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate('/admin/settings');
                        }}
                        className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                        style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <IoSettingsOutline size={16} color="#64748B" /> Hospital Settings
                      </button>
                    )}
                  </>
                )}

                {role === 'lab' && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate('/lab/profile');
                    }}
                    className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                    style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> Staff Profile & Security
                  </button>
                )}

                {role === 'radiologist' && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate('/radiology/profile');
                    }}
                    className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded border-0"
                    style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 550, transition: 'background-color 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <IoPersonOutline size={16} color="var(--primary-green, #059669)" /> Radiologist Profile
                  </button>
                )}

                <div style={{ height: '1px', backgroundColor: '#F1F5F9', margin: '0.2rem 0' }} />

                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (confirmLogout) confirmLogout();
                    else logout();
                  }}
                  className="btn btn-sm w-100 text-start d-flex align-items-center gap-2 px-2.5 py-2 rounded text-danger border-0"
                  style={{ fontSize: '0.82rem', fontWeight: 600, transition: 'background-color 0.15s ease' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEE2E2')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <IoLogOutOutline size={16} /> Sign Out of Portal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
