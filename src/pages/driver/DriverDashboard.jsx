import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ambulanceService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { IoCarOutline, IoCheckmarkCircleOutline, IoNavigateOutline } from 'react-icons/io5';

const DriverDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTrips = async () => {
    try {
      setLoading(true);
      const res = await ambulanceService.getTrips();
      setTrips(res.data?.trips || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load your assigned ambulance trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const handleMarkCompleted = async (tripId) => {
    try {
      await ambulanceService.updateTrip(tripId, { status: 'Completed' });
      toast.success('Trip marked as Completed.');
      loadTrips();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update trip status.');
    }
  };

  const dispatchedCount = trips.filter((t) => t.status === 'Dispatched').length;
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
        <div className="d-flex justify-content-end gap-1">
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
        subtitle="Your assigned ambulance trips, dispatch routes, and trip completion console"
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard
            title="Total Assigned Trips"
            value={loading ? '...' : trips.length}
            subtitle="All ambulance dispatches"
            icon={IoCarOutline}
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            title="Active / Dispatched"
            value={loading ? '...' : dispatchedCount}
            subtitle="Currently in transit"
            icon={IoNavigateOutline}
            variant="warning"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            title="Completed Trips"
            value={loading ? '...' : completedCount}
            subtitle="Successfully dropped off"
            icon={IoCheckmarkCircleOutline}
            variant="success"
          />
        </div>
      </div>

      <GlassCard>
        <div className="mb-3">
          <h5 style={{ fontWeight: 800, marginBottom: 4 }}>Assigned Ambulance Trips</h5>
          <p className="text-secondary mb-0" style={{ fontSize: '0.86rem' }}>
            View pickups assigned to you by hospital administration and mark trips completed once finished.
          </p>
        </div>
        <DataTable
          columns={columns}
          data={trips}
          loading={loading}
          emptyMessage="No ambulance trips assigned to you right now."
        />
      </GlassCard>
    </div>
  );
};

export default DriverDashboard;
