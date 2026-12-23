import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ambulanceService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatusBadge from '../../components/common/StatusBadge';
import { IoCarOutline, IoConstructOutline, IoCheckmarkCircleOutline } from 'react-icons/io5';

const DriverVehicle = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [draftNotes, setDraftNotes] = useState({});

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const res = await ambulanceService.getVehicles();
      const list = res.data?.vehicles || [];
      setVehicles(list);
      const initialNotes = {};
      list.forEach((v) => {
        initialNotes[v._id] = v.notes || '';
      });
      setDraftNotes(initialNotes);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load hospital ambulance fleet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const userId = user?._id || user?.id;
  const assignedVehicles = vehicles.filter(
    (v) => v.defaultDriver?._id === userId || v.defaultDriver === userId
  );
  const otherVehicles = vehicles.filter(
    (v) => v.defaultDriver?._id !== userId && v.defaultDriver !== userId
  );

  const handleUpdateReadiness = async (vehicle, nextStatus) => {
    try {
      setSavingId(vehicle._id);
      await ambulanceService.updateDriverVehicleStatus(vehicle._id, {
        status: nextStatus,
        notes: draftNotes[vehicle._id] ?? vehicle.notes ?? ''
      });
      toast.success(`Vehicle ${vehicle.vehicleNumber} updated.`);
      loadVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update vehicle readiness.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotesOnly = async (vehicle) => {
    try {
      setSavingId(vehicle._id);
      await ambulanceService.updateDriverVehicleStatus(vehicle._id, {
        notes: draftNotes[vehicle._id] ?? ''
      });
      toast.success(`Inspection notes saved for ${vehicle.vehicleNumber}.`);
      loadVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save vehicle notes.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Assigned Ambulance & Readiness"
        subtitle="View your assigned ambulance, onboard equipment, and report maintenance or fuel status"
      />

      {loading ? (
        <GlassCard className="p-4 text-center text-muted">Loading ambulance assignment...</GlassCard>
      ) : assignedVehicles.length === 0 ? (
        <GlassCard className="p-4 mb-4">
          <div className="d-flex align-items-center gap-3">
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: '#EFF6FF',
                color: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <IoCarOutline size={24} />
            </div>
            <div>
              <h6 className="fw-bold mb-1">No Primary Ambulance Assigned Yet</h6>
              <p className="text-secondary mb-0" style={{ fontSize: '0.86rem' }}>
                Ask your Hospital Admin to assign you as the default driver on `/admin/ambulance`. Any active trip dispatched to you will still appear in My Trips.
              </p>
            </div>
          </div>
        </GlassCard>
      ) : (
        <div className="row g-4 mb-4">
          {assignedVehicles.map((v) => (
            <div className="col-12 col-lg-6" key={v._id}>
              <GlassCard className="p-4 h-100">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0D9488', textTransform: 'uppercase' }}>
                      Primary Assigned Vehicle
                    </div>
                    <h4 className="fw-bold mb-0" style={{ fontFamily: 'monospace', color: '#0F172A' }}>
                      {v.vehicleNumber}
                    </h4>
                    <div style={{ fontSize: '0.86rem', color: '#475569' }}>
                      {v.vehicleName || 'Emergency Ambulance'} • <strong>{v.ambulanceType}</strong>
                    </div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>

                <div className="mb-3">
                  <label className="form-label-custom">Equipment / Maintenance & Fuel Notes</label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    className="form-control-custom"
                    placeholder="e.g. Full fuel tank, Oxygen cylinder checked, AC working"
                    value={draftNotes[v._id] ?? ''}
                    onChange={(e) => setDraftNotes((prev) => ({ ...prev, [v._id]: e.target.value }))}
                  />
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingId === v._id}
                    className="btn-secondary-custom"
                    onClick={() => handleSaveNotesOnly(v)}
                  >
                    {savingId === v._id ? 'Saving...' : 'Save Notes'}
                  </button>

                  {v.status !== 'On Trip' && v.status !== 'Available' && (
                    <button
                      type="button"
                      disabled={savingId === v._id}
                      className="btn-primary-custom d-flex align-items-center gap-1"
                      onClick={() => handleUpdateReadiness(v, 'Available')}
                    >
                      <IoCheckmarkCircleOutline size={16} /> Mark Ready (Available)
                    </button>
                  )}

                  {v.status === 'Available' && (
                    <button
                      type="button"
                      disabled={savingId === v._id}
                      className="btn btn-sm d-flex align-items-center gap-1"
                      style={{
                        backgroundColor: '#FEF3C7',
                        color: '#B45309',
                        border: '1px solid #FDE68A',
                        fontWeight: 600,
                        padding: '0.45rem 0.9rem'
                      }}
                      onClick={() => handleUpdateReadiness(v, 'Maintenance')}
                    >
                      <IoConstructOutline size={15} /> Report Maintenance
                    </button>
                  )}

                  {v.status === 'On Trip' && (
                    <span className="text-muted align-self-center" style={{ fontSize: '0.8rem' }}>
                      Currently On Trip — complete your active trip first to change readiness.
                    </span>
                  )}
                </div>
              </GlassCard>
            </div>
          ))}
        </div>
      )}

      {otherVehicles.length > 0 && (
        <GlassCard>
          <div className="mb-3">
            <h6 className="fw-bold mb-1">Hospital Ambulance Fleet Overview</h6>
            <p className="text-secondary mb-0" style={{ fontSize: '0.82rem' }}>
              Read-only status of other ambulances operating in your hospital.
            </p>
          </div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr style={{ fontSize: '0.76rem', color: '#64748B', textTransform: 'uppercase' }}>
                  <th>Vehicle #</th>
                  <th>Name & Type</th>
                  <th>Primary Driver</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {otherVehicles.map((v) => (
                  <tr key={v._id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{v.vehicleNumber}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.vehicleName}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{v.ambulanceType}</div>
                    </td>
                    <td>{v.defaultDriver?.name || 'Unassigned'}</td>
                    <td><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default DriverVehicle;
