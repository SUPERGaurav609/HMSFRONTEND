import React, { useState, useEffect } from 'react';
import { bloodBankService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline } from 'react-icons/io5';
import {
  handlePhoneInput,
  isValidOptionalPhone,
  PHONE_PLACEHOLDER,
  PHONE_PATTERN,
  PHONE_TITLE,
  PHONE_ERROR_MSG
} from '../../utils/phoneValidation';

const BloodBankManagement = () => {
  const { toast } = useToast();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupFilter, setGroupFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ donorName: '', donorPhone: '', bloodGroup: 'O+', units: 1, expiryDate: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await bloodBankService.getUnits({ bloodGroup: groupFilter });
      setUnits(res.data?.units || []);
    } catch {
      toast.error('Failed to load blood bank inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [groupFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.donorName.trim() || form.donorName.trim().length < 2) {
      toast.error('Enter a valid donor name.');
      return;
    }
    if (!Number.isInteger(Number(form.units)) || Number(form.units) < 1) {
      toast.error('Units must be a positive whole number.');
      return;
    }
    if (!form.expiryDate || new Date(form.expiryDate) <= new Date()) {
      toast.error('Expiry date must be in the future.');
      return;
    }
    setSubmitting(true);
    try {
      await bloodBankService.createUnit(form);
      toast.success('Blood unit added.');
      setIsAddOpen(false);
      setForm({ donorName: '', donorPhone: '', bloodGroup: 'O+', units: 1, expiryDate: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add blood unit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssue = async (id) => {
    try {
      await bloodBankService.updateUnit(id, { status: 'Issued' });
      toast.success('Blood unit issued.');
      fetchData();
    } catch {
      toast.error('Failed to update blood unit.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await bloodBankService.deleteUnit(id);
      toast.success('Blood unit removed.');
      fetchData();
    } catch {
      toast.error('Failed to delete blood unit.');
    }
  };

  const columns = [
    { header: 'Bag #', render: (u) => <strong style={{ fontFamily: 'monospace' }}>{u.bagNumber}</strong> },
    { header: 'Donor', render: (u) => <strong>{u.donorName}</strong> },
    { header: 'Group', render: (u) => <span className="badge bg-danger">{u.bloodGroup}</span> },
    { header: 'Units', render: (u) => <span>{u.units}</span> },
    { header: 'Expiry', render: (u) => <span>{new Date(u.expiryDate).toLocaleDateString()}</span> },
    { header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {u.status === 'Available' && <button className="btn btn-sm btn-primary" onClick={() => handleIssue(u._id)}>Issue</button>}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(u._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Blood Bank Management"
        subtitle="Manage blood donors, blood group stock, collection bags, and unit issuance"
        actionButton={<button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Add Blood Unit</button>}
      />
      <GlassCard>
        <div className="mb-3" style={{ maxWidth: 260 }}>
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="form-select-custom">
            <option value="All">Blood Group: All</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <DataTable columns={columns} data={units} loading={loading} emptyMessage="No blood units in stock." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Blood Unit" maxWidth="520px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Donor Name *</label>
              <input type="text" required className="form-control-custom" value={form.donorName} onChange={(e) => setForm({ ...form, donorName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Donor Phone</label>
              <input
                type="tel"
                maxLength={10}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                placeholder={PHONE_PLACEHOLDER}
                className="form-control-custom"
                value={form.donorPhone}
                onChange={(e) => setForm({ ...form, donorPhone: handlePhoneInput(e.target.value) })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Blood Group *</label>
              <select className="form-select-custom" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Units *</label>
              <input type="number" required min="1" max="50" className="form-control-custom" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Expiry Date *</label>
              <input type="date" required min={new Date().toISOString().split('T')[0]} className="form-control-custom" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Unit'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default BloodBankManagement;
