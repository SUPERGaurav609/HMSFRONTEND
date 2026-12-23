import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ambulanceService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoSearchOutline } from 'react-icons/io5';

const DriverTrips = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewingTrip, setViewingTrip] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadTrips = async () => {
    try {
      setLoading(true);
      const res = await ambulanceService.getTrips({ status: statusFilter });
      setTrips(res.data?.trips || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load assigned trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, [statusFilter]);

  const handleMarkCompleted = async (tripId) => {
    try {
      setUpdatingId(tripId);
      await ambulanceService.updateTrip(tripId, { status: 'Completed' });
      toast.success('Trip marked as Completed. Ambulance released back to Available.');
      if (viewingTrip?._id === tripId) {
        setViewingTrip((prev) => (prev ? { ...prev, status: 'Completed' } : null));
      }
      loadTrips();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update trip status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredTrips = trips.filter((t) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (t.tripCode || '').toLowerCase().includes(q) ||
      (t.vehicleNumber || '').toLowerCase().includes(q) ||
      (t.patientName || '').toLowerCase().includes(q) ||
      (t.pickupLocation || '').toLowerCase().includes(q) ||
      (t.dropLocation || '').toLowerCase().includes(q)
    );
  });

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
      render: (t) => (
        <span>
          {t.pickupLocation} → {t.dropLocation || 'Hospital ER'}
        </span>
      )
    },
    {
      header: 'Dispatched On',
      render: (t) => (
        <span style={{ fontSize: '0.8rem', color: '#475569' }}>
          {t.createdAt ? new Date(t.createdAt).toLocaleString('en-IN') : '—'}
        </span>
      )
    },
    {
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />
    },
    {
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingTrip(t)} />
          {t.status !== 'Completed' && (
            <button
              type="button"
              disabled={updatingId === t._id}
              className="btn btn-sm btn-success"
              onClick={() => handleMarkCompleted(t._id)}
            >
              {updatingId === t._id ? 'Saving...' : 'Complete'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="My Trips & Dispatch Queue"
        subtitle={`All emergency pickups and dispatch history assigned to ${user?.name || 'you'}`}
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
                placeholder="Search trip #, vehicle #, patient, pickup location..."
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
              <option value="All">Status: All Trips</option>
              <option value="Dispatched">Dispatched (Active)</option>
              <option value="Completed">Completed</option>
              <option value="Available">Available</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredTrips}
          loading={loading}
          emptyMessage="No ambulance trips found for this filter."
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
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Trip Code</div>
                <div style={{ fontWeight: 800, fontFamily: 'monospace', color: '#0F172A' }}>{viewingTrip.tripCode}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingTrip.status} />
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Vehicle Number</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingTrip.vehicleNumber}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Patient</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewingTrip.patientName || 'Emergency Pickup'}</div>
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Pickup Location</div>
                <div style={{ fontWeight: 600, color: '#1E293B' }}>{viewingTrip.pickupLocation}</div>
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Drop Location</div>
                <div style={{ fontWeight: 600, color: '#1E293B' }}>{viewingTrip.dropLocation || 'Hospital ER'}</div>
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Dispatched At</div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                  {viewingTrip.createdAt ? new Date(viewingTrip.createdAt).toLocaleString('en-IN') : '—'}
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
                  disabled={updatingId === viewingTrip._id}
                  className="btn-primary-custom"
                  onClick={() => handleMarkCompleted(viewingTrip._id)}
                >
                  {updatingId === viewingTrip._id ? 'Saving...' : 'Mark Trip Completed'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DriverTrips;
