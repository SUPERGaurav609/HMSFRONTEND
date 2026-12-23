import React, { useState, useEffect } from 'react';
import { bloodBankService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoRefreshOutline, IoSearchOutline, IoWarningOutline } from 'react-icons/io5';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENT_TYPES = [
  'Whole Blood',
  'Packed RBC (PRBC)',
  'Fresh Frozen Plasma (FFP)',
  'Platelets (RDP)',
  'Single Donor Platelets (SDP)'
];

const getExpiryBadge = (expiryDate, status) => {
  if (!expiryDate) return <span>—</span>;
  const exp = new Date(expiryDate);
  const diffDays = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const dateLabel = exp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  if (status === 'Issued') {
    return <span style={{ color: '#64748B', fontSize: '0.82rem' }}>{dateLabel}</span>;
  }
  if (diffDays <= 0 || status === 'Expired') {
    return <span style={{ color: '#DC2626', fontWeight: 700, fontSize: '0.82rem' }}>{dateLabel} (Expired)</span>;
  }
  if (diffDays <= 7) {
    return <span style={{ color: '#D97706', fontWeight: 700, fontSize: '0.82rem' }}>{dateLabel} ({diffDays}d left)</span>;
  }
  return <span style={{ color: '#334155', fontSize: '0.82rem' }}>{dateLabel}</span>;
};

const StaffBloodBank = () => {
  const { toast } = useToast();
  const [units, setUnits] = useState([]);
  const [summary, setSummary] = useState({
    byGroup: {},
    totalAvailableUnits: 0,
    expiringSoonCount: 0,
    expiredCount: 0
  });
  const [loading, setLoading] = useState(true);

  const [groupFilter, setGroupFilter] = useState('All');
  const [componentFilter, setComponentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewingUnit, setViewingUnit] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await bloodBankService.getUnits({
        bloodGroup: groupFilter,
        componentType: componentFilter,
        status: statusFilter,
        search: search.trim() || undefined
      });
      setUnits(res.data?.units || []);
      if (res.data?.summary) {
        setSummary(res.data.summary);
      }
    } catch {
      toast.error('Failed to load hospital blood bank stock.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [groupFilter, componentFilter, statusFilter]);

  const columns = [
    { header: 'Bag #', render: (u) => <strong style={{ fontFamily: 'monospace' }}>{u.bagNumber}</strong> },
    {
      header: 'Blood Group & Component',
      render: (u) => (
        <div>
          <span className="badge bg-danger me-1">{u.bloodGroup}</span>
          <strong style={{ fontSize: '0.84rem', color: '#0F172A' }}>{u.componentType || 'Whole Blood'}</strong>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{u.volumeMl || 350} ml</div>
        </div>
      )
    },
    {
      header: 'Donor & Screening',
      render: (u) => (
        <div>
          <strong>{u.donorName || '—'}</strong>
          <div
            style={{
              fontSize: '0.74rem',
              color: u.screeningStatus === 'Reactive / Discarded' ? '#DC2626' : '#059669',
              fontWeight: 600
            }}
          >
            {u.screeningStatus || 'Screened Safe'}
          </div>
        </div>
      )
    },
    {
      header: 'Units & Fee',
      render: (u) => (
        <div>
          <strong>{u.units} unit(s)</strong>
          <div style={{ fontSize: '0.76rem', color: '#0F766E', fontWeight: 700 }}>
            ₹{Number(u.price ?? 1500).toLocaleString('en-IN')}/unit
          </div>
        </div>
      )
    },
    {
      header: 'Expiry',
      render: (u) => getExpiryBadge(u.expiryDate, u.status)
    },
    {
      header: 'Status & Allocation',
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
      render: (u) => (
        <div className="d-flex align-items-center justify-content-end" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingUnit(u)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Hospital Blood Bank Stock (View Only)"
        subtitle={`Live read-only view of all blood units available in your hospital (${summary.totalAvailableUnits || 0} available units)`}
        actionButton={
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="btn-secondary-custom d-flex align-items-center gap-1"
          >
            <IoRefreshOutline size={17} /> Refresh
          </button>
        }
      />

      {(summary.expiringSoonCount > 0 || summary.expiredCount > 0 || summary.discardedCount > 0) && (
        <div
          className="p-2.5 px-3 mb-3 d-flex align-items-center justify-content-between gap-2 flex-wrap"
          style={{
            backgroundColor: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '5px',
            fontSize: '0.84rem',
            color: '#92400E'
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <IoWarningOutline size={18} color="#D97706" />
            <span>
              <strong>Stock Alert:</strong> {summary.expiringSoonCount} bag(s) expiring within 7 days • {summary.expiredCount} expired • {summary.discardedCount || 0} discarded.
            </span>
          </div>
        </div>
      )}

      {/* 8 Blood Group Stock Cards */}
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
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchData();
              }}
              className="d-flex gap-2"
            >
              <input
                type="text"
                placeholder="Search bag #, donor, patient, doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="submit" className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </form>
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
              <option value="Expired">Expired</option>
              <option value="Discarded">Discarded</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={units}
          loading={loading}
          emptyMessage="No blood units found in your hospital stock."
        />
      </GlassCard>

      {/* View Blood Bag Details Modal (Read Only) */}
      <Modal
        isOpen={Boolean(viewingUnit)}
        onClose={() => setViewingUnit(null)}
        title={`Blood Bag Details: ${viewingUnit?.bagNumber || ''}`}
        maxWidth="540px"
      >
        {viewingUnit && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Blood Group & Component</div>
                <div><span className="badge bg-danger me-1">{viewingUnit.bloodGroup}</span><strong>{viewingUnit.componentType || 'Whole Blood'}</strong></div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingUnit.status} />
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Donor</div>
                <div style={{ fontWeight: 700 }}>{viewingUnit.donorName || '—'}</div>
                {viewingUnit.donorPhone && <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{viewingUnit.donorPhone}</div>}
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Screening & Volume</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.screeningStatus || 'Screened Safe'} • {viewingUnit.volumeMl || 350} ml</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Units & Expiry</div>
                <div style={{ fontWeight: 600 }}>
                  {viewingUnit.units} unit(s) • {viewingUnit.expiryDate ? new Date(viewingUnit.expiryDate).toLocaleDateString('en-IN') : '—'}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Processing Fee</div>
                <div style={{ fontWeight: 800, color: '#0F766E' }}>₹{Number(viewingUnit.price ?? 1500).toLocaleString('en-IN')}/unit</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Recipient Patient</div>
                <div style={{ fontWeight: 700 }}>{viewingUnit.issuedToPatientName || viewingUnit.issuedToPatient?.name || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Requesting Doctor</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.requestedByDoctorName || viewingUnit.requestedByDoctor?.name || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Cross-Match</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.crossMatchStatus || 'Not Done'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Issued / Updated</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {viewingUnit.issuedAt
                    ? new Date(viewingUnit.issuedAt).toLocaleString('en-IN')
                    : new Date(viewingUnit.updatedAt || viewingUnit.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
            </div>
            {viewingUnit.issueNotes && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Allocation / Issue Notes</div>
                <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>{viewingUnit.issueNotes}</div>
              </div>
            )}
            <div className="d-flex justify-content-end">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingUnit(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StaffBloodBank;
