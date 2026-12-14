import React, { useState, useEffect } from 'react';
import { emergencyService, doctorService, patientService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const EmergencyManagement = () => {
  const { toast } = useToast();
  const [cases, setCases] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [triageFilter, setTriageFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    patientName: '',
    patientPhone: '',
    age: '',
    gender: 'Male',
    triageLevel: 'Urgent',
    chiefComplaint: '',
    assignedDoctor: '',
    vitals: { bp: '', pulse: '', spo2: '', temp: '' }
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [erRes, docRes, patRes] = await Promise.all([
        emergencyService.getCases({ triageLevel: triageFilter, search }),
        doctorService.getDoctors(),
        patientService.getPatients({ limit: 200 })
      ]);
      setCases(erRes.data?.cases || []);
      setDoctors(docRes.data?.doctors || []);
      setPatients(patRes.data?.patients || []);
    } catch (err) {
      toast.error('Failed to load emergency cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [triageFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await emergencyService.createCase(form);
      toast.success('Emergency case registered.');
      setIsAddOpen(false);
      setForm({
        patientId: '',
    patientName: '',
        patientPhone: '',
        age: '',
        gender: 'Male',
        triageLevel: 'Urgent',
        chiefComplaint: '',
        assignedDoctor: '',
        vitals: { bp: '', pulse: '', spo2: '', temp: '' }
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register ER case.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await emergencyService.updateCase(id, { status });
      toast.success(`Case marked as ${status}.`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await emergencyService.deleteCase(id);
      toast.success('Emergency case removed.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete case.');
    }
  };

  const columns = [
    { header: 'Case #', render: (c) => <strong style={{ fontFamily: 'monospace' }}>{c.caseNumber}</strong> },
    {
      header: 'Patient',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 700 }}>{c.patientName}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{c.gender} {c.age ? `• ${c.age} yrs` : ''}</div>
        </div>
      )
    },
    { header: 'Triage', render: (c) => <StatusBadge status={c.triageLevel} /> },
    { header: 'Chief Complaint', render: (c) => <span>{c.chiefComplaint}</span> },
    { header: 'Assigned Doctor', render: (c) => <span>{c.assignedDoctor?.name || 'Unassigned'}</span> },
    { header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {c.status === 'Waiting' && (
            <button className="btn btn-sm btn-warning" onClick={() => handleStatusChange(c._id, 'In Treatment')}>
              Treat
            </button>
          )}
          {c.status === 'In Treatment' && (
            <button className="btn btn-sm btn-success" onClick={() => handleStatusChange(c._id, 'Discharged')}>
              Discharge
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(c._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Emergency & Triage Management"
        subtitle="Real-time ER registration, triage prioritization, and critical care tracking"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Register ER Case
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search case #, patient, or complaint..."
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
            <select value={triageFilter} onChange={(e) => setTriageFilter(e.target.value)} className="form-select-custom">
              <option value="All">Triage: All Levels</option>
              <option value="Critical">Critical</option>
              <option value="Urgent">Urgent</option>
              <option value="Moderate">Moderate</option>
              <option value="Minor">Minor</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={cases} loading={loading} emptyMessage="No emergency cases found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register Emergency Case" maxWidth="600px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Search & Select Patient *</label>
              <input
                type="text"
                placeholder="Search patient name or phone..."
                className="form-control-custom mb-2"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
              <select
                required
                className="form-select-custom"
                value={form.patientId}
                onChange={(e) => {
                  const selected = patients.find((p) => p.user?._id === e.target.value);
                  setForm({
                    ...form,
                    patientId: e.target.value,
                    patientName: selected?.user?.name || '',
                    patientPhone: selected?.user?.phone || '',
                    gender: selected?.profile?.gender || 'Male'
                  });
                }}
              >
                <option value="">-- Select Registered Patient --</option>
                {patients
                  .filter((p) =>
                    !patientSearch.trim() ||
                    p.user?.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
                    p.user?.phone?.includes(patientSearch)
                  )
                  .map((p) => (
                    <option key={p.user?._id} value={p.user?._id}>
                      {p.user?.name} {p.user?.phone ? `(${p.user.phone})` : ''}
                    </option>
                  ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Phone (Auto-filled)</label>
              <input type="text" readOnly className="form-control-custom bg-light" value={form.patientPhone} placeholder="Auto-filled from patient" />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Triage Level *</label>
              <select className="form-select-custom" value={form.triageLevel} onChange={(e) => setForm({ ...form, triageLevel: e.target.value })}>
                <option value="Critical">Critical</option>
                <option value="Urgent">Urgent</option>
                <option value="Moderate">Moderate</option>
                <option value="Minor">Minor</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Age</label>
              <input type="number" className="form-control-custom" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Assigned Doctor</label>
              <SearchableSelect value={form.assignedDoctor} onChange={(e) => setForm({ ...form, assignedDoctor: e.target.value })}
                placeholder="Select doctor"
                options={doctors.map((d) => ({ value: d.user?._id, label: `Dr. ${d.user?.name || d.name}` })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No doctor found" />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Chief Complaint *</label>
              <textarea required rows={2} className="form-control-custom" value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Registering...' : 'Register Case'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default EmergencyManagement;
