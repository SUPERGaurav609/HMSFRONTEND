import React, { useState, useEffect } from 'react';
import { bloodBankService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoRefreshOutline, IoSearchOutline } from 'react-icons/io5';

const PatientBloodBank = () => {
  const { toast } = useToast();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingUnit, setViewingUnit] = useState(null);

  const fetchBloodUnits = async () => {
    try {
      setLoading(true);
      const res = await bloodBankService.getUnits();
      setUnits(res.data?.units || []);
    } catch {
      toast.error('Failed to load your blood bank records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBloodUnits();
  }, []);

  const filteredUnits = units.filter((b) => {
    if (statusFilter !== 'All' && b.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (b.bagNumber || '').toLowerCase().includes(q) ||
      (b.bloodGroup || '').toLowerCase().includes(q) ||
      (b.componentType || '').toLowerCase().includes(q) ||
      (b.requestedByDoctorName || b.requestedByDoctor?.name || '').toLowerCase().includes(q)
    );
  });

  const columns = [
    { header: 'Bag #', render: (b) => <strong style={{ fontFamily: 'monospace' }}>{b.bagNumber}</strong> },
    {
      header: 'Blood Group & Component',
      render: (b) => (
        <div>
          <span className="badge bg-danger me-1">{b.bloodGroup}</span>
          <strong style={{ color: '#0F172A' }}>{b.componentType || 'Whole Blood'}</strong>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
            {b.units} unit(s) • {b.volumeMl || 350} ml
          </div>
        </div>
      )
    },
    {
      header: 'Requesting Physician',
      render: (b) => <span>{b.requestedByDoctorName || b.requestedByDoctor?.name || 'Hospital Desk'}</span>
    },
    {
      header: 'Cross-Match',
      render: (b) => <span>{b.crossMatchStatus || 'Not Done'}</span>
    },
    {
      header: 'Fee',
      render: (b) => <strong style={{ color: '#0F766E' }}>₹{Number(b.price ?? 1500).toLocaleString('en-IN')}/unit</strong>
    },
    { header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      header: 'Date',
      render: (b) => (
        <span style={{ fontSize: '0.8rem', color: '#475569' }}>
          {b.issuedAt
            ? new Date(b.issuedAt).toLocaleString('en-IN')
            : new Date(b.updatedAt || b.createdAt).toLocaleDateString('en-IN')}
        </span>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (b) => <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingUnit(b)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Blood Bank & Transfusions"
        subtitle="Track blood units reserved or issued for your treatment, cross-match verification, and charges"
        actionButton={
          <button
            type="button"
            onClick={fetchBloodUnits}
            disabled={loading}
            className="btn-secondary-custom d-flex align-items-center gap-1"
          >
            <IoRefreshOutline size={17} /> Refresh
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-6">
            <div className="position-relative">
              <IoSearchOutline
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                type="text"
                className="form-control-custom ps-5"
                placeholder="Search by bag #, blood group, component, or doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-3">
            <select
              className="form-select-custom"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">Status: All</option>
              <option value="Issued">Issued</option>
              <option value="Reserved">Reserved</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredUnits}
          loading={loading}
          emptyMessage="No blood bank allocations or transfusions recorded for your account yet."
        />
      </GlassCard>

      <Modal
        isOpen={Boolean(viewingUnit)}
        onClose={() => setViewingUnit(null)}
        title={`Blood Transfusion Record: ${viewingUnit?.bagNumber || ''}`}
        maxWidth="520px"
      >
        {viewingUnit && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Blood Group & Component</div>
                <div>
                  <span className="badge bg-danger me-1">{viewingUnit.bloodGroup}</span>
                  <strong>{viewingUnit.componentType || 'Whole Blood'}</strong>
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingUnit.status} />
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Units & Volume</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.units} unit(s) • {viewingUnit.volumeMl || 350} ml</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Cross-Match</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.crossMatchStatus || 'Not Done'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Requesting Physician</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.requestedByDoctorName || viewingUnit.requestedByDoctor?.name || 'Hospital Desk'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Processing Fee</div>
                <div style={{ fontWeight: 800, color: '#0F766E' }}>₹{Number(viewingUnit.price ?? 1500).toLocaleString('en-IN')}/unit</div>
              </div>
            </div>
            {viewingUnit.issueNotes && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Clinical Notes</div>
                <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  {viewingUnit.issueNotes}
                </div>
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

export default PatientBloodBank;
