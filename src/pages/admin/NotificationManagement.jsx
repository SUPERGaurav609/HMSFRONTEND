import React, { useState, useEffect } from 'react';
import { notificationService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline } from 'react-icons/io5';

const NotificationManagement = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ channel: 'WhatsApp', recipientName: '', recipientContact: '', subject: '', message: '', scheduledAt: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await notificationService.getNotifications({ channel: channelFilter });
      setNotifications(res.data?.notifications || []);
    } catch {
      toast.error('Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [channelFilter]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (form.recipientName.trim().length < 2) {
      toast.error('Recipient name must be at least 2 characters.');
      return;
    }
    if (form.channel === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recipientContact.trim())) {
      toast.error('Enter a valid recipient email.');
      return;
    }
    if (['SMS', 'WhatsApp'].includes(form.channel) && !/^[6-9]\d{9}$/.test(form.recipientContact.trim())) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.scheduledAt && new Date(form.scheduledAt) <= new Date()) {
      toast.error('Scheduled notification time must be in the future.');
      return;
    }
    setSubmitting(true);
    try {
      await notificationService.sendNotification(form);
      toast.success(`${form.channel} notification sent!`);
      setIsAddOpen(false);
      setForm({ channel: 'WhatsApp', recipientName: '', recipientContact: '', subject: '', message: '', scheduledAt: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send notification.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      toast.success('Notification log deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete log.');
    }
  };

  const columns = [
    { header: 'Channel', render: (n) => <span className="badge bg-primary">{n.channel}</span> },
    { header: 'Recipient', render: (n) => <div><strong>{n.recipientName}</strong><div style={{ fontSize: '0.75rem', color: '#64748B' }}>{n.recipientContact}</div></div> },
    { header: 'Message', render: (n) => <span>{n.message}</span> },
    { header: 'Status', render: (n) => <StatusBadge status={n.status} /> },
    { header: 'Schedule', render: (n) => n.scheduledAt ? new Date(n.scheduledAt).toLocaleString() : 'Immediate' },
    {
      header: 'Actions',
      align: 'right',
      render: (n) => <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(n._id)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Notification & Reminder Center"
        subtitle="Send SMS, WhatsApp, and Email reminders for appointments, lab reports, and follow-ups"
        actionButton={<button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Send Notification</button>}
      />
      <GlassCard>
        <div className="mb-3" style={{ maxWidth: 260 }}>
          <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="form-select-custom">
            <option value="All">Channel: All</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="SMS">SMS</option>
            <option value="Email">Email</option>
          </select>
        </div>
        <DataTable columns={columns} data={notifications} loading={loading} emptyMessage="No notifications sent yet." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Send Notification / Reminder" maxWidth="540px">
        <form onSubmit={handleSend}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label-custom">Channel *</label>
              <select className="form-select-custom" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                <option value="WhatsApp">WhatsApp</option>
                <option value="SMS">SMS</option>
                <option value="Email">Email</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Recipient Name *</label>
              <input type="text" required className="form-control-custom" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Phone / Email *</label>
              <input type="text" required className="form-control-custom" value={form.recipientContact} onChange={(e) => setForm({ ...form, recipientContact: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Message *</label>
              <textarea required rows={3} placeholder="Reminder: Your appointment is scheduled for tomorrow at 10:00 AM." className="form-control-custom" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Schedule (optional)</label>
              <input type="datetime-local" className="form-control-custom" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Sending...' : 'Send Now'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default NotificationManagement;
