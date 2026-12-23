import React, { useState, useEffect } from 'react';
import { bloodBankService, patientService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import SearchableSelect from '../../components/common/SearchableSelect';
import { IoSearchOutline } from 'react-icons/io5';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENT_TYPES = [
  'Whole Blood',
  'Packed RBC (PRBC)',
  'Fresh Frozen Plasma (FFP)',
  'Platelets (RDP)',
  'Single Donor Platelets (SDP)'
];

const DoctorBloodBank = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [units, setUnits] = useState([]);
  const [summary, setSummary] = useState({ byGroup: {}, totalAvailableUnits: 0 });
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [groupFilter, setGroupFilter] = useState('All');
  const [componentFilter, setComponentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [reserveUnit, setReserveUnit] = useState(null);
  const [reserveForm, setReserveForm] = useState({ issuedToPatientId: '', crossMatchStatus: 'Not Done', issueNotes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [viewingUnit, setViewingUnit] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bloodRes, patRes] = await Promise.all([
        bloodBankService.getUnits({
          bloodGroup: groupFilter,
          componentType: componentFilter,
          status: statusFilter,
          search: search.trim() || undefined
        }),
        patientService.getPatients({ limit: 100 })
      ]);
      setUnits(bloodRes.data?.units || []);
      if (bloodRes.data?.summary) setSummary(bloodRes.data.summary);
      setPatients(patRes.data?.patients || []);
    } catch {
      toast.error('Failed to load hospital blood bank stock.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [groupFilter, componentFilter, statusFilter]);

  const openReserveModal = (unit) => {
    setReserveUnit(unit);
    setReserveForm({ issuedToPatientId: '', crossMatchStatus: 'Not Done', issueNotes: '' });
  };

  const handleConfirmReserve = async (e) => {
    e.preventDefault();
    if (!reserveUnit || submitting) return;
    if (!reserveForm.issuedToPatientId) {
      toast.error('Please select the patient to reserve this blood bag for.');
      return;
    }
    setSubmitting(true);
    try {
      await bloodBankService.updateUnit(reserveUnit._id, {
        status: 'Reserved',
        issuedToPatientId: reserveForm.issuedToPatientId,
        crossMatchStatus: reserveForm.crossMatchStatus,
        issueNotes: reserveForm.issueNotes
      });
      toast.success(`Bag ${reserveUnit.bagNumber} reserved for your patient.`);
      setReserveUnit(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reserve blood bag.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async (unit) => {
    try {
      await bloodBankService.updateUnit(unit._id, { status: 'Available' });
      toast.success(`Reservation for ${unit.bagNumber} released.`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not release reservation.');
    }
  };

  const userId = user?._id || user?.id;

  const columns = [
    { header: 'Bag #', render: (u) => <strong style={{ fontFamily: 'monospace' }}>{u.bagNumber}</strong> },
    {
      header: 'Blood Group & Component',
      render: (u) => (
        <div>
          <span className="badge bg-danger me-1">{u.bloodGroup}</span>
          <strong>{u.componentType || 'Whole Blood'}</strong>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{u.volumeMl || 350} ml • {u.units} unit(s)</div>
        </div>
      )
    },
    {
      header: 'Screening & Expiry',
      render: (u) => (
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: u.screeningStatus === 'Reactive / Discarded' ? '#DC2626' : '#059669' }}>
            {u.screeningStatus || 'Screened Safe'}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
            Exp: {u.expiryDate ? new Date(u.expiryDate).toLocaleDateString('en-IN') : '—'}
          </div>
        </div>
      )
    },
    {
      header: 'Status & Patient',
      render: (u) => (
        <div>
          <StatusBadge status={u.status} />
          {(u.issuedToPatientName || u.issuedToPatient?.name) && (
            <div style={{ fontSize: '0.74rem', color: '#334155', marginTop: '2px' }}>
              Patient: <strong>{u.issuedToPatientName || u.issuedToPatient?.name}</strong>
            </div>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (u) => {
        const isMyReserve = u.status === 'Reserved' && (u.requestedByDoctor?._id === userId || u.requestedByDoctor === userId);
        return (
          <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
            <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingUnit(u)} />
            {u.status === 'Available' && u.screeningStatus !== 'Reactive / Discarded' && (
              <button className="btn btn-sm btn-primary" onClick={() => openReserveModal(u)}>
                Reserve for Patient
              </button>
            )}
            {isMyReserve && (
              <button className="btn btn-sm btn-light border" onClick={() => handleRelease(u)}>
                Release
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div>
      <PageHeader
        title="Hospital Blood Bank Stock"
        subtitle={`Check live blood unit availability and reserve bags for surgery or inpatient transfusions (${summary.totalAvailableUnits || 0} available units)`}
      />

      <div className="row g-2 mb-3">
        {BLOOD_GROUPS.map((grp) => {
          const count = summary.byGroup?.[grp] || 0;
          const active = groupFilter === grp;
          return (
            <div className="col-6 col-sm-3 col-xl" key={grp}>
              <button
                type="button"
                onClick={() => setGroupFilter(active ? 'All' : grp)}
                className="w-100 text-start p-2.5"
                style={{
                  backgroundColor: active ? '#FEF2F2' : '#FFFFFF',
                  border: active ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <span className="badge bg-danger">{grp}</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: count > 0 ? '#0F172A' : '#94A3B8' }}>
                    {count}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '4px' }}>
                  {count} Units Ready
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <GlassCard>
        <div className="row g-2 align-items-center mb-3">
          <div className="col-12 col-md-4">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search bag # or patient..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="button" onClick={fetchData} className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select value={componentFilter} onChange={(e) => setComponentFilter(e.target.value)} className="form-select-custom">
              <option value="All">Component: All</option>
              {COMPONENT_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="form-select-custom">
              <option value="All">Group: All</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-3">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
              <option value="All">Status: All</option>
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
              <option value="Issued">Issued</option>
            </select>
          </div>
        </div>
        <DataTable columns={columns} data={units} loading={loading} emptyMessage="No blood units match your filter." />
      </GlassCard>

      <Modal
        isOpen={Boolean(reserveUnit)}
        onClose={() => setReserveUnit(null)}
        title={`Reserve Blood Bag • ${reserveUnit?.bagNumber || ''}`}
        maxWidth="520px"
      >
        {reserveUnit && (
          <form onSubmit={handleConfirmReserve}>
            <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', fontSize: '0.82rem' }}>
              <strong>{reserveUnit.bagNumber}</strong> • <span className="badge bg-danger">{reserveUnit.bloodGroup}</span> {reserveUnit.componentType} ({reserveUnit.units} unit)
            </div>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label-custom">Patient *</label>
                <SearchableSelect
                  required
                  value={reserveForm.issuedToPatientId}
                  onChange={(e) => setReserveForm({ ...reserveForm, issuedToPatientId: e.target.value })}
                  placeholder="Select patient"
                  options={patients.map((p) => ({ value: p.user?._id, label: p.user?.name })).filter((o) => o.value)}
                  getOptionValue={(o) => o.value}
                  getOptionLabel={(o) => o.label}
                  emptyText="No patient found"
                />
              </div>
              <div className="col-12">
                <label className="form-label-custom">Cross-Match Status</label>
                <select
                  className="form-select-custom"
                  value={reserveForm.crossMatchStatus}
                  onChange={(e) => setReserveForm({ ...reserveForm, crossMatchStatus: e.target.value })}
                >
                  <option value="Not Done">Not Done (Pending Blood Bank Check)</option>
                  <option value="Compatible">Compatible</option>
                </select>
              </div>
              <div className="col-12">
                <label className="form-label-custom">Clinical / OT Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Hold for OT-1 surgery at 5:00 PM"
                  className="form-control-custom"
                  value={reserveForm.issueNotes}
                  onChange={(e) => setReserveForm({ ...reserveForm, issueNotes: e.target.value })}
                />
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" disabled={submitting} onClick={() => setReserveUnit(null)} className="btn-secondary-custom">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Reserving...' : 'Confirm Reserve'}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(viewingUnit)}
        onClose={() => setViewingUnit(null)}
        title={`Blood Bag Info: ${viewingUnit?.bagNumber || ''}`}
        maxWidth="500px"
      >
        {viewingUnit && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Blood Group & Component</div>
                <div><span className="badge bg-danger me-1">{viewingUnit.bloodGroup}</span><strong>{viewingUnit.componentType}</strong></div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingUnit.status} />
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Screening & Volume</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.screeningStatus} • {viewingUnit.volumeMl || 350} ml</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Processing Fee</div>
                <div style={{ fontWeight: 800, color: '#0F766E' }}>₹{Number(viewingUnit.price ?? 1500).toLocaleString('en-IN')}/unit</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Patient</div>
                <div style={{ fontWeight: 700 }}>{viewingUnit.issuedToPatientName || viewingUnit.issuedToPatient?.name || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Cross-Match</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.crossMatchStatus || 'Not Done'}</div>
              </div>
            </div>
            <div className="d-flex justify-content-end">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingUnit(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorBloodBank;
