import React, { useState, useEffect } from 'react';
import { notificationService, userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableSelect from '../../components/common/SearchableSelect';
import { IoAddOutline, IoSearchOutline, IoNotificationsOutline, IoSendOutline } from 'react-icons/io5';
import { MdPeople, MdPerson, MdPhonelinkRing } from 'react-icons/md';

const ROLE_OPTIONS = [
  { value: 'doctor', label: 'Doctors' },
  { value: 'patient', label: 'Patients' },
  { value: 'nurse', label: 'Nursing Staff' },
  { value: 'lab', label: 'Lab Technicians' },
  { value: 'radiologist', label: 'Radiologists' },
  { value: 'staff', label: 'Front-Desk / Counter Staff' },
  { value: 'driver', label: 'Ambulance Drivers' }
];

const QUICK_ROUTES = [
  { label: 'No Redirect Link', value: '' },
  { label: 'Patient Appointments (/patient/appointments)', value: '/patient/appointments' },
  { label: 'Patient Lab Reports (/patient/lab-reports)', value: '/patient/lab-reports' },
  { label: 'Patient Radiology (/patient/radiology)', value: '/patient/radiology' },
  { label: 'Patient Billing (/patient/billing)', value: '/patient/billing' },
  { label: 'Patient Insurance (/patient/insurance)', value: '/patient/insurance' },
  { label: 'Doctor Appointments (/doctor/appointments)', value: '/doctor/appointments' },
  { label: 'Lab Specimen Queue (/lab/queue)', value: '/lab/queue' },
  { label: 'Radiology Orders (/radiology/orders)', value: '/radiology/orders' },
  { label: 'Nurse Care Console (/nurse/care)', value: '/nurse/care' },
  { label: 'Driver Trips (/driver/trips)', value: '/driver/trips' },
  { label: 'Counter Billing (/staff/billing)', value: '/staff/billing' }
];

const INITIAL_FORM = {
  targetType: 'role',
  targetRole: 'doctor',
  recipientId: '',
  title: '',
  priority: 'Normal',
  message: '',
  actionUrl: ''
};

const NotificationManagement = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [fcmSummary, setFcmSummary] = useState({ fcmUsersCount: 0, fcmDevicesCount: 0 });
  const [loading, setLoading] = useState(true);

  const [targetTypeFilter, setTargetTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [viewingNotif, setViewingNotif] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [notifRes, usersRes] = await Promise.all([
        notificationService.getSent({
          targetType: targetTypeFilter,
          priority: priorityFilter,
          search: search.trim() || undefined
        }),
        userService.getUsers({ status: 'active', limit: 200 }).catch(() => ({ data: { users: [] } }))
      ]);
      setNotifications(notifRes.data?.notifications || []);
      if (notifRes.data?.fcmSummary) {
        setFcmSummary(notifRes.data.fcmSummary);
      }
      setUsers(usersRes.data?.users || []);
    } catch {
      toast.error('Failed to load panel notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [targetTypeFilter, priorityFilter]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.title.trim() || form.title.trim().length < 2) {
      toast.error('Notification title must be at least 2 characters.');
      return;
    }
    if (!form.message.trim() || form.message.trim().length < 3) {
      toast.error('Notification message must be at least 3 characters.');
      return;
    }
    if (form.targetType === 'user' && !form.recipientId) {
      toast.error('Please select the specific user to notify.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await notificationService.sendNotification(form);
      toast.success(res.data?.message || 'Panel notification sent!');
      setIsAddOpen(false);
      setForm(INITIAL_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send notification.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await notificationService.deleteNotification(deleteTarget._id);
      toast.success('Notification log deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast.error('Failed to delete notification log.');
    } finally {
      setSubmitting(false);
    }
  };

  const roleBroadcastCount = notifications.filter((n) => n.targetType === 'role' || n.targetType === 'all').length;
  const directUserCount = notifications.filter((n) => n.targetType === 'user').length;

  const columns = [
    {
      header: 'Notification',
      render: (n) => (
        <div style={{ maxWidth: '300px' }}>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{n.title}</div>
          <div
            title={n.message}
            style={{
              fontSize: '0.76rem',
              color: '#64748B',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {n.message}
          </div>
        </div>
      )
    },
    {
      header: 'Audience',
      render: (n) => {
        if (n.targetType === 'all') {
          return <span className="badge bg-primary">All Hospital Panels ({n.recipients?.length || 0})</span>;
        }
        if (n.targetType === 'role') {
          return (
            <div>
              <span className="badge bg-info text-dark text-uppercase">{n.targetRole}</span>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                {n.recipients?.length || 0} user(s)
              </div>
            </div>
          );
        }
        const rec = n.recipients?.[0];
        return (
          <div>
            <strong>{rec?.userName || 'Specific User'}</strong>
            {rec?.userRole && (
              <div style={{ fontSize: '0.7rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700 }}>
                {rec.userRole}
              </div>
            )}
          </div>
        );
      }
    },
    {
      header: 'Priority',
      render: (n) => (
        <span
          className={`badge ${
            n.priority === 'Urgent'
              ? 'bg-danger'
              : n.priority === 'Important'
                ? 'bg-warning text-dark'
                : 'bg-light text-dark border'
          }`}
        >
          {n.priority || 'Normal'}
        </span>
      )
    },
    {
      header: 'Read & FCM Push',
      render: (n) => {
        const total = n.recipients?.length || 0;
        const readCount = (n.recipients || []).filter((r) => r.read).length;
        const tokens = n.fcmStats?.targetedTokens || 0;
        return (
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669' }}>
              {readCount} / {total} Read
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
              {tokens > 0 ? `FCM Push: ${tokens} token(s)` : 'In-App Panel'}
            </div>
          </div>
        );
      }
    },
    {
      header: 'Sent At',
      render: (n) => (
        <span style={{ fontSize: '0.78rem', color: '#475569' }}>
          {new Date(n.createdAt).toLocaleString('en-IN')}
        </span>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (n) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingNotif(n)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteTarget(n)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Panel & Push Notification Center"
        subtitle="Send real-time in-app alerts and FCM push notifications to any hospital role or specific user"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Send Notification
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard title="Total Notifications" value={notifications.length} icon={IoNotificationsOutline} variant="primary" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Role Broadcasts" value={roleBroadcastCount} icon={MdPeople} variant="info" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Specific User Alerts" value={directUserCount} icon={MdPerson} variant="success" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            title="FCM Push Devices"
            value={fcmSummary.fcmDevicesCount || 0}
            subtitle={`${fcmSummary.fcmUsersCount || 0} user(s) registered`}
            icon={MdPhonelinkRing}
            variant="warning"
          />
        </div>
      </div>

      <GlassCard>
        <div className="row g-2 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchData();
              }}
              className="d-flex gap-2"
            >
              <input
                type="text"
                placeholder="Search title, message, role, or recipient name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="submit" className="btn-secondary-custom"><IoSearchOutline size={16} /></button>
            </form>
          </div>
          <div className="col-6 col-md-4">
            <select value={targetTypeFilter} onChange={(e) => setTargetTypeFilter(e.target.value)} className="form-select-custom">
              <option value="All">Audience: All</option>
              <option value="role">Role Broadcasts</option>
              <option value="user">Specific Users</option>
              <option value="all">All Hospital Users</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="form-select-custom">
              <option value="All">Priority: All</option>
              <option value="Normal">Normal</option>
              <option value="Important">Important</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={notifications} loading={loading} emptyMessage="No panel notifications sent yet." />
      </GlassCard>

      {/* Send Panel / FCM Notification Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Send Panel & FCM Push Notification" maxWidth="580px">
        <form onSubmit={handleSend}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Send To *</label>
              <select
                className="form-select-custom"
                value={form.targetType}
                onChange={(e) => setForm({ ...form, targetType: e.target.value, recipientId: '' })}
              >
                <option value="role">Specific Role (Broadcast)</option>
                <option value="user">Specific User</option>
                <option value="all">All Hospital Users</option>
              </select>
            </div>

            {form.targetType === 'role' && (
              <div className="col-md-6">
                <label className="form-label-custom">Select Role *</label>
                <select
                  className="form-select-custom"
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            )}

            {form.targetType === 'user' && (
              <div className="col-md-6">
                <label className="form-label-custom">Select Specific User *</label>
                <SearchableSelect
                  required
                  value={form.recipientId}
                  onChange={(e) => setForm({ ...form, recipientId: e.target.value })}
                  placeholder="Search name, role, or phone..."
                  options={users.map((u) => ({
                    value: u._id,
                    label: `${u.name} (${u.role.toUpperCase()})${u.phone ? ` • ${u.phone}` : ''}`
                  }))}
                  getOptionValue={(o) => o.value}
                  getOptionLabel={(o) => o.label}
                  emptyText="No active user found"
                />
              </div>
            )}

            {form.targetType === 'all' && (
              <div className="col-md-6 d-flex align-items-end">
                <div className="p-2 rounded w-100" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: '0.78rem', color: '#1D4ED8', fontWeight: 600 }}>
                  Will notify all {users.length} active users in your hospital.
                </div>
              </div>
            )}

            <div className="col-md-8">
              <label className="form-label-custom">Notification Title *</label>
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g. Shift Roster Updated / Lab Report Ready"
                className="form-control-custom"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Priority</label>
              <select
                className="form-select-custom"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div className="col-12">
              <label className="form-label-custom">Message *</label>
              <textarea
                required
                rows={3}
                maxLength={1500}
                placeholder="Write clear instructions or update for the panel user(s)..."
                className="form-control-custom"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <div className="col-12">
              <label className="form-label-custom">Open Page on Click (Optional)</label>
              <select
                className="form-select-custom"
                value={form.actionUrl}
                onChange={(e) => setForm({ ...form, actionUrl: e.target.value })}
              >
                {QUICK_ROUTES.map((r) => (
                  <option key={r.value || 'none'} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom d-flex align-items-center gap-1">
              <IoSendOutline size={15} /> {submitting ? 'Sending...' : 'Send Notification'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Notification & Read Status Modal */}
      <Modal
        isOpen={Boolean(viewingNotif)}
        onClose={() => setViewingNotif(null)}
        title="Notification Delivery Details"
        maxWidth="560px"
      >
        {viewingNotif && (
          <div className="d-flex flex-column gap-3">
            <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="d-flex justify-content-between align-items-start gap-2">
                <h6 style={{ fontWeight: 800, margin: 0, color: '#0F172A' }}>{viewingNotif.title}</h6>
                <span className={`badge ${viewingNotif.priority === 'Urgent' ? 'bg-danger' : viewingNotif.priority === 'Important' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                  {viewingNotif.priority || 'Normal'}
                </span>
              </div>
              <p className="mt-2 mb-2" style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.5 }}>
                {viewingNotif.message}
              </p>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                Sent: {new Date(viewingNotif.createdAt).toLocaleString('en-IN')} • FCM Push Mode:{' '}
                <strong>{viewingNotif.fcmStats?.mode || 'in_app_only'}</strong> ({viewingNotif.fcmStats?.targetedTokens || 0} token(s))
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '6px' }}>
                Recipients ({viewingNotif.recipients?.length || 0})
              </div>
              <div className="d-flex flex-column gap-1" style={{ maxHeight: '210px', overflowY: 'auto' }}>
                {(viewingNotif.recipients || []).map((r, idx) => (
                  <div
                    key={idx}
                    className="d-flex justify-content-between align-items-center p-2 rounded border bg-white"
                    style={{ fontSize: '0.8rem' }}
                  >
                    <div>
                      <strong>{r.userName || 'User'}</strong>{' '}
                      <span className="text-uppercase text-secondary" style={{ fontSize: '0.7rem' }}>({r.userRole})</span>
                    </div>
                    <span style={{ fontWeight: 700, color: r.read ? '#059669' : '#D97706', fontSize: '0.75rem' }}>
                      {r.read ? 'Read' : 'Unread'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="d-flex justify-content-end">
              <button type="button" onClick={() => setViewingNotif(null)} className="btn-secondary-custom">Close</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Notification Log"
        message={`Delete "${deleteTarget?.title || ''}" from notification logs?`}
        confirmText="Delete"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default NotificationManagement;
