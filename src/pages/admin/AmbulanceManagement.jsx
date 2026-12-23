import React, { useState, useEffect } from 'react';
import { ambulanceService, userService, patientService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import RequestQuotaModal from '../../components/common/RequestQuotaModal';
import { IoAddOutline, IoCarOutline, IoFlashOutline, IoSearchOutline } from 'react-icons/io5';

const AMBULANCE_TYPES = [
  'BLS (Basic Life Support)',
  'ALS (Advanced Life Support)',
  'ICU / Cardiac',
  'Neonatal',
  'Patient Transport'
];

const VEHICLE_STATUSES = ['Available', 'On Trip', 'Maintenance'];

const INITIAL_VEHICLE_FORM = {
  vehicleNumber: '',
  vehicleName: '',
  ambulanceType: 'BLS (Basic Life Support)',
  defaultDriver: '',
  status: 'Available',
  notes: ''
};

const INITIAL_TRIP_FORM = {
  ambulanceId: '',
  vehicleNumber: '',
  driverId: '',
  driverName: '',
  driverPhone: '',
  patientId: '',
  patientName: '',
  pickupLocation: '',
  dropLocation: 'Hospital ER'
};

const AmbulanceManagement = () => {
  const { toast } = useToast();
  const { user: currentUser, refreshUser } = useAuth();
  const maxAmbulancesQuota = currentUser?.quotas?.maxAmbulances ?? 5;

  const [activeTab, setActiveTab] = useState('fleet');
  const [vehicles, setVehicles] = useState([]);
  const [quotaInfo, setQuotaInfo] = useState({ current: 0, max: maxAmbulancesQuota });
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [vehicleForm, setVehicleForm] = useState(INITIAL_VEHICLE_FORM);
  const [deleteVehicleTarget, setDeleteVehicleTarget] = useState(null);

  const [isTripModalOpen, setIsTripModalOpen] = useState(false);
  const [tripForm, setTripForm] = useState(INITIAL_TRIP_FORM);

  const [quotaExceededModal, setQuotaExceededModal] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [vehicleRes, tripRes, driverRes, patRes] = await Promise.all([
        ambulanceService.getVehicles(),
        ambulanceService.getTrips(),
        userService.getUsers({ role: 'driver', status: 'active', limit: 100 }),
        patientService.getPatients({ limit: 100 }).catch(() => ({ data: { patients: [] } }))
      ]);
      const list = vehicleRes.data?.vehicles || [];
      setVehicles(list);
      if (vehicleRes.data?.quota) {
        setQuotaInfo(vehicleRes.data.quota);
      } else {
        setQuotaInfo({ current: list.length, max: maxAmbulancesQuota });
      }
      setTrips(tripRes.data?.trips || []);
      setDrivers(driverRes.data?.users || []);
      setPatients(patRes.data?.patients || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load ambulance fleet data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser?.();
    fetchData();
  }, []);

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVehicleForm(INITIAL_VEHICLE_FORM);
    setIsVehicleModalOpen(true);
  };

  const openEditVehicle = (vehicle) => {
    setEditingVehicle(vehicle);
    setVehicleForm({
      vehicleNumber: vehicle.vehicleNumber || '',
      vehicleName: vehicle.vehicleName || '',
      ambulanceType: vehicle.ambulanceType || 'BLS (Basic Life Support)',
      defaultDriver: vehicle.defaultDriver?._id || '',
      status: vehicle.status || 'Available',
      notes: vehicle.notes || ''
    });
    setIsVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!vehicleForm.vehicleNumber.trim() || vehicleForm.vehicleNumber.trim().length < 2) {
      toast.error('Enter a valid vehicle registration number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        vehicleNumber: vehicleForm.vehicleNumber.trim().toUpperCase(),
        vehicleName: vehicleForm.vehicleName.trim() || 'Emergency Ambulance',
        ambulanceType: vehicleForm.ambulanceType,
        defaultDriver: vehicleForm.defaultDriver || null,
        status: vehicleForm.status,
        notes: vehicleForm.notes.trim()
      };

      if (editingVehicle) {
        await ambulanceService.updateVehicle(editingVehicle._id, payload);
        toast.success('Ambulance updated.');
      } else {
        await ambulanceService.createVehicle(payload);
        toast.success('Ambulance added to fleet.');
      }
      setIsVehicleModalOpen(false);
      setVehicleForm(INITIAL_VEHICLE_FORM);
      setEditingVehicle(null);
      fetchData();
    } catch (err) {
      const data = err.response?.data;
      if (data?.quotaExceeded) {
        setIsVehicleModalOpen(false);
        setQuotaExceededModal({
          resourceType: data.resourceType || 'ambulances',
          resourceLabel: data.resourceLabel || 'Ambulances',
          currentLimit: data.currentLimit ?? quotaInfo.max,
          currentUsage: data.currentUsage ?? quotaInfo.current
        });
      } else {
        toast.error(data?.message || 'Failed to save ambulance.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!deleteVehicleTarget) return;
    try {
      setSubmitting(true);
      await ambulanceService.deleteVehicle(deleteVehicleTarget._id);
      toast.success('Ambulance removed from fleet.');
      setDeleteVehicleTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete ambulance.');
    } finally {
      setSubmitting(false);
    }
  };

  const openDispatchModal = (prefillVehicle = null) => {
    if (prefillVehicle) {
      const drv = prefillVehicle.defaultDriver;
      setTripForm({
        ...INITIAL_TRIP_FORM,
        ambulanceId: prefillVehicle._id,
        vehicleNumber: prefillVehicle.vehicleNumber,
        driverId: drv?._id || '',
        driverName: drv?.name || '',
        driverPhone: drv?.phone || ''
      });
    } else {
      setTripForm(INITIAL_TRIP_FORM);
    }
    setIsTripModalOpen(true);
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!tripForm.vehicleNumber.trim() || tripForm.vehicleNumber.trim().length < 2) {
      toast.error('Select an ambulance or enter a valid vehicle number.');
      return;
    }
    if (!tripForm.driverName.trim() || tripForm.driverName.trim().length < 2) {
      toast.error('Select or enter a driver.');
      return;
    }
    setSubmitting(true);
    try {
      await ambulanceService.createTrip(tripForm);
      toast.success('Ambulance dispatched.');
      setIsTripModalOpen(false);
      setTripForm(INITIAL_TRIP_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch ambulance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteTrip = async (id) => {
    try {
      await ambulanceService.updateTrip(id, { status: 'Completed' });
      toast.success('Trip completed.');
      fetchData();
    } catch {
      toast.error('Failed to update trip.');
    }
  };

  const handleDeleteTrip = async (id) => {
    try {
      await ambulanceService.deleteTrip(id);
      toast.success('Trip deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete trip.');
    }
  };

  const filteredVehicles = vehicles.filter((v) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (v.vehicleNumber || '').toLowerCase().includes(q) ||
      (v.vehicleName || '').toLowerCase().includes(q) ||
      (v.ambulanceType || '').toLowerCase().includes(q) ||
      (v.defaultDriver?.name || '').toLowerCase().includes(q)
    );
  });

  const vehicleColumns = [
    {
      header: 'Ambulance Vehicle',
      render: (v) => (
        <div>
          <strong style={{ fontFamily: 'monospace', fontSize: '0.92rem', color: '#0F172A' }}>{v.vehicleNumber}</strong>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{v.vehicleName || 'Emergency Ambulance'}</div>
        </div>
      )
    },
    {
      header: 'Category / Type',
      render: (v) => (
        <span className="badge" style={{ backgroundColor: '#F1F5F9', color: '#334155', fontWeight: 600 }}>
          {v.ambulanceType}
        </span>
      )
    },
    {
      header: 'Assigned Driver',
      render: (v) =>
        v.defaultDriver ? (
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#1E293B' }}>{v.defaultDriver.name}</div>
            {v.defaultDriver.phone && (
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{v.defaultDriver.phone}</div>
            )}
          </div>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>Unassigned</span>
        )
    },
    {
      header: 'Status',
      render: (v) => <StatusBadge status={v.status} />
    },
    {
      header: 'Actions',
      align: 'right',
      render: (v) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {v.status === 'Available' && (
            <button
              className="btn btn-sm"
              style={{ backgroundColor: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', fontWeight: 600 }}
              onClick={() => openDispatchModal(v)}
            >
              Dispatch
            </button>
          )}
          <ActionBtn variant="edit" label="Edit" size="sm" onClick={() => openEditVehicle(v)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteVehicleTarget(v)} />
        </div>
      )
    }
  ];

  const tripColumns = [
    { header: 'Trip #', render: (t) => <strong style={{ fontFamily: 'monospace' }}>{t.tripCode}</strong> },
    {
      header: 'Vehicle & Driver',
      render: (t) => (
        <div>
          <strong>{t.vehicleNumber}</strong>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{t.driverName}</div>
        </div>
      )
    },
    { header: 'Patient', render: (t) => <span>{t.patientName || 'Emergency'}</span> },
    { header: 'Route', render: (t) => <span>{t.pickupLocation} → {t.dropLocation}</span> },
    { header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {t.status === 'Dispatched' && (
            <button className="btn btn-sm btn-success" onClick={() => handleCompleteTrip(t._id)}>
              Complete
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDeleteTrip(t._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Ambulance & Fleet Management"
        subtitle={`Register hospital ambulance vehicles, assign drivers, and dispatch emergency trips (${quotaInfo.current} / ${quotaInfo.max})`}
        actionButton={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              onClick={openAddVehicle}
              className="btn-primary-custom d-flex align-items-center gap-1"
            >
              <IoAddOutline size={18} /> Add Ambulance
            </button>
            <button
              onClick={() => openDispatchModal(null)}
              className="btn-secondary-custom d-flex align-items-center gap-1"
            >
              <IoCarOutline size={18} /> Dispatch Trip
            </button>
          </div>
        }
      />

      {/* Tabs + Quota Status Pill */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div className="d-flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('fleet')}
            className={activeTab === 'fleet' ? 'btn-primary-custom' : 'btn-secondary-custom'}
            style={{ padding: '0.45rem 1rem', fontSize: '0.84rem' }}
          >
            Ambulance Fleet ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trips')}
            className={activeTab === 'trips' ? 'btn-primary-custom' : 'btn-secondary-custom'}
            style={{ padding: '0.45rem 1rem', fontSize: '0.84rem' }}
          >
            Dispatch & Trip Logs ({trips.length})
          </button>
        </div>

        <div
          className="d-flex align-items-center gap-2 px-3 py-1.5"
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '5px',
            fontSize: '0.82rem',
            color: '#334155'
          }}
        >
          <span>
            Fleet Quota: <strong>{quotaInfo.current} / {quotaInfo.max}</strong>
          </span>
          <button
            type="button"
            onClick={() =>
              setQuotaExceededModal({
                resourceType: 'ambulances',
                resourceLabel: 'Ambulances',
                currentLimit: quotaInfo.max,
                currentUsage: quotaInfo.current
              })
            }
            className="btn btn-sm p-0 px-2"
            style={{ color: '#0D9488', fontWeight: 700, fontSize: '0.78rem' }}
          >
            <IoFlashOutline size={14} className="me-1" /> Request Increase
          </button>
        </div>
      </div>

      {activeTab === 'fleet' ? (
        <GlassCard>
          <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
            <div className="position-relative" style={{ minWidth: '260px', flex: '1 1 260px', maxWidth: '380px' }}>
              <IoSearchOutline
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                type="text"
                className="form-control-custom ps-5"
                placeholder="Search vehicle #, name, type, driver..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <DataTable
            columns={vehicleColumns}
            data={filteredVehicles}
            loading={loading}
            emptyMessage="No ambulance vehicles added yet. Click '+ Add Ambulance' to register your fleet."
          />
        </GlassCard>
      ) : (
        <GlassCard>
          <DataTable
            columns={tripColumns}
            data={trips}
            loading={loading}
            emptyMessage="No ambulance trips recorded."
          />
        </GlassCard>
      )}

      {/* Add / Edit Ambulance Modal */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        title={editingVehicle ? 'Edit Ambulance Vehicle' : 'Add Ambulance to Fleet'}
        maxWidth="540px"
      >
        <form onSubmit={handleSaveVehicle}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Vehicle Number *</label>
              <input
                type="text"
                required
                placeholder="MH12-AM-1080"
                className="form-control-custom"
                value={vehicleForm.vehicleNumber}
                onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleNumber: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Vehicle Label / Name</label>
              <input
                type="text"
                placeholder="ICU Express-01"
                className="form-control-custom"
                value={vehicleForm.vehicleName}
                onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleName: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Ambulance Type</label>
              <select
                className="form-select-custom"
                value={vehicleForm.ambulanceType}
                onChange={(e) => setVehicleForm({ ...vehicleForm, ambulanceType: e.target.value })}
              >
                {AMBULANCE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Default Driver (Optional)</label>
              <select
                className="form-select-custom"
                value={vehicleForm.defaultDriver}
                onChange={(e) => setVehicleForm({ ...vehicleForm, defaultDriver: e.target.value })}
              >
                <option value="">-- Unassigned --</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} {d.phone ? `(${d.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Status</label>
              <select
                className="form-select-custom"
                value={vehicleForm.status}
                onChange={(e) => setVehicleForm({ ...vehicleForm, status: e.target.value })}
              >
                {VEHICLE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Equipment / Notes</label>
              <input
                type="text"
                placeholder="Oxygen, Defibrillator, Ventilator"
                className="form-control-custom"
                value={vehicleForm.notes}
                onChange={(e) => setVehicleForm({ ...vehicleForm, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsVehicleModalOpen(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Saving...' : editingVehicle ? 'Update Ambulance' : 'Save Ambulance'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Dispatch Ambulance Trip Modal */}
      <Modal isOpen={isTripModalOpen} onClose={() => setIsTripModalOpen(false)} title="Dispatch Ambulance" maxWidth="540px">
        <form onSubmit={handleCreateTrip}>
          <div className="row g-3">
            {vehicles.length > 0 && (
              <div className="col-12">
                <label className="form-label-custom">Select Fleet Ambulance</label>
                <select
                  className="form-select-custom"
                  value={tripForm.ambulanceId}
                  onChange={(e) => {
                    const selected = vehicles.find((v) => v._id === e.target.value);
                    const drv = selected?.defaultDriver;
                    setTripForm({
                      ...tripForm,
                      ambulanceId: e.target.value,
                      vehicleNumber: selected?.vehicleNumber || tripForm.vehicleNumber,
                      driverId: drv?._id || tripForm.driverId,
                      driverName: drv?.name || tripForm.driverName,
                      driverPhone: drv?.phone || tripForm.driverPhone
                    });
                  }}
                >
                  <option value="">-- Choose from Fleet or Enter Manually Below --</option>
                  {vehicles.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.vehicleNumber} — {v.ambulanceType} ({v.status})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-md-6">
              <label className="form-label-custom">Vehicle Number *</label>
              <input
                type="text"
                required
                placeholder="UP32-AB-1080"
                className="form-control-custom"
                value={tripForm.vehicleNumber}
                onChange={(e) => setTripForm({ ...tripForm, vehicleNumber: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Driver *</label>
              {drivers.length > 0 ? (
                <select
                  required
                  className="form-select-custom"
                  value={tripForm.driverId}
                  onChange={(e) => {
                    const selected = drivers.find((d) => d._id === e.target.value);
                    setTripForm({
                      ...tripForm,
                      driverId: e.target.value,
                      driverName: selected?.name || '',
                      driverPhone: selected?.phone || ''
                    });
                  }}
                >
                  <option value="">-- Select Registered Driver --</option>
                  {drivers.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} {d.phone ? `(${d.phone})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  className="form-control-custom"
                  value={tripForm.driverName}
                  onChange={(e) => setTripForm({ ...tripForm, driverName: e.target.value })}
                />
              )}
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Registered Patient (Optional)</label>
              <select
                className="form-select-custom"
                value={tripForm.patientId}
                onChange={(e) => {
                  const selectedPat = patients.find((p) => p.user?._id === e.target.value);
                  setTripForm({
                    ...tripForm,
                    patientId: e.target.value,
                    patientName: selectedPat?.user?.name || tripForm.patientName
                  });
                }}
              >
                <option value="">-- Walk-in / Enter Name Below --</option>
                {patients.map((p) => (
                  p.user?._id ? (
                    <option key={p.user._id} value={p.user._id}>
                      {p.user.name} {p.user.phone ? `(${p.user.phone})` : ''}
                    </option>
                  ) : null
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Patient Name</label>
              <input
                type="text"
                className="form-control-custom"
                value={tripForm.patientName}
                onChange={(e) => setTripForm({ ...tripForm, patientName: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Pickup Location *</label>
              <input
                type="text"
                required
                className="form-control-custom"
                value={tripForm.pickupLocation}
                onChange={(e) => setTripForm({ ...tripForm, pickupLocation: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Drop Location</label>
              <input
                type="text"
                className="form-control-custom"
                value={tripForm.dropLocation}
                onChange={(e) => setTripForm({ ...tripForm, dropLocation: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsTripModalOpen(false)} className="btn-secondary-custom">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Dispatching...' : 'Dispatch'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteVehicleTarget)}
        onClose={() => setDeleteVehicleTarget(null)}
        onConfirm={handleDeleteVehicle}
        title="Remove Ambulance"
        message={`Remove ambulance ${deleteVehicleTarget?.vehicleNumber || ''} from this hospital's fleet?`}
        confirmText="Remove"
        type="danger"
        loading={submitting}
      />

      {quotaExceededModal && (
        <RequestQuotaModal
          isOpen={Boolean(quotaExceededModal)}
          onClose={() => setQuotaExceededModal(null)}
          resourceType={quotaExceededModal.resourceType}
          resourceLabel={quotaExceededModal.resourceLabel}
          currentLimit={quotaExceededModal.currentLimit}
          currentUsage={quotaExceededModal.currentUsage}
          onSuccess={() => {
            refreshUser?.();
            fetchData();
          }}
        />
      )}
    </div>
  );
};

export default AmbulanceManagement;
