import React, { useState, useEffect } from 'react';
import { radiologyService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ActionBtn from '../../components/common/ActionButtons';
import RadiologyReportModal from '../../components/common/RadiologyReportModal';
import RadiologyCompleteModal from '../../components/common/RadiologyCompleteModal';
import { IoSearchOutline } from 'react-icons/io5';

const MODALITIES = ['X-Ray', 'MRI', 'CT Scan', 'Ultrasound'];

const RadiologyWorkQueue = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalityFilter, setModalityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [completeOrder, setCompleteOrder] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await radiologyService.getOrders({
        modality: modalityFilter,
        status: statusFilter,
        search: search.trim() || undefined
      });
      setOrders(res.data?.orders || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load radiology scan queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [modalityFilter, statusFilter]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await radiologyService.updateOrder(id, { status });
      toast.success(`Scan marked as ${status}.`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update scan status.');
    }
  };

  const columns = [
    { header: 'Order #', render: (o) => <strong style={{ fontFamily: 'monospace' }}>{o.orderNumber}</strong> },
    {
      header: 'Patient',
      render: (o) => (
        <div>
          <strong>{o.patient?.name || 'Patient'}</strong>
          {o.patient?.phone && <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{o.patient.phone}</div>}
        </div>
      )
    },
    {
      header: 'Modality & Study',
      render: (o) => (
        <div>
          <span className="badge bg-info text-dark">{o.modality}</span>
          {(o.scanName || o.radiologyTest?.scanName) && (
            <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600, marginTop: '2px' }}>
              {o.scanName || o.radiologyTest?.scanName}
            </div>
          )}
        </div>
      )
    },
    { header: 'Body Part', render: (o) => <span>{o.bodyPart}</span> },
    { header: 'Referring Doctor', render: (o) => <span>{o.doctor?.name || 'Direct / OPD'}</span> },
    /* Temporarily commented out Report File column per user request
    {
      header: 'Report File',
      render: (o) =>
        o.reportUrl ? (
          <span className="badge bg-success">Uploaded</span>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Pending</span>
        )
    },
    */
    { header: 'Priority', render: (o) => <StatusBadge status={o.priority} /> },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (o) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingOrder(o)} />
          {o.status === 'Requested' && (
            <button className="btn btn-sm btn-primary" onClick={() => handleStatusUpdate(o._id, 'In Progress')}>
              Start Scan
            </button>
          )}
          {o.status === 'In Progress' && (
            <button className="btn btn-sm btn-info" onClick={() => setCompleteOrder(o)}>
              Complete
            </button>
          )}
          {o.status === 'Completed' && (
            <>
              {/* <button className="btn btn-sm btn-light border" onClick={() => setCompleteOrder(o)}>
                Upload File
              </button> */}
              <button className="btn btn-sm btn-success" onClick={() => handleStatusUpdate(o._id, 'Published')}>
                Publish
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Radiology Scan Work Queue"
        subtitle="Execute X-Ray, MRI, CT Scan, and Ultrasound exams, upload report PDFs/films, and publish results"
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search order # or body part..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="button" onClick={fetchOrders} className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select value={modalityFilter} onChange={(e) => setModalityFilter(e.target.value)} className="form-select-custom">
              <option value="All">Modality: All</option>
              {MODALITIES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-4">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
              <option value="All">Status: All</option>
              <option value="Requested">Requested</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Published">Published</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={orders} loading={loading} emptyMessage="No radiology scan orders found." />
      </GlassCard>

      <RadiologyCompleteModal order={completeOrder} onClose={() => setCompleteOrder(null)} onSuccess={fetchOrders} />
      <RadiologyReportModal order={viewingOrder} onClose={() => setViewingOrder(null)} />
    </div>
  );
};

export default RadiologyWorkQueue;
