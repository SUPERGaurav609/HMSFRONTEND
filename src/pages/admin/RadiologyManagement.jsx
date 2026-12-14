import React, { useState, useEffect } from 'react';
import { radiologyService, patientService, doctorService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const RadiologyManagement = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalityFilter, setModalityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [completeOrder, setCompleteOrder] = useState(null);
  const [completeForm, setCompleteForm] = useState({ findings: '', impression: '' });
  const [completing, setCompleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    modality: 'X-Ray',
    bodyPart: '',
    priority: 'Normal'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [radRes, patRes, docRes] = await Promise.all([
        radiologyService.getOrders({ modality: modalityFilter, search }),
        patientService.getPatients({ limit: 100 }),
        doctorService.getDoctors()
      ]);
      setOrders(radRes.data?.orders || []);
      setPatients(patRes.data?.patients || []);
      setDoctors(docRes.data?.doctors || []);
    } catch (err) {
      toast.error('Failed to load radiology orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [modalityFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await radiologyService.createOrder(form);
      toast.success('Radiology scan ordered.');
      setIsAddOpen(false);
      setForm({ patientId: '', doctorId: '', modality: 'X-Ray', bodyPart: '', priority: 'Normal' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create radiology order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await radiologyService.updateOrder(id, { status });
      toast.success(`Order marked as ${status}.`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update order.');
    }
  };

  const handleOpenCompleteModal = (order) => {
    setCompleteOrder(order);
    setCompleteForm({
      findings: order.findings || '',
      impression: order.impression || ''
    });
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!completeOrder) return;
    const impression = completeForm.impression.trim();
    const findings = completeForm.findings.trim();
    if (!impression) {
      toast.error('Diagnostic impression is required before completion.');
      return;
    }
    try {
      setCompleting(true);
      await radiologyService.updateOrder(completeOrder._id, {
        status: 'Completed',
        findings,
        impression
      });
      toast.success('Order marked as Completed.');
      setCompleteOrder(null);
      setCompleteForm({ findings: '', impression: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete order.');
    } finally {
      setCompleting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await radiologyService.deleteOrder(id);
      toast.success('Radiology order deleted.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete order.');
    }
  };

  const columns = [
    { header: 'Order #', render: (o) => <strong style={{ fontFamily: 'monospace' }}>{o.orderNumber}</strong> },
    { header: 'Patient', render: (o) => <strong>{o.patient?.name || 'Patient'}</strong> },
    { header: 'Modality', render: (o) => <span className="badge bg-info text-dark">{o.modality}</span> },
    { header: 'Body Part', render: (o) => <span>{o.bodyPart}</span> },
    { header: 'Priority', render: (o) => <StatusBadge status={o.priority} /> },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (o) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {o.status === 'Requested' && (
            <button className="btn btn-sm btn-primary" onClick={() => handleStatusUpdate(o._id, 'In Progress')}>
              Start Scan
            </button>
          )}
          {o.status === 'In Progress' && (
            <button className="btn btn-sm btn-info" onClick={() => handleOpenCompleteModal(o)}>
              Complete
            </button>
          )}
          {o.status === 'Completed' && (
            <button className="btn btn-sm btn-success" onClick={() => handleStatusUpdate(o._id, 'Published')}>
              Publish
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(o._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Radiology & Imaging Suite"
        subtitle="Manage X-Ray, MRI, CT Scan, and Ultrasound orders and diagnostic imaging reports"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Order Imaging Scan
          </button>
        }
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
              <button type="button" onClick={fetchData} className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select value={modalityFilter} onChange={(e) => setModalityFilter(e.target.value)} className="form-select-custom">
              <option value="All">Modality: All</option>
              <option value="X-Ray">X-Ray</option>
              <option value="MRI">MRI</option>
              <option value="CT Scan">CT Scan</option>
              <option value="Ultrasound">Ultrasound</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={orders} loading={loading} emptyMessage="No radiology orders found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Order Radiology Scan" maxWidth="560px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Patient *</label>
              <SearchableSelect required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                placeholder="Select patient"
                options={patients.map((p) => ({ value: p.user?._id, label: p.user?.name })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No patient found" />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Modality *</label>
              <select className="form-select-custom" value={form.modality} onChange={(e) => setForm({ ...form, modality: e.target.value })}>
                <option value="X-Ray">X-Ray</option>
                <option value="MRI">MRI</option>
                <option value="CT Scan">CT Scan</option>
                <option value="Ultrasound">Ultrasound</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Priority</label>
              <select className="form-select-custom" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
                <option value="Stat">Stat</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label-custom">Body Part / Scan Region *</label>
              <input type="text" required placeholder="e.g. Chest PA View, Brain MRI" className="form-control-custom" value={form.bodyPart} onChange={(e) => setForm({ ...form, bodyPart: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Referring Doctor</label>
              <SearchableSelect value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                placeholder="Select doctor"
                options={doctors.map((d) => ({ value: d.user?._id, label: `Dr. ${d.user?.name || d.name}` })).filter((o) => o.value)}
                getOptionValue={(o) => o.value} getOptionLabel={(o) => o.label} emptyText="No doctor found" />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Creating...' : 'Create Order'}</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!completeOrder}
        onClose={() => setCompleteOrder(null)}
        title={`Complete Imaging Scan • ${completeOrder?.orderNumber || ''}`}
        maxWidth="540px"
      >
        <form onSubmit={handleCompleteSubmit}>
          <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
            <div><strong>Patient:</strong> {completeOrder?.patient?.name || 'Patient'}</div>
            <div><strong>Scan:</strong> {completeOrder?.modality} — {completeOrder?.bodyPart}</div>
          </div>

          <div className="mb-3">
            <label className="form-label-custom">Diagnostic Impression *</label>
            <textarea
              required
              rows={3}
              placeholder="e.g. Normal chest study, lungs clear, no acute abnormality."
              className="form-control-custom"
              value={completeForm.impression}
              onChange={(e) => setCompleteForm({ ...completeForm, impression: e.target.value })}
            />
          </div>

          <div className="mb-3">
            <label className="form-label-custom">Clinical Findings (Optional)</label>
            <textarea
              rows={2}
              placeholder="Detailed scan observations..."
              className="form-control-custom"
              value={completeForm.findings}
              onChange={(e) => setCompleteForm({ ...completeForm, findings: e.target.value })}
            />
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" onClick={() => setCompleteOrder(null)} className="btn-secondary-custom">
              Cancel
            </button>
            <button type="submit" disabled={completing} className="btn-primary-custom">
              {completing ? 'Saving...' : 'Complete Scan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default RadiologyManagement;
