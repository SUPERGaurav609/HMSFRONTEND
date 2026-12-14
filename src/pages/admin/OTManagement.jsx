import React, { useState, useEffect } from 'react';
import { otService, patientService, doctorService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const OTManagement = () => {
  const { toast } = useToast();
  const [surgeries, setSurgeries] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    surgeryName: '',
    otRoom: 'OT-1',
    patientId: '',
    leadSurgeonId: '',
    anesthesiaType: 'General',
    scheduledDate: new Date().toISOString().split('T')[0],
    startTime: '09:00'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [otRes, patRes, docRes] = await Promise.all([
        otService.getSurgeries({ status: statusFilter, search }),
        patientService.getPatients({ limit: 100 }),
        doctorService.getDoctors()
      ]);
      setSurgeries(otRes.data?.surgeries || []);
      setPatients(patRes.data?.patients || []);
      setDoctors(docRes.data?.doctors || []);
    } catch (err) {
      toast.error('Failed to load OT schedules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await otService.createSurgery(form);
      toast.success('Surgery scheduled in Operation Theater.');
      setIsAddOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule surgery.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await otService.updateSurgery(id, { status });
      toast.success(`Surgery marked as ${status}.`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update surgery status.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await otService.deleteSurgery(id);
      toast.success('Surgery schedule removed.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete surgery.');
    }
  };

  const columns = [
    { header: 'OT Code', render: (s) => <strong style={{ fontFamily: 'monospace' }}>{s.surgeryCode}</strong> },
    {
      header: 'Surgery & Room',
      render: (s) => (
        <div>
          <div style={{ fontWeight: 700 }}>{s.surgeryName}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{s.otRoom} • {s.anesthesiaType}</div>
        </div>
      )
    },
    { header: 'Patient', render: (s) => <span>{s.patient?.name || 'Patient'}</span> },
    { header: 'Lead Surgeon', render: (s) => <span>{s.leadSurgeon?.name || 'Surgeon'}</span> },
    {
      header: 'Schedule',
      render: (s) => (
        <span>{new Date(s.scheduledDate).toLocaleDateString()} ({s.startTime})</span>
      )
    },
    { header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {s.status === 'Scheduled' && (
            <button className="btn btn-sm btn-warning" onClick={() => handleStatusUpdate(s._id, 'In Progress')}>
              Start OT
            </button>
          )}
          {s.status === 'In Progress' && (
            <button className="btn btn-sm btn-success" onClick={() => handleStatusUpdate(s._id, 'Completed')}>
              Complete
            </button>
          )}
          {['Scheduled', 'In Progress'].includes(s.status) && (
            <button className="btn btn-sm btn-danger" onClick={() => handleStatusUpdate(s._id, 'Cancelled')}>
              Cancel
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(s._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Operation Theater (OT) Management"
        subtitle="Schedule surgeries, allocate OT suites, and track surgical procedures"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Schedule Surgery
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search surgery, code, or OT room..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="button" onClick={fetchData} className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
              <option value="All">Status: All</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={surgeries} loading={loading} emptyMessage="No surgeries scheduled." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Schedule OT Surgery" maxWidth="580px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-custom">Surgery / Procedure Name *</label>
              <input type="text" required className="form-control-custom" value={form.surgeryName} onChange={(e) => setForm({ ...form, surgeryName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">OT Room *</label>
              <input type="text" required className="form-control-custom" value={form.otRoom} onChange={(e) => setForm({ ...form, otRoom: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Patient *</label>
              <SearchableSelect required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                placeholder="Select patient"
                options={patients.map((p) => ({ value: p.user?._id, label: p.user?.name })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No patient found" />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Lead Surgeon *</label>
              <SearchableSelect required value={form.leadSurgeonId} onChange={(e) => setForm({ ...form, leadSurgeonId: e.target.value })}
                placeholder="Select surgeon"
                options={doctors.map((d) => ({ value: d.user?._id, label: `Dr. ${d.user?.name || d.name}` })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No surgeon found" />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Anesthesia</label>
              <select className="form-select-custom" value={form.anesthesiaType} onChange={(e) => setForm({ ...form, anesthesiaType: e.target.value })}>
                <option value="General">General</option>
                <option value="Local">Local</option>
                <option value="Spinal">Spinal</option>
                <option value="Epidural">Epidural</option>
                <option value="Sedation">Sedation</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Date *</label>
              <input type="date" required className="form-control-custom" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Start Time</label>
              <input type="time" className="form-control-custom" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Scheduling...' : 'Schedule Surgery'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default OTManagement;
