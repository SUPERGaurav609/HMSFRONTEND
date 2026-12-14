import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { nursingService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import SearchableSelect from '../../components/common/SearchableSelect';
import { IoAddOutline } from 'react-icons/io5';

const emptyForm = {
  patientId: '', nurseName: '', shift: 'Morning', wardBed: '', careNotes: '',
  careTask: '', taskStatus: 'Pending', medicationGiven: '', handoverNotes: '',
  vitals: { bp: '', temp: '', pulse: '', spo2: '', respiratoryRate: '', weight: '' }
};

const NurseCareRecords = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shiftFilter, setShiftFilter] = useState('All');
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({ ...emptyForm, nurseName: user?.name || '' });

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [recordsRes, patientsRes] = await Promise.all([
          nursingService.getNotes({ shift: shiftFilter, limit: 100 }),
          nursingService.getMyAssignments()
        ]);
        if (!active) return;
        setRecords(recordsRes.data?.notes || []);
        const assignedBeds = (patientsRes.data?.assignments || []).flatMap((assignment) =>
          (assignment.patients || []).map((bed) => ({ ...bed, assignedWard: assignment.ward }))
        );
        const uniqueBeds = [...new Map(assignedBeds.map((bed) => [bed.currentPatient?._id, bed])).values()];
        setPatients(uniqueBeds);
      } catch (err) {
        if (active) toast.error(err.response?.data?.message || 'Failed to load care records.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [shiftFilter, refreshKey, toast]);

  const refreshData = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const handleTaskStatus = async (record, taskStatus) => {
    try {
      await nursingService.updateNote(record._id, { taskStatus });
      toast.success(`Care task status updated to ${taskStatus}.`);
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update care task.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!form.patientId) return toast.error('Please select an admitted patient.');
    if (form.careNotes.trim().length < 3) return toast.error('Care notes must be at least 3 characters.');
    setSubmitting(true);
    try {
      await nursingService.createNote({ ...form, nurseName: form.nurseName || user?.name });
      toast.success('Nursing care record saved.');
      setOpen(false);
      setForm({ ...emptyForm, nurseName: user?.name || '' });
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save care record.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Patient', render: (record) => <strong>{record.patient?.name || 'Patient'}</strong> },
    { header: 'Ward / Bed', render: (record) => record.wardBed || '—' },
    { header: 'Shift', render: (record) => record.shift },
    { header: 'Vitals', render: (record) => (
      <span>
        {record.vitals?.bp ? `BP ${record.vitals.bp}` : ''}
        {record.vitals?.spo2 ? ` • SpO₂ ${record.vitals.spo2}` : ''}
      </span>
    ) },
    {
      header: 'Care Task',
      render: (record) => (
        <select
          value={record.taskStatus || 'Pending'}
          onChange={(event) => handleTaskStatus(record, event.target.value)}
          className="form-select form-select-sm"
          disabled={record.taskStatus === 'Completed'}
          style={{ minWidth: 125 }}
        >
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      )
    },
    { header: 'Care Notes', render: (record) => record.careNotes }
  ];

  return (
    <div>
      <PageHeader
        title="Care Records"
        subtitle="Document patient vitals, medication and nursing care"
        actionButton={
          <button type="button" onClick={() => setOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Add Care Record
          </button>
        }
      />
      <GlassCard>
        <div className="mb-3" style={{ maxWidth: 260 }}>
          <select value={shiftFilter} onChange={(event) => { setLoading(true); setShiftFilter(event.target.value); }} className="form-select-custom">
            <option value="All">Shift: All</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>
        </div>
        <DataTable columns={columns} data={records} loading={loading} emptyMessage="No nursing care records found." />
      </GlassCard>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add Nursing Care Record" maxWidth="680px">
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Admitted Patient *</label>
              {patients.length === 0 && (
                <p className="text-secondary small">
                  No patients are assigned to your ward today. Ask your admin to add your ward and shift in Nursing Management.
                </p>
              )}
              <SearchableSelect required value={form.patientId}
                placeholder="Select admitted patient"
                options={patients.map((bed) => ({
                  value: bed.currentPatient?._id,
                  label: `${bed.currentPatient?.name || bed.patientName || 'Unnamed Patient'} • ${bed.wardType} / ${bed.roomNumber || 'Room —'} / Bed ${bed.bedNumber}`
                })).filter((option) => option.value)}
                onChange={(event) => {
                  const selected = patients.find((bed) => bed.currentPatient?._id === event.target.value);
                  setForm({ ...form, patientId: event.target.value, wardBed: selected ? `${selected.wardType} / ${selected.roomNumber || 'Room —'} / Bed ${selected.bedNumber}` : '' });
                }}
                getOptionValue={(option) => option.value} getOptionLabel={(option) => option.label} emptyText="No assigned admitted patient found" />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Ward / Bed</label>
              <input type="text" className="form-control-custom" value={form.wardBed} onChange={(event) => setForm({ ...form, wardBed: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Shift</label>
              <select className="form-select-custom" value={form.shift} onChange={(event) => setForm({ ...form, shift: event.target.value })}>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Task Status</label>
              <select className="form-select-custom" value={form.taskStatus} onChange={(event) => setForm({ ...form, taskStatus: event.target.value })}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="col-12"><strong style={{ fontSize: '0.78rem' }}>Vitals</strong></div>
            {[
              ['bp', 'Blood Pressure'], ['temp', 'Temperature'], ['pulse', 'Pulse'],
              ['spo2', 'SpO₂'], ['respiratoryRate', 'Respiratory Rate'], ['weight', 'Weight']
            ].map(([key, label]) => (
              <div className="col-md-4" key={key}>
                <label className="form-label-custom">{label}</label>
                <input type="text" className="form-control-custom" value={form.vitals[key]}
                  onChange={(event) => setForm({ ...form, vitals: { ...form.vitals, [key]: event.target.value } })} />
              </div>
            ))}
            <div className="col-md-6">
              <label className="form-label-custom">Care Task</label>
              <input type="text" className="form-control-custom" value={form.careTask} onChange={(event) => setForm({ ...form, careTask: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Medication Given</label>
              <input type="text" className="form-control-custom" value={form.medicationGiven} onChange={(event) => setForm({ ...form, medicationGiven: event.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Care Notes *</label>
              <textarea required rows={3} className="form-control-custom" value={form.careNotes} onChange={(event) => setForm({ ...form, careNotes: event.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Shift Handover Notes</label>
              <textarea rows={2} className="form-control-custom" value={form.handoverNotes} onChange={(event) => setForm({ ...form, handoverNotes: event.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Care Record'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default NurseCareRecords;
