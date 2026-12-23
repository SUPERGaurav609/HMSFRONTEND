import { useState, useEffect, useMemo } from 'react';
import { nursingService, patientService, userService, bedService, departmentService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const WARD_TYPES = [
  'General Ward', 'ICU', 'HDU', 'CCU', 'NICU', 'Emergency',
  'Semi-Private', 'Private Deluxe', 'Post-Op Recovery', 'Maternity'
];

const NursingManagement = () => {
  const { toast } = useToast();
  const [notes, setNotes] = useState([]);
  const [patients, setPatients] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [beds, setBeds] = useState([]);
  const [roster, setRoster] = useState([]);
  const [activeAdmissions, setActiveAdmissions] = useState([]);
  const [activeView, setActiveView] = useState('care');
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [rosterForm, setRosterForm] = useState({ nurseId: '', department: '', shift: 'Morning', dutyDate: new Date().toISOString().slice(0, 10), ward: '', handoverNotes: '' });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [shiftFilter, setShiftFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewingNote, setViewingNote] = useState(null);
  const [viewingRoster, setViewingRoster] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    nurseId: '',
    nurseName: '',
    shift: 'Morning',
    wardBed: '',
    careNotes: '',
    careTask: '',
    taskStatus: 'Pending',
    medicationGiven: '',
    handoverNotes: '',
    vitals: { bp: '', temp: '', pulse: '', spo2: '', respiratoryRate: '', weight: '' }
  });

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [nRes, pRes, uRes, rRes, admRes, deptRes, bedRes] = await Promise.all([
          nursingService.getNotes({ shift: shiftFilter }),
          patientService.getPatients({ limit: 100 }),
          userService.getUsers({ role: 'nurse', status: 'active', limit: 100 }),
          nursingService.getDutyRoster({ shift: shiftFilter }),
          bedService.getActiveAdmissions(),
          departmentService.getDepartments({ limit: 100 }),
          bedService.getBeds({ limit: 200 })
        ]);
        if (!active) return;
        setNotes(nRes.data?.notes || []);
        setPatients(pRes.data?.patients || []);
        setNurses(uRes.data?.users || []);
        setRoster(rRes.data?.roster || []);
        setActiveAdmissions(admRes.data?.admissions || []);
        setDepartments(deptRes.data?.departments || []);
        setBeds(bedRes.data?.beds || []);
      } catch {
        if (active) toast.error('Failed to load nursing notes.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [shiftFilter, refreshKey, toast]);

  const hospitalBedWards = useMemo(
    () => [...new Set(beds.map((b) => b.wardType).filter(Boolean))],
    [beds]
  );

  const rosterWardOptions = useMemo(() => {
    if (rosterForm.department) {
      const deptWards = [
        ...new Set(
          beds
            .filter((b) => (b.department?._id || b.department) === rosterForm.department)
            .map((b) => b.wardType)
            .filter(Boolean)
        )
      ];
      if (deptWards.length > 0) return deptWards;
    }
    return hospitalBedWards.length > 0 ? hospitalBedWards : WARD_TYPES;
  }, [beds, hospitalBedWards, rosterForm.department]);

  const refreshData = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.patientId) {
      toast.error('Please select a patient.');
      return;
    }
    if (!form.nurseId && form.nurseName.trim().length < 2) {
      toast.error('Please select a nurse.');
      return;
    }
    if (form.careNotes.trim().length < 3) {
      toast.error('Care notes must be at least 3 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await nursingService.createNote(form);
      toast.success('Nursing note recorded.');
      setIsAddOpen(false);
      setForm({
        patientId: '',
        nurseId: '',
        nurseName: '',
        shift: 'Morning',
        wardBed: '',
        careNotes: '',
        careTask: '',
        taskStatus: 'Pending',
        medicationGiven: '',
        handoverNotes: '',
        vitals: { bp: '', temp: '', pulse: '', spo2: '', respiratoryRate: '', weight: '' }
      });
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await nursingService.deleteNote(id);
      toast.success('Note deleted.');
      refreshData();
    } catch {
      toast.error('Failed to delete note.');
    }
  };

  const handleOpenRosterModal = () => {
    const defaultDept = departments.length === 1 ? departments[0]._id : '';
    const defaultWards = defaultDept
      ? [...new Set(beds.filter((b) => (b.department?._id || b.department) === defaultDept).map((b) => b.wardType).filter(Boolean))]
      : hospitalBedWards;
    const initialWard = (defaultWards.length > 0 ? defaultWards : hospitalBedWards.length > 0 ? hospitalBedWards : WARD_TYPES)[0] || 'General Ward';
    setRosterForm({
      nurseId: '',
      department: defaultDept,
      shift: 'Morning',
      dutyDate: new Date().toISOString().slice(0, 10),
      ward: initialWard,
      handoverNotes: ''
    });
    setIsRosterOpen(true);
  };

  const handleCreateRoster = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!rosterForm.nurseId) {
      toast.error('Please select a nurse.');
      return;
    }
    if (!rosterForm.ward) {
      toast.error('Please select a ward.');
      return;
    }
    setSubmitting(true);
    try {
      await nursingService.createDutyRoster({
        ...rosterForm,
        department: rosterForm.department || undefined
      });
      toast.success('Duty roster added.');
      setIsRosterOpen(false);
      setRosterForm({ nurseId: '', department: '', shift: 'Morning', dutyDate: new Date().toISOString().slice(0, 10), ward: hospitalBedWards[0] || 'General Ward', handoverNotes: '' });
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add duty roster.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoster = async (id) => {
    try {
      await nursingService.deleteDutyRoster(id);
      toast.success('Duty roster deleted.');
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete roster.');
    }
  };

  const handleRosterStatus = async (rosterEntry, status) => {
    try {
      await nursingService.updateDutyRoster(rosterEntry._id, { status });
      toast.success(`Roster status updated to ${status}.`);
      refreshData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update roster status.');
    }
  };

  const columns = [
    { header: 'Patient', render: (n) => <strong>{n.patient?.name || 'Patient'}</strong> },
    { header: 'Nurse', render: (n) => <span>{n.nurseName}</span> },
    { header: 'Shift', render: (n) => <span className="badge bg-info text-dark">{n.shift}</span> },
    { header: 'Ward / Bed', render: (n) => <span>{n.wardBed || '—'}</span> },
    { header: 'Vitals', render: (n) => <span>{n.vitals?.bp ? `BP ${n.vitals.bp}` : '—'}{n.vitals?.spo2 ? ` • SpO₂ ${n.vitals.spo2}` : ''}</span> },
    { header: 'Care Task', render: (n) => <span>{n.careTask || '—'}{n.taskStatus ? ` (${n.taskStatus})` : ''}</span> },
    { header: 'Care Notes', render: (n) => <span>{n.careNotes}</span> },
    {
      header: 'Actions',
      align: 'right',
      render: (n) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingNote(n)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(n._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Nursing & Ward Care"
        subtitle="Patient care notes, shift duty rosters, and bedside nursing logs"
        actionButton={
          <div className="d-flex gap-2">
            <button onClick={handleOpenRosterModal} className="btn-secondary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Add Duty Roster</button>
            <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Add Nursing Note</button>
          </div>
        }
      />
      <div className="d-flex gap-2 mb-3">
        <button type="button" className={activeView === 'care' ? 'btn-primary-custom' : 'btn-secondary-custom'} onClick={() => setActiveView('care')}>Care Records</button>
        <button type="button" className={activeView === 'roster' ? 'btn-primary-custom' : 'btn-secondary-custom'} onClick={() => setActiveView('roster')}>Duty Roster</button>
      </div>
      <GlassCard>
        <div className="mb-3" style={{ maxWidth: 260 }}>
          <select value={shiftFilter} onChange={(e) => { setLoading(true); setShiftFilter(e.target.value); }} className="form-select-custom">
            <option value="All">Shift: All</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>
        </div>
        {activeView === 'care' ? (
          <DataTable columns={columns} data={notes} loading={loading} emptyMessage="No nursing notes found." />
        ) : (
          <DataTable
            columns={[
              { header: 'Nurse', render: (r) => <strong>{r.nurseName || r.nurse?.name}</strong> },
              { header: 'Date', render: (r) => new Date(r.dutyDate).toLocaleDateString('en-IN') },
              { header: 'Shift', render: (r) => r.shift },
              { header: 'Department', render: (r) => r.department?.name || 'All Departments' },
              { header: 'Ward', render: (r) => r.ward || '—' },
              {
                header: 'Status',
                render: (r) => (
                  <select
                    value={r.status}
                    onChange={(event) => handleRosterStatus(r, event.target.value)}
                    className="form-select form-select-sm"
                    disabled={r.status === 'Completed' || r.status === 'Absent' || r.status === 'Leave'}
                    style={{ minWidth: 115 }}
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Leave">Leave</option>
                    <option value="Completed">Completed</option>
                  </select>
                )
              },
              {
                header: 'Actions',
                align: 'right',
                render: (r) => (
                  <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
                    <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingRoster(r)} />
                    <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDeleteRoster(r._id)} />
                  </div>
                )
              }
            ]}
            data={roster}
            loading={loading}
            emptyMessage="No duty roster entries found."
          />
        )}
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Nursing Care Note" maxWidth="520px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Patient *</label>
              <SearchableSelect required value={form.patientId} onChange={(e) => {
                const pid = e.target.value;
                const pat = patients.find((p) => p.user?._id === pid);
                const adm = activeAdmissions.find(
                  (a) =>
                    (a.patient?._id || a.patient) === pid ||
                    (pat?.user?.name && a.patientName?.toLowerCase() === pat.user.name.toLowerCase())
                );
                const autoWardBed = adm
                  ? [adm.bed?.wardType, adm.bed?.roomNumber ? `Room ${adm.bed.roomNumber}` : '', adm.bedNumber || adm.bed?.bedNumber]
                      .filter(Boolean)
                      .join(' - ')
                  : '';
                setForm({ ...form, patientId: pid, wardBed: autoWardBed });
              }}
                placeholder="Select patient"
                options={patients.map((p) => ({ value: p.user?._id, label: p.user?.name })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No patient found" />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Nurse *</label>
              <SearchableSelect
                required
                value={form.nurseId}
                onChange={(e) => {
                  const nid = e.target.value;
                  const selectedNurse = nurses.find((n) => n._id === nid);
                  setForm({ ...form, nurseId: nid, nurseName: selectedNurse?.name || '' });
                }}
                placeholder="Select nurse"
                options={nurses.map((nurse) => ({ value: nurse._id, label: nurse.name }))}
                getOptionValue={(option) => option.value}
                getOptionLabel={(option) => option.label}
                emptyText="No active nursing staff found"
              />
            </div>
            <div className="col-md-3">
              <label className="form-label-custom">Shift</label>
              <select className="form-select-custom" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label-custom">Ward/Bed</label>
              <input type="text" placeholder="ICU-101" className="form-control-custom" value={form.wardBed} onChange={(e) => setForm({ ...form, wardBed: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Care Notes *</label>
              <textarea required rows={2} className="form-control-custom" value={form.careNotes} onChange={(e) => setForm({ ...form, careNotes: e.target.value })} />
            </div>
            <div className="col-12"><strong style={{ fontSize: '0.78rem', color: '#334155' }}>Vitals</strong></div>
            {[
              ['bp', 'Blood Pressure'],
              ['temp', 'Temperature'],
              ['pulse', 'Pulse'],
              ['spo2', 'SpO2'],
              ['respiratoryRate', 'Respiratory Rate'],
              ['weight', 'Weight']
            ].map(([key, label]) => (
              <div className="col-md-4" key={key}>
                <label className="form-label-custom">{label}</label>
                <input
                  type="text"
                  className="form-control-custom"
                  value={form.vitals[key]}
                  onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, [key]: e.target.value } })}
                />
              </div>
            ))}
            <div className="col-md-8">
              <label className="form-label-custom">Care Task</label>
              <input type="text" maxLength={300} className="form-control-custom" value={form.careTask} onChange={(e) => setForm({ ...form, careTask: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Task Status</label>
              <select className="form-select-custom" value={form.taskStatus} onChange={(e) => setForm({ ...form, taskStatus: e.target.value })}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label-custom">Medication Given</label>
              <input type="text" maxLength={300} className="form-control-custom" value={form.medicationGiven} onChange={(e) => setForm({ ...form, medicationGiven: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Shift Handover Notes</label>
              <textarea rows={2} maxLength={1000} className="form-control-custom" value={form.handoverNotes} onChange={(e) => setForm({ ...form, handoverNotes: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Note'}</button>
          </div>
        </form>
      </Modal>
      <Modal isOpen={isRosterOpen} onClose={() => setIsRosterOpen(false)} title="Add Nursing Duty Roster" maxWidth="520px">
        <form onSubmit={handleCreateRoster}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Nurse *</label>
              <SearchableSelect
                required
                value={rosterForm.nurseId}
                onChange={(e) => setRosterForm({ ...rosterForm, nurseId: e.target.value })}
                placeholder="Select nurse"
                options={nurses.map((nurse) => ({ value: nurse._id, label: nurse.name }))}
                getOptionValue={(option) => option.value}
                getOptionLabel={(option) => option.label}
                emptyText="No nursing staff found"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Duty Date *</label>
              <input type="date" required className="form-control-custom" value={rosterForm.dutyDate} onChange={(e) => setRosterForm({ ...rosterForm, dutyDate: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Shift *</label>
              <select required className="form-select-custom" value={rosterForm.shift} onChange={(e) => setRosterForm({ ...rosterForm, shift: e.target.value })}>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Department</label>
              <select
                className="form-select-custom"
                value={rosterForm.department}
                onChange={(e) => {
                  const deptId = e.target.value;
                  const deptWards = deptId
                    ? [...new Set(beds.filter((b) => (b.department?._id || b.department) === deptId).map((b) => b.wardType).filter(Boolean))]
                    : [];
                  const nextOptions = deptWards.length > 0 ? deptWards : (hospitalBedWards.length > 0 ? hospitalBedWards : WARD_TYPES);
                  const nextWard = nextOptions.includes(rosterForm.ward) ? rosterForm.ward : (nextOptions[0] || '');
                  setRosterForm({ ...rosterForm, department: deptId, ward: nextWard });
                }}
              >
                <option value="">All Departments (Ward-wide)</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name} ({dept.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Ward *</label>
              <select required className="form-select-custom" value={rosterForm.ward} onChange={(e) => setRosterForm({ ...rosterForm, ward: e.target.value })}>
                <option value="">Select ward</option>
                {rosterWardOptions.map((ward) => <option key={ward} value={ward}>{ward}</option>)}
              </select>
              <small className="text-secondary">
                {hospitalBedWards.length > 0
                  ? 'Showing wards configured in your hospital beds.'
                  : 'No beds created yet — showing standard ward types.'}
              </small>
            </div>
            <div className="col-12">
              <label className="form-label-custom">Handover Notes</label>
              <textarea rows={2} maxLength={1000} className="form-control-custom" value={rosterForm.handoverNotes} onChange={(e) => setRosterForm({ ...rosterForm, handoverNotes: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsRosterOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Adding...' : 'Add Roster'}</button>
          </div>
        </form>
      </Modal>

      {/* View Nursing Care Record Modal */}
      <Modal
        isOpen={Boolean(viewingNote)}
        onClose={() => setViewingNote(null)}
        title="Nursing Care Record Details"
        maxWidth="560px"
      >
        {viewingNote && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Patient</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingNote.patient?.name || 'Patient'}</div>
                {viewingNote.patient?.phone && (
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{viewingNote.patient.phone}</div>
                )}
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Attending Nurse</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingNote.nurseName || viewingNote.nurse?.name || '—'}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Shift: <strong>{viewingNote.shift || '—'}</strong>
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Ward / Bed</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>{viewingNote.wardBed || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Recorded On</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>
                  {viewingNote.createdAt ? new Date(viewingNote.createdAt).toLocaleString('en-IN') : '—'}
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                Recorded Vitals
              </div>
              <div className="row g-2">
                {[
                  ['Blood Pressure', viewingNote.vitals?.bp],
                  ['Temperature', viewingNote.vitals?.temp],
                  ['Pulse', viewingNote.vitals?.pulse],
                  ['SpO₂', viewingNote.vitals?.spo2],
                  ['Resp. Rate', viewingNote.vitals?.respiratoryRate],
                  ['Weight', viewingNote.vitals?.weight]
                ].map(([label, val]) => (
                  <div className="col-4" key={label}>
                    <div className="p-2 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{label}</div>
                      <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.86rem' }}>{val || '—'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="row g-2">
              <div className="col-8">
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Care Task</div>
                <div style={{ fontWeight: 600, color: '#1E293B' }}>{viewingNote.careTask || '—'}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Task Status</div>
                <span className="badge bg-info text-dark">{viewingNote.taskStatus || 'Pending'}</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Medication Given</div>
              <div style={{ color: '#1E293B' }}>{viewingNote.medicationGiven || '—'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Care Notes</div>
              <div className="p-2 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', color: '#1E293B', whiteSpace: 'pre-wrap' }}>
                {viewingNote.careNotes || '—'}
              </div>
            </div>

            {viewingNote.handoverNotes && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Shift Handover Notes</div>
                <div className="p-2 rounded-2" style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', color: '#78350F', whiteSpace: 'pre-wrap' }}>
                  {viewingNote.handoverNotes}
                </div>
              </div>
            )}

            <div className="d-flex justify-content-end pt-2">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingNote(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* View Duty Roster Modal */}
      <Modal
        isOpen={Boolean(viewingRoster)}
        onClose={() => setViewingRoster(null)}
        title="Nursing Duty Roster Details"
        maxWidth="500px"
      >
        {viewingRoster && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Nurse</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingRoster.nurseName || viewingRoster.nurse?.name || '—'}</div>
                {viewingRoster.nurse?.email && (
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{viewingRoster.nurse.email}</div>
                )}
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingRoster.status || 'Scheduled'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Duty Date</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>
                  {viewingRoster.dutyDate ? new Date(viewingRoster.dutyDate).toLocaleDateString('en-IN') : '—'}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Shift</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>{viewingRoster.shift || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Department</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>{viewingRoster.department?.name || 'All Departments'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Assigned Ward</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>{viewingRoster.ward || '—'}</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Handover Notes</div>
              <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', color: '#1E293B', whiteSpace: 'pre-wrap' }}>
                {viewingRoster.handoverNotes || 'No handover notes recorded.'}
              </div>
            </div>

            <div className="d-flex justify-content-end pt-2">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingRoster(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default NursingManagement;
