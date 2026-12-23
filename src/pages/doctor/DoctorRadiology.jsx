import React, { useState, useEffect } from 'react';
import { radiologyService, patientService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import SearchableSelect from '../../components/common/SearchableSelect';
import RadiologyReportModal from '../../components/common/RadiologyReportModal';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';

const DEFAULT_MODALITY_RATES = {
  'X-Ray': 500,
  Ultrasound: 1200,
  'CT Scan': 3500,
  MRI: 6500
};

const MODALITIES = ['X-Ray', 'MRI', 'CT Scan', 'Ultrasound'];

const DoctorRadiology = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [catalogTests, setCatalogTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalityFilter, setModalityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [viewingOrder, setViewingOrder] = useState(null);

  const [form, setForm] = useState({
    radiologyTestId: '',
    patientId: '',
    modality: 'X-Ray',
    bodyPart: '',
    price: DEFAULT_MODALITY_RATES['X-Ray'],
    priority: 'Normal'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordRes, testRes, patRes] = await Promise.all([
        radiologyService.getOrders({ modality: modalityFilter, search: search.trim() || undefined }),
        radiologyService.getTests({ activeOnly: 'true' }),
        patientService.getPatients({ limit: 100 })
      ]);
      setOrders(ordRes.data?.orders || []);
      setCatalogTests(testRes.data?.tests || []);
      setPatients(patRes.data?.patients || []);
    } catch (err) {
      toast.error('Failed to load radiology orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [modalityFilter]);

  const handleOpenAdd = () => {
    if (catalogTests.length > 0) {
      const first = catalogTests[0];
      setForm({
        radiologyTestId: first._id,
        patientId: '',
        modality: first.modality,
        bodyPart: first.bodyPart || first.scanName,
        price: Number(first.price || 0),
        priority: 'Normal'
      });
    } else {
      setForm({
        radiologyTestId: '',
        patientId: '',
        modality: 'X-Ray',
        bodyPart: '',
        price: DEFAULT_MODALITY_RATES['X-Ray'],
        priority: 'Normal'
      });
    }
    setIsAddOpen(true);
  };

  const handleSelectCatalogScan = (testId) => {
    if (!testId) {
      setForm((prev) => ({
        ...prev,
        radiologyTestId: '',
        price: DEFAULT_MODALITY_RATES[prev.modality] ?? 500
      }));
      return;
    }
    const found = catalogTests.find((t) => t._id === testId);
    if (found) {
      setForm((prev) => ({
        ...prev,
        radiologyTestId: found._id,
        modality: found.modality,
        bodyPart: found.bodyPart || found.scanName,
        price: Number(found.price || 0)
      }));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await radiologyService.createOrder(form);
      toast.success('Radiology scan ordered.');
      setIsAddOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create radiology order.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Order #', render: (o) => <strong style={{ fontFamily: 'monospace' }}>{o.orderNumber}</strong> },
    { header: 'Patient', render: (o) => <strong>{o.patient?.name || 'Patient'}</strong> },
    {
      header: 'Modality & Scan',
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
    {
      header: 'Fee',
      render: (o) => {
        const fee = Number(o.price > 0 ? o.price : o.radiologyTest?.price || 0);
        return <strong style={{ color: '#0F766E' }}>₹{fee.toLocaleString('en-IN')}</strong>;
      }
    },
    { header: 'Priority', render: (o) => <StatusBadge status={o.priority} /> },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (o) => <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingOrder(o)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Radiology & Imaging Orders"
        subtitle="Request X-Ray, MRI, CT Scan, and Ultrasound scans for your patients and review completed imaging reports"
        actionButton={
          <button onClick={handleOpenAdd} className="btn-primary-custom d-flex align-items-center gap-1">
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
              {MODALITIES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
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
              <SearchableSelect
                required
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                placeholder="Select patient"
                options={patients.map((p) => ({ value: p.user?._id, label: p.user?.name })).filter((o) => o.value)}
                getOptionValue={(o) => o.value}
                getOptionLabel={(o) => o.label}
                emptyText="No patient found"
              />
            </div>

            <div className="col-12">
              <label className="form-label-custom">Select Scan from Price Catalog</label>
              <select
                className="form-select-custom"
                value={form.radiologyTestId}
                onChange={(e) => handleSelectCatalogScan(e.target.value)}
              >
                <option value="">-- Custom / Manual Scan Entry --</option>
                {catalogTests.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.scanName} ({t.modality}) — ₹{Number(t.price || 0).toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Modality *</label>
              <select
                className="form-select-custom"
                disabled={Boolean(form.radiologyTestId)}
                value={form.modality}
                onChange={(e) => {
                  const mod = e.target.value;
                  setForm({ ...form, modality: mod, price: DEFAULT_MODALITY_RATES[mod] ?? form.price });
                }}
              >
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Fixed Fee (₹)</label>
              <input
                type="number"
                min="0"
                readOnly={Boolean(form.radiologyTestId)}
                className="form-control-custom"
                style={{ fontWeight: 700, backgroundColor: form.radiologyTestId ? '#F0FDFA' : '#FFFFFF' }}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Priority</label>
              <select className="form-select-custom" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
                <option value="Stat">Stat</option>
              </select>
            </div>

            <div className="col-12">
              <label className="form-label-custom">Body Part / Scan Region *</label>
              <input
                type="text"
                required
                placeholder="e.g. Chest PA View, Brain MRI"
                className="form-control-custom"
                value={form.bodyPart}
                onChange={(e) => setForm({ ...form, bodyPart: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Ordering...' : 'Order Scan'}</button>
          </div>
        </form>
      </Modal>

      <RadiologyReportModal order={viewingOrder} onClose={() => setViewingOrder(null)} />
    </div>
  );
};

export default DoctorRadiology;
