import React, { useState, useEffect } from 'react';
import { ambulanceService, userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline } from 'react-icons/io5';

const AmbulanceManagement = () => {
  const { toast } = useToast();
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ vehicleNumber: '', driverId: '', driverName: '', driverPhone: '', patientName: '', pickupLocation: '', dropLocation: 'Hospital ER' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tripRes, driverRes] = await Promise.all([
        ambulanceService.getTrips(),
        userService.getUsers({ role: 'driver', status: 'active', limit: 100 })
      ]);
      setTrips(tripRes.data?.trips || []);
      setDrivers(driverRes.data?.users || []);
    } catch {
      toast.error('Failed to load ambulance trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.vehicleNumber.trim() || form.vehicleNumber.trim().length < 2) {
      toast.error('Enter a valid vehicle number.');
      return;
    }
    if (!form.driverName.trim() || form.driverName.trim().length < 2) {
      toast.error('Enter a valid driver name.');
      return;
    }
    setSubmitting(true);
    try {
      await ambulanceService.createTrip(form);
      toast.success('Ambulance dispatched.');
      setIsAddOpen(false);
      setForm({ vehicleNumber: '', driverId: '', driverName: '', driverPhone: '', patientName: '', pickupLocation: '', dropLocation: 'Hospital ER' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch ambulance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (id) => {
    try {
      await ambulanceService.updateTrip(id, { status: 'Completed' });
      toast.success('Trip completed.');
      fetchData();
    } catch {
      toast.error('Failed to update trip.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await ambulanceService.deleteTrip(id);
      toast.success('Trip deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete trip.');
    }
  };

  const columns = [
    { header: 'Trip #', render: (t) => <strong style={{ fontFamily: 'monospace' }}>{t.tripCode}</strong> },
    { header: 'Vehicle & Driver', render: (t) => <div><strong>{t.vehicleNumber}</strong><div style={{ fontSize: '0.75rem', color: '#64748B' }}>{t.driverName}</div></div> },
    { header: 'Patient', render: (t) => <span>{t.patientName || 'Emergency'}</span> },
    { header: 'Route', render: (t) => <span>{t.pickupLocation} → {t.dropLocation}</span> },
    { header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {t.status === 'Dispatched' && <button className="btn btn-sm btn-success" onClick={() => handleComplete(t._id)}>Complete</button>}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(t._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Ambulance & Fleet Dispatch"
        subtitle="Manage ambulance vehicles, drivers, emergency pickups, and trip logs"
        actionButton={<button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Dispatch Ambulance</button>}
      />
      <GlassCard>
        <DataTable columns={columns} data={trips} loading={loading} emptyMessage="No ambulance trips recorded." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Dispatch Ambulance" maxWidth="540px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Vehicle Number *</label>
              <input type="text" required placeholder="UP32-AB-1080" className="form-control-custom" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Driver *</label>
              {drivers.length > 0 ? (
                <select
                  required
                  className="form-select-custom"
                  value={form.driverId}
                  onChange={(e) => {
                    const selected = drivers.find((d) => d._id === e.target.value);
                    setForm({
                      ...form,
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
                  value={form.driverName}
                  onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                />
              )}
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Patient Name</label>
              <input type="text" className="form-control-custom" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Pickup Location *</label>
              <input type="text" required className="form-control-custom" value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Dispatching...' : 'Dispatch'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AmbulanceManagement;
