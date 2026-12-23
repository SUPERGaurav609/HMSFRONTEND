import React, { useState, useEffect } from 'react';
import { radiologyService, patientService, doctorService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableSelect from '../../components/common/SearchableSelect';
import RadiologyReportModal from '../../components/common/RadiologyReportModal';
import RadiologyCompleteModal from '../../components/common/RadiologyCompleteModal';
import { IoAddOutline, IoSearchOutline, IoToggleOutline } from 'react-icons/io5';

const DEFAULT_MODALITY_RATES = {
  'X-Ray': 500,
  Ultrasound: 1200,
  'CT Scan': 3500,
  MRI: 6500
};

const MODALITIES = ['X-Ray', 'MRI', 'CT Scan', 'Ultrasound'];

const INITIAL_ORDER_FORM = {
  radiologyTestId: '',
  patientId: '',
  doctorId: '',
  modality: 'X-Ray',
  scanName: '',
  bodyPart: '',
  price: DEFAULT_MODALITY_RATES['X-Ray'],
  priority: 'Normal'
};

const INITIAL_TEST_FORM = {
  scanName: '',
  scanCode: '',
  modality: 'X-Ray',
  bodyPart: '',
  price: DEFAULT_MODALITY_RATES['X-Ray'],
  turnaroundHours: 6,
  notes: ''
};

const RadiologyManagement = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'catalog'

  const [orders, setOrders] = useState([]);
  const [tests, setTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalityFilter, setModalityFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Order modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_ORDER_FORM);
  const [completeOrder, setCompleteOrder] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Catalog modals
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [testForm, setTestForm] = useState(INITIAL_TEST_FORM);
  const [deleteTestTarget, setDeleteTestTarget] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [radRes, testRes, patRes, docRes] = await Promise.all([
        radiologyService.getOrders({ modality: modalityFilter, search }),
        radiologyService.getTests({ activeOnly: 'false', modality: modalityFilter, search }),
        patientService.getPatients({ limit: 100 }),
        doctorService.getDoctors()
      ]);
      setOrders(radRes.data?.orders || []);
      setTests(testRes.data?.tests || []);
      setPatients(patRes.data?.patients || []);
      setDoctors(docRes.data?.doctors || []);
    } catch (err) {
      toast.error('Failed to load radiology data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [modalityFilter]);

  const activeCatalogTests = tests.filter((t) => t.isActive !== false);

  const handleOpenAddOrder = () => {
    if (activeCatalogTests.length > 0) {
      const first = activeCatalogTests[0];
      setForm({
        radiologyTestId: first._id,
        patientId: '',
        doctorId: '',
        modality: first.modality,
        scanName: first.scanName,
        bodyPart: first.bodyPart || first.scanName,
        price: Number(first.price || 0),
        priority: 'Normal'
      });
    } else {
      setForm(INITIAL_ORDER_FORM);
    }
    setIsAddOpen(true);
  };

  const handleSelectCatalogScan = (testId) => {
    if (!testId) {
      setForm((prev) => ({
        ...prev,
        radiologyTestId: '',
        scanName: '',
        price: DEFAULT_MODALITY_RATES[prev.modality] ?? 500
      }));
      return;
    }
    const found = activeCatalogTests.find((t) => t._id === testId);
    if (found) {
      setForm((prev) => ({
        ...prev,
        radiologyTestId: found._id,
        modality: found.modality,
        scanName: found.scanName,
        bodyPart: found.bodyPart || found.scanName,
        price: Number(found.price || 0)
      }));
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await radiologyService.createOrder(form);
      toast.success('Radiology scan ordered with fixed price.');
      setIsAddOpen(false);
      setForm(INITIAL_ORDER_FORM);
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

  const handleDeleteOrder = async (id) => {
    try {
      await radiologyService.deleteOrder(id);
      toast.success('Radiology order deleted.');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete order.');
    }
  };

  // ==================== SCAN PRICE CATALOG HANDLERS ==================== //
  const handleOpenAddTest = () => {
    setEditingTest(null);
    setTestForm(INITIAL_TEST_FORM);
    setIsTestModalOpen(true);
  };

  const handleOpenEditTest = (test) => {
    setEditingTest(test);
    setTestForm({
      scanName: test.scanName || '',
      scanCode: test.scanCode || '',
      modality: test.modality || 'X-Ray',
      bodyPart: test.bodyPart || '',
      price: test.price ?? DEFAULT_MODALITY_RATES[test.modality || 'X-Ray'],
      turnaroundHours: test.turnaroundHours ?? 6,
      notes: test.notes || ''
    });
    setIsTestModalOpen(true);
  };

  const handleSaveTest = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        ...testForm,
        price: Number(testForm.price),
        turnaroundHours: Number(testForm.turnaroundHours) || 6
      };
      if (editingTest) {
        await radiologyService.updateTest(editingTest._id, payload);
        toast.success('Scan rate updated.');
      } else {
        await radiologyService.createTest(payload);
        toast.success('Scan rate added to catalog.');
      }
      setIsTestModalOpen(false);
      setEditingTest(null);
      setTestForm(INITIAL_TEST_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save scan rate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTest = async (test) => {
    try {
      await radiologyService.toggleTestStatus(test._id);
      toast.success(`Scan "${test.scanName}" updated.`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle scan status.');
    }
  };

  const handleDeleteTest = async () => {
    if (!deleteTestTarget) return;
    try {
      setSubmitting(true);
      await radiologyService.deleteTest(deleteTestTarget._id);
      toast.success('Scan removed from catalog.');
      setDeleteTestTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove scan.');
    } finally {
      setSubmitting(false);
    }
  };

  const orderColumns = [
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
      header: 'Price',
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
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDeleteOrder(o._id)} />
        </div>
      )
    }
  ];

  const catalogColumns = [
    { header: 'Scan Code', render: (t) => <strong style={{ fontFamily: 'monospace' }}>{t.scanCode}</strong> },
    {
      header: 'Scan Name',
      render: (t) => (
        <div>
          <strong>{t.scanName}</strong>
          {t.notes && <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{t.notes}</div>}
        </div>
      )
    },
    { header: 'Modality', render: (t) => <span className="badge bg-info text-dark">{t.modality}</span> },
    { header: 'Default Body Part', render: (t) => <span>{t.bodyPart || '—'}</span> },
    {
      header: 'Fixed Price',
      render: (t) => <strong style={{ color: '#0F766E' }}>₹{Number(t.price || 0).toLocaleString('en-IN')}</strong>
    },
    { header: 'TAT', render: (t) => <span>{t.turnaroundHours || 6}h</span> },
    {
      header: 'Status',
      render: (t) => <StatusBadge status={t.isActive !== false ? 'active' : 'inactive'} />
    },
    {
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="edit" label="Edit" size="sm" onClick={() => handleOpenEditTest(t)} />
          <button
            type="button"
            className="btn btn-sm btn-light border"
            title={t.isActive !== false ? 'Deactivate' : 'Activate'}
            onClick={() => handleToggleTest(t)}
          >
            <IoToggleOutline size={15} />
          </button>
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteTestTarget(t)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Radiology & Imaging Suite"
        subtitle="Manage X-Ray, MRI, CT Scan, and Ultrasound scan rates, orders, and diagnostic imaging reports"
        actionButton={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button onClick={handleOpenAddTest} className="btn-secondary-custom d-flex align-items-center gap-1">
              <IoAddOutline size={18} /> Add Scan Rate
            </button>
            <button onClick={handleOpenAddOrder} className="btn-primary-custom d-flex align-items-center gap-1">
              <IoAddOutline size={18} /> Order Imaging Scan
            </button>
          </div>
        }
      />

      <div className="d-flex gap-2 mb-3">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={activeTab === 'orders' ? 'btn-primary-custom' : 'btn-secondary-custom'}
          style={{ padding: '0.45rem 1rem', fontSize: '0.84rem' }}
        >
          Imaging Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={activeTab === 'catalog' ? 'btn-primary-custom' : 'btn-secondary-custom'}
          style={{ padding: '0.45rem 1rem', fontSize: '0.84rem' }}
        >
          Scan Price Catalog ({tests.length})
        </button>
      </div>

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder={activeTab === 'orders' ? 'Search order # or body part...' : 'Search scan name, code, or body part...'}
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

        {activeTab === 'orders' ? (
          <DataTable columns={orderColumns} data={orders} loading={loading} emptyMessage="No radiology orders found." />
        ) : (
          <DataTable
            columns={catalogColumns}
            data={tests}
            loading={loading}
            emptyMessage="No fixed scan prices configured yet. Click '+ Add Scan Rate' to set rates for X-Ray, Ultrasound, CT Scan, or MRI."
          />
        )}
      </GlassCard>

      {/* Order Radiology Scan Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Order Radiology Scan" maxWidth="580px">
        <form onSubmit={handleCreateOrder}>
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
                {activeCatalogTests.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.scanName} ({t.modality}) — ₹{Number(t.price || 0).toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
              <small className="text-muted" style={{ fontSize: '0.74rem' }}>
                {activeCatalogTests.length > 0
                  ? 'Picking a catalog scan auto-fills Modality, Body Part, and Fixed Price.'
                  : 'Add scans in Scan Price Catalog tab to select fixed rates here.'}
              </small>
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Modality *</label>
              <select
                className="form-select-custom"
                disabled={Boolean(form.radiologyTestId)}
                value={form.modality}
                onChange={(e) => {
                  const nextMod = e.target.value;
                  setForm({ ...form, modality: nextMod, price: DEFAULT_MODALITY_RATES[nextMod] ?? form.price });
                }}
              >
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Fixed Fee (₹) *</label>
              <input
                type="number"
                min="0"
                required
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

            <div className="col-12">
              <label className="form-label-custom">Referring Doctor</label>
              <SearchableSelect
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                placeholder="Select doctor"
                options={doctors.map((d) => ({ value: d.user?._id, label: d.user?.name || d.name })).filter((o) => o.value)}
                getOptionValue={(o) => o.value}
                getOptionLabel={(o) => o.label}
                emptyText="No doctor found"
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Creating...' : 'Create Order'}</button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Scan Rate Modal */}
      <Modal
        isOpen={isTestModalOpen}
        onClose={() => setIsTestModalOpen(false)}
        title={editingTest ? 'Edit Scan Rate' : 'Add Fixed Scan Rate to Catalog'}
        maxWidth="540px"
      >
        <form onSubmit={handleSaveTest}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-custom">Scan / Study Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Chest X-Ray PA View"
                className="form-control-custom"
                value={testForm.scanName}
                onChange={(e) => setTestForm({ ...testForm, scanName: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Scan Code</label>
              <input
                type="text"
                placeholder="Auto-generated"
                className="form-control-custom"
                value={testForm.scanCode}
                onChange={(e) => setTestForm({ ...testForm, scanCode: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Modality *</label>
              <select
                className="form-select-custom"
                value={testForm.modality}
                onChange={(e) => {
                  const mod = e.target.value;
                  setTestForm((prev) => ({
                    ...prev,
                    modality: mod,
                    price: editingTest ? prev.price : (DEFAULT_MODALITY_RATES[mod] ?? prev.price)
                  }));
                }}
              >
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Fixed Price (₹) *</label>
              <input
                type="number"
                min="0"
                required
                className="form-control-custom"
                value={testForm.price}
                onChange={(e) => setTestForm({ ...testForm, price: e.target.value })}
              />
            </div>
            <div className="col-md-8">
              <label className="form-label-custom">Default Body Part / Region</label>
              <input
                type="text"
                placeholder="e.g. Chest, Brain, Whole Abdomen"
                className="form-control-custom"
                value={testForm.bodyPart}
                onChange={(e) => setTestForm({ ...testForm, bodyPart: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">TAT (Hours)</label>
              <input
                type="number"
                min="1"
                className="form-control-custom"
                value={testForm.turnaroundHours}
                onChange={(e) => setTestForm({ ...testForm, turnaroundHours: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Preparation / Notes</label>
              <input
                type="text"
                placeholder="e.g. Remove metallic objects, fasting 4 hrs"
                className="form-control-custom"
                value={testForm.notes}
                onChange={(e) => setTestForm({ ...testForm, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsTestModalOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : editingTest ? 'Update Rate' : 'Save Scan Rate'}</button>
          </div>
        </form>
      </Modal>

      <RadiologyCompleteModal
        order={completeOrder}
        onClose={() => setCompleteOrder(null)}
        onSuccess={fetchData}
      />

      <RadiologyReportModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTestTarget)}
        onClose={() => setDeleteTestTarget(null)}
        onConfirm={handleDeleteTest}
        title="Remove Scan Rate"
        message={`Remove "${deleteTestTarget?.scanName || ''}" from Radiology Scan Price Catalog?`}
        confirmText="Remove"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default RadiologyManagement;
