import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { radiologyService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ActionBtn from '../../components/common/ActionButtons';
import RadiologyReportModal from '../../components/common/RadiologyReportModal';
import RadiologyCompleteModal from '../../components/common/RadiologyCompleteModal';
import {
  IoDocumentTextOutline,
  IoTimeOutline,
  IoPlayOutline,
  IoCheckmarkDoneOutline
} from 'react-icons/io5';

const RadiologyDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completeOrder, setCompleteOrder] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await radiologyService.getOrders();
      setOrders(res.data?.orders || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load radiology dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {
      await radiologyService.updateOrder(id, { status });
      toast.success(`Scan marked as ${status}.`);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'Requested' || o.status === 'Scheduled').length;
  const inProgressCount = orders.filter((o) => o.status === 'In Progress').length;
  const completedCount = orders.filter((o) => o.status === 'Completed' || o.status === 'Published').length;

  const columns = [
    { header: 'Order #', render: (o) => <strong style={{ fontFamily: 'monospace' }}>{o.orderNumber}</strong> },
    { header: 'Patient', render: (o) => <strong>{o.patient?.name || 'Patient'}</strong> },
    {
      header: 'Modality & Study',
      render: (o) => (
        <div>
          <span className="badge bg-info text-dark">{o.modality}</span>
          {(o.scanName || o.radiologyTest?.scanName) && (
            <div style={{ fontSize: '0.75rem', color: '#475569' }}>{o.scanName || o.radiologyTest?.scanName}</div>
          )}
        </div>
      )
    },
    { header: 'Body Part', render: (o) => <span>{o.bodyPart}</span> },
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
            <button className="btn btn-sm btn-success" onClick={() => handleStatusUpdate(o._id, 'Published')}>
              Publish
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title={`Good day, ${user?.name || 'Radiologist'}`}
        subtitle="Hospital Radiology & Diagnostic Imaging Console — X-Ray, MRI, CT Scan & Ultrasound"
        actionButton={
          <button type="button" className="btn-primary-custom" onClick={() => navigate('/radiology/orders')}>
            Open Full Scan Queue
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard title="Total Scan Orders" value={loading ? '...' : orders.length} subtitle="All imaging requests" icon={IoDocumentTextOutline} />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard title="Pending Scans" value={loading ? '...' : pendingCount} subtitle="Awaiting scan start" icon={IoTimeOutline} variant="warning" />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard title="In Progress" value={loading ? '...' : inProgressCount} subtitle="Currently scanning" icon={IoPlayOutline} variant="info" />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard title="Completed / Published" value={loading ? '...' : completedCount} subtitle="Reports finalized" icon={IoCheckmarkDoneOutline} variant="success" />
        </div>
      </div>

      <GlassCard>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 style={{ fontWeight: 800, marginBottom: 4 }}>Recent Imaging Orders</h5>
            <p className="text-secondary mb-0" style={{ fontSize: '0.84rem' }}>
              Start scheduled scans, upload scan films/PDF reports, and publish diagnostic impressions.
            </p>
          </div>
        </div>
        <DataTable columns={columns} data={orders.slice(0, 10)} loading={loading} emptyMessage="No radiology scan orders found." />
      </GlassCard>

      <RadiologyCompleteModal order={completeOrder} onClose={() => setCompleteOrder(null)} onSuccess={loadOrders} />
      <RadiologyReportModal order={viewingOrder} onClose={() => setViewingOrder(null)} />
    </div>
  );
};

export default RadiologyDashboard;
