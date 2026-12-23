import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ambulanceService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import {
  IoAlertCircleOutline,
  IoCarOutline,
  IoCheckmarkCircleOutline,
  IoNavigateOutline
} from 'react-icons/io5';

const DriverDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingTrip, setViewingTrip] = useState(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [tripRes, vehicleRes] = await Promise.all([
        ambulanceService.getTrips(),
        ambulanceService.getVehicles().catch(() => ({ data: { vehicles: [] } }))
      ]);
      setTrips(tripRes.data?.trips || []);
      setVehicles(vehicleRes.data?.vehicles || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load your driver console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleMarkCompleted = async (tripId) => {
    try {
      await ambulanceService.updateTrip(tripId, { status: 'Completed' });
      toast.success('Trip marked as Completed.');
      if (viewingTrip?._id === tripId) {
        setViewingTrip((prev) => (prev ? { ...prev, status: 'Completed' } : null));
      }
      loadDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update trip status.');
    }
  };

  const userId = user?._id || user?.id;
  const assignedVehicle =
    vehicles.find((v) => v.defaultDriver?._id === userId || v.defaultDriver === userId) || null;
  const activeDispatches = trips.filter((t) => t.status === 'Dispatched');
  const completedCount = trips.filter((t) => t.status === 'Completed').length;

  const columns = [
    {
      header: 'Trip #',
      render: (t) => <strong style={{ fontFamily: 'monospace' }}>{t.tripCode}</strong>
    },
    {
      header: 'Vehicle',
      render: (t) => <strong>{t.vehicleNumber}</strong>
    },
    {
      header: 'Patient',
      render: (t) => <span>{t.patientName || 'Emergency Pickup'}</span>
    },
    {
      header: 'Route',
      render: (t) => <span>{t.pickupLocation} → {t.dropLocation || 'Hospital ER'}</span>
    },
    {
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />
    },
    {
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="d-flex justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingTrip(t)} />
          {t.status !== 'Completed' && (
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={() => handleMarkCompleted(t._id)}
            >
              Mark Completed
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title={`Good day, ${user?.name || 'Driver'}`}
        subtitle="Your assigned ambulance, active emergency dispatches, and trip completion console"
      />

      {!loading && activeDispatches.length > 0 && (
        <div
          className="p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3"
          style={{
            backgroundColor: '#FEF2F2',
            border: '1.5px solid #FECACA',
            borderRadius: '5px'
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <IoAlertCircleOutline size={22} color="#DC2626" />
            <div>
              <div style={{ fontWeight: 800, color: '#991B1B', fontSize: '0.92rem' }}>
                Active Emergency Dispatch: {activeDispatches[0].tripCode} ({activeDispatches[0].vehicleNumber})
              </div>
              <div style={{ fontSize: '0.82rem', color: '#7F1D1D' }}>
                Pickup: <strong>{activeDispatches[0].pickupLocation}</strong> → {activeDispatches[0].dropLocation || 'Hospital ER'}
                {activeDispatches[0].patientName ? ` • Patient: ${activeDispatches[0].patientName}` : ''}
              </div>
            </div>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={() => setViewingTrip(activeDispatches[0])}
            >
              View Route
            </button>
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={() => handleMarkCompleted(activeDispatches[0]._id)}
            >
              Mark Completed
            </button>
          </div>
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-3">
          <StatCard
            title="Assigned Vehicle"
            value={loading ? '...' : assignedVehicle ? assignedVehicle.vehicleNumber : 'Unassigned'}
            subtitle={assignedVehicle ? `${assignedVehicle.ambulanceType} (${assignedVehicle.status})` : 'No primary vehicle'}
            icon={IoCarOutline}
          />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatCard
            title="Total Assigned Trips"
            value={loading ? '...' : trips.length}
            subtitle="All ambulance dispatches"
            icon={IoCarOutline}
          />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatCard
            title="Active / Dispatched"
            value={loading ? '...' : activeDispatches.length}
            subtitle="Currently in transit"
            icon={IoNavigateOutline}
            variant="warning"
          />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatCard
            title="Completed Trips"
            value={loading ? '...' : completedCount}
            subtitle="Successfully dropped off"
            icon={IoCheckmarkCircleOutline}
            variant="success"
          />
        </div>
      </div>

      {!loading && assignedVehicle && (
        <GlassCard className="p-3 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0D9488', textTransform: 'uppercase' }}>
                My Assigned Ambulance
              </div>
              <div className="d-flex align-items-center gap-2 mt-1">
                <strong style={{ fontFamily: 'monospace', fontSize: '1.05rem', color: '#0F172A' }}>
                  {assignedVehicle.vehicleNumber}
                </strong>
                <span style={{ color: '#475569', fontSize: '0.88rem' }}>
                  {assignedVehicle.vehicleName} • {assignedVehicle.ambulanceType}
                </span>
                <StatusBadge status={assignedVehicle.status} />
              </div>
              {assignedVehicle.notes && (
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  Equipment / Notes: {assignedVehicle.notes}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn-secondary-custom"
              onClick={() => navigate('/driver/vehicle')}
            >
              Manage Readiness & Notes
            </button>
          </div>
        </GlassCard>
      )}

      <GlassCard>
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <div>
            <h5 style={{ fontWeight: 800, marginBottom: 4 }}>Assigned Ambulance Trips</h5>
            <p className="text-secondary mb-0" style={{ fontSize: '0.86rem' }}>
              View pickups assigned to you by hospital administration and mark trips completed once finished.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary-custom"
            onClick={() => navigate('/driver/trips')}
          >
            View All Trips
          </button>
        </div>
        <DataTable
          columns={columns}
          data={trips}
          loading={loading}
          emptyMessage="No ambulance trips assigned to you right now."
        />
      </GlassCard>

      <Modal
        isOpen={Boolean(viewingTrip)}
        onClose={() => setViewingTrip(null)}
        title={`Dispatch Trip Details: ${viewingTrip?.tripCode || ''}`}
        maxWidth="520px"
      >
        {viewingTrip && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Vehicle Number</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingTrip.vehicleNumber}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingTrip.status} />
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Patient</div>
                <div style={{ fontWeight: 600, color: '#0F172A' }}>{viewingTrip.patientName || 'Emergency Pickup'}</div>
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Route</div>
                <div style={{ fontWeight: 600, color: '#1E293B' }}>
                  {viewingTrip.pickupLocation} → {viewingTrip.dropLocation || 'Hospital ER'}
                </div>
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingTrip(null)}>
                Close
              </button>
              {viewingTrip.status !== 'Completed' && (
                <button
                  type="button"
                  className="btn-primary-custom"
                  onClick={() => handleMarkCompleted(viewingTrip._id)}
                >
                  Mark Completed
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DriverDashboard;
