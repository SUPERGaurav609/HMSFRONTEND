import React, { useState, useEffect } from 'react';
import { radiologyService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ActionBtn from '../../components/common/ActionButtons';
import RadiologyReportModal from '../../components/common/RadiologyReportModal';
import { IoRefreshOutline, IoSearchOutline } from 'react-icons/io5';

const MODALITIES = ['All', 'X-Ray', 'Ultrasound', 'CT Scan', 'MRI', 'ECG / Echo'];

const PatientRadiology = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalityFilter, setModalityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingOrder, setViewingOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await radiologyService.getOrders();
      setOrders(res.data?.orders || []);
    } catch {
      toast.error('Failed to load your radiology & imaging reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((o) => {
    if (modalityFilter !== 'All' && o.modality !== modalityFilter) return false;
    if (statusFilter !== 'All' && o.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (o.modality || '').toLowerCase().includes(q) ||
      (o.scanName || o.radiologyTest?.scanName || '').toLowerCase().includes(q) ||
      (o.bodyPart || '').toLowerCase().includes(q) ||
      (o.doctor?.name || '').toLowerCase().includes(q)
    );
  });

  const columns = [
    { header: 'Order #', render: (o) => <strong style={{ fontFamily: 'monospace' }}>{o.orderNumber}</strong> },
    {
      header: 'Modality & Scan',
      render: (o) => (
        <div>
          <span className="badge bg-info text-dark">{o.modality}</span>
          {(o.scanName || o.radiologyTest?.scanName) && (
            <div style={{ fontSize: '0.78rem', color: '#0F172A', fontWeight: 700, marginTop: '2px' }}>
              {o.scanName || o.radiologyTest?.scanName}
            </div>
          )}
        </div>
      )
    },
    { header: 'Body Part', render: (o) => <span>{o.bodyPart || '—'}</span> },
    { header: 'Referring Doctor', render: (o) => <span>{o.doctor?.name || 'Hospital Desk'}</span> },
    {
      header: 'Fee',
      render: (o) => {
        const fee = Number(o.price > 0 ? o.price : o.radiologyTest?.price || 0);
        return <strong style={{ color: '#0F766E' }}>₹{fee.toLocaleString('en-IN')}</strong>;
      }
    },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      header: 'Date',
      render: (o) => (
        <span style={{ fontSize: '0.8rem', color: '#475569' }}>
          {new Date(o.createdAt).toLocaleDateString('en-IN')}
        </span>
      )
    },
    {
      header: 'Report',
      align: 'right',
      render: (o) => <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingOrder(o)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Radiology & Imaging Reports"
        subtitle="Track X-Ray, Ultrasound, CT Scan, and MRI orders, view clinical findings, and print official reports"
        actionButton={
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="btn-secondary-custom d-flex align-items-center gap-1"
          >
            <IoRefreshOutline size={17} /> Refresh
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="position-relative">
              <IoSearchOutline
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                type="text"
                className="form-control-custom ps-5"
                placeholder="Search order #, modality, scan, body part, doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select-custom"
              value={modalityFilter}
              onChange={(e) => setModalityFilter(e.target.value)}
            >
              {MODALITIES.map((m) => (
                <option key={m} value={m}>{m === 'All' ? 'Modality: All' : m}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select-custom"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">Status: All</option>
              <option value="Requested">Requested</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Published">Published</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredOrders}
          loading={loading}
          emptyMessage="No radiology or imaging scans recorded for your account yet."
        />
      </GlassCard>

      <RadiologyReportModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
      />
    </div>
  );
};

export default PatientRadiology;
