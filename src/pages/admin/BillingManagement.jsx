import React, { useState, useEffect } from 'react';
import { billingService, patientService, settingService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { printInvoiceReceiptA4 } from '../../utils/printA4Document';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import InvoiceDetailModal from '../../components/common/InvoiceDetailModal';
import { IoAddOutline, IoSearchOutline, IoPrintOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const isValidMoney = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && Math.abs(number * 100 - Math.round(number * 100)) < 0.000001;
};

const BillingManagement = () => {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [hospitalSettings, setHospitalSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentModal, setPaymentModal] = useState({ open: false, invoice: null });
  const [refundModal, setRefundModal] = useState({ open: false, invoice: null });
  const [viewInvoice, setViewInvoice] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount: '', paymentMethod: 'Cash', reference: '', note: '' });
  const [refundForm, setRefundForm] = useState({ amount: '', paymentMethod: 'Cash', reference: '', reason: '' });

  // Auto-calculated patient charges & insurance coverage state
  const [patientCharges, setPatientCharges] = useState([]);
  const [selectedChargeIds, setSelectedChargeIds] = useState([]);
  const [patientClaims, setPatientClaims] = useState([]);
  const [selectedClaimId, setSelectedClaimId] = useState('');
  const [loadingCharges, setLoadingCharges] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    category: 'OPD',
    description: '',
    amount: '',
    paidAmount: '',
    paymentMethod: 'Cash'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, patRes, setRes] = await Promise.all([
        billingService.getInvoices({ category: categoryFilter, search }),
        patientService.getPatients({ limit: 100 }),
        settingService.getSettings().catch(() => ({ data: { settings: null } }))
      ]);
      setInvoices(invRes.data?.invoices || []);
      setPatients(patRes.data?.patients || []);
      setHospitalSettings(setRes.data?.settings || null);
    } catch (err) {
      toast.error('Failed to load billing invoices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [categoryFilter]);

  const applySelectedChargesToForm = (chargesList, selectedIds) => {
    const picked = chargesList.filter((c) => selectedIds.includes(c.sourceId));
    if (picked.length === 0) {
      setForm((prev) => ({ ...prev, amount: '', description: '' }));
      return;
    }
    const totalSum = Math.round((picked.reduce((s, c) => s + Number(c.amount || 0), 0) + Number.EPSILON) * 100) / 100;
    const kinds = [...new Set(picked.map((c) => c.kind))];
    const autoCategory = kinds.length > 1 ? 'Consolidated' : (kinds[0] || 'OPD');
    const autoDesc = picked.map((c) => c.label).join(' + ').slice(0, 950);

    setForm((prev) => ({
      ...prev,
      category: autoCategory,
      amount: String(totalSum),
      description: autoDesc
    }));
  };

  const handleSelectPatient = async (patientId) => {
    setForm((prev) => ({ ...prev, patientId }));
    setPatientCharges([]);
    setSelectedChargeIds([]);
    setPatientClaims([]);
    setSelectedClaimId('');
    if (!patientId) {
      setForm((prev) => ({ ...prev, amount: '', description: '' }));
      return;
    }
    try {
      setLoadingCharges(true);
      const res = await billingService.getPatientCharges(patientId);
      const charges = res.data?.charges || [];
      setPatientCharges(charges);
      setPatientClaims(res.data?.insuranceClaims || []);
      const unbilledIds = charges
        .filter((c) => !c.alreadyBilled && (!c.editableAmount || Number(c.amount || 0) > 0))
        .map((c) => c.sourceId);
      setSelectedChargeIds(unbilledIds);
      applySelectedChargesToForm(charges, unbilledIds);
    } catch (err) {
      toast.error('Could not fetch patient pending charges automatically.');
    } finally {
      setLoadingCharges(false);
    }
  };

  const toggleChargeSelection = (sourceId) => {
    const updated = selectedChargeIds.includes(sourceId)
      ? selectedChargeIds.filter((id) => id !== sourceId)
      : [...selectedChargeIds, sourceId];
    setSelectedChargeIds(updated);
    applySelectedChargesToForm(patientCharges, updated);
  };

  const handleChargeAmountChange = (sourceId, rawValue) => {
    const numVal = rawValue === '' ? 0 : Number(rawValue);
    const cleanAmount = Number.isFinite(numVal) && numVal >= 0 ? numVal : 0;
    const updatedCharges = patientCharges.map((c) =>
      c.sourceId === sourceId ? { ...c, amount: cleanAmount, rawAmount: rawValue } : c
    );
    setPatientCharges(updatedCharges);

    let nextSelected = selectedChargeIds;
    if (cleanAmount > 0 && !selectedChargeIds.includes(sourceId)) {
      nextSelected = [...selectedChargeIds, sourceId];
      setSelectedChargeIds(nextSelected);
    } else if (cleanAmount <= 0 && selectedChargeIds.includes(sourceId)) {
      nextSelected = selectedChargeIds.filter((id) => id !== sourceId);
      setSelectedChargeIds(nextSelected);
    }
    applySelectedChargesToForm(updatedCharges, nextSelected);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const amount = Number(form.amount);
    const paidAmount = Number(form.paidAmount || 0);
    if (!form.patientId) {
      toast.error('Please select a patient.');
      return;
    }
    const invalidEditableCharge = patientCharges.find(
      (c) => selectedChargeIds.includes(c.sourceId) && c.editableAmount && Number(c.amount || 0) <= 0
    );
    if (invalidEditableCharge) {
      toast.error(`Please enter a valid ₹ charge for ${invalidEditableCharge.kind} before generating the bill.`);
      return;
    }
    if (form.description.trim().length < 3) {
      toast.error('Description must be at least 3 characters.');
      return;
    }
    if (!isValidMoney(amount) || amount < 0.01) {
      toast.error('Enter a valid invoice amount.');
      return;
    }
    if (!isValidMoney(paidAmount) || paidAmount < 0 || paidAmount > amount) {
      toast.error('Paid amount must be between 0 and the total amount.');
      return;
    }
    setSubmitting(true);
    try {
      const billedItems = patientCharges
        .filter((c) => selectedChargeIds.includes(c.sourceId))
        .map((c) => ({
          kind: c.kind,
          sourceId: c.sourceId,
          label: c.label,
          amount: c.amount
        }));
      await billingService.createInvoice({
        ...form,
        billedItems,
        ...(selectedClaimId ? { insuranceClaimId: selectedClaimId } : {})
      });
      toast.success(selectedClaimId ? 'Invoice generated & Insurance claim settled!' : 'Invoice generated.');
      setIsAddOpen(false);
      setPatientCharges([]);
      setSelectedChargeIds([]);
      setPatientClaims([]);
      setSelectedClaimId('');
      setForm({ patientId: '', category: 'OPD', description: '', amount: '', paidAmount: '', paymentMethod: 'Cash' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  const openPayment = (invoice) => {
    const outstanding = Math.max(0, invoice.amount - invoice.paidAmount);
    setPaymentModal({ open: true, invoice });
    setPaymentForm({ amount: outstanding ? String(outstanding) : '', paymentMethod: invoice.paymentMethod || 'Cash', reference: '', note: '' });
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const invoice = paymentModal.invoice;
    const amount = Number(paymentForm.amount);
    const outstanding = Math.max(0, invoice.amount - invoice.paidAmount);
    if (!isValidMoney(amount) || amount <= 0) {
      toast.error('Enter a valid payment amount with at most 2 decimal places.');
      return;
    }
    if (amount > outstanding) {
      toast.error(`Payment cannot exceed ₹${outstanding}.`);
      return;
    }
    setSubmitting(true);
    try {
      await billingService.recordPayment(invoice._id, paymentForm);
      toast.success('Payment recorded.');
      setPaymentModal({ open: false, invoice: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const openRefund = (invoice) => {
    const refundable = Math.max(0, invoice.paidAmount - (invoice.refundedAmount || 0));
    setRefundModal({ open: true, invoice });
    setRefundForm({ amount: String(refundable), paymentMethod: invoice.paymentMethod || 'Cash', reference: '', reason: '' });
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const invoice = refundModal.invoice;
    const amount = Number(refundForm.amount);
    const refundable = Math.max(0, invoice.paidAmount - (invoice.refundedAmount || 0));
    if (!isValidMoney(amount) || amount <= 0) {
      toast.error('Enter a valid refund amount with at most 2 decimal places.');
      return;
    }
    if (amount > refundable) {
      toast.error(`Refund cannot exceed ₹${refundable}.`);
      return;
    }
    if (refundForm.reason.trim().length < 3) {
      toast.error('Refund reason is required.');
      return;
    }
    setSubmitting(true);
    try {
      await billingService.refundInvoice(invoice._id, refundForm);
      toast.success('Refund recorded.');
      setRefundModal({ open: false, invoice: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record refund.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await billingService.deleteInvoice(id);
      toast.success('Invoice deleted.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete invoice.');
    }
  };

  const columns = [
    { header: 'Invoice #', render: (i) => <strong style={{ fontFamily: 'monospace' }}>{i.invoiceNumber}</strong> },
    { header: 'Patient', render: (i) => <strong>{i.patient?.name || 'Patient'}</strong> },
    { header: 'Category', render: (i) => <span className="badge bg-light text-dark border">{i.category}</span> },
    {
      header: 'Description',
      render: (i) => (
        <div
          title={i.description}
          style={{
            maxWidth: '230px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: '0.84rem',
            color: '#334155'
          }}
        >
          {i.billedItems?.length > 1 && (
            <span
              className="me-1"
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '0.1rem 0.4rem',
                borderRadius: '4px',
                backgroundColor: '#E0F2FE',
                color: '#0369A1'
              }}
            >
              {i.billedItems.length} items
            </span>
          )}
          {i.description}
        </div>
      )
    },
    { header: 'Amount', render: (i) => <strong>₹{i.amount?.toLocaleString('en-IN')}</strong> },
    { header: 'Paid', render: (i) => <span className="text-success fw-bold">₹{i.paidAmount?.toLocaleString('en-IN')}</span> },
    {
      header: 'Outstanding',
      render: (i) => <strong className={i.amount - i.paidAmount > 0 ? 'text-danger' : 'text-success'}>
        ₹{Math.max(0, i.amount - i.paidAmount).toLocaleString('en-IN')}
      </strong>
    },
    {
      header: 'Generated By',
      render: (i) => {
        const genName = i.createdByName || i.createdBy?.name || 'Hospital Desk';
        const genRole = i.createdByRole || i.createdBy?.role || '';
        return (
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0F172A' }}>{genName}</div>
            {genRole && (
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  backgroundColor: '#F1F5F9',
                  color: '#475569'
                }}
              >
                {genRole}
              </span>
            )}
          </div>
        );
      }
    },
    { header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (i) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewInvoice(i)} />
          <button
            type="button"
            className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
            onClick={() => printInvoiceReceiptA4({ invoice: i, hospitalSettings })}
            style={{ fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#F0FDF4', color: '#059669', borderColor: '#A7F3D0' }}
          >
            <IoPrintOutline size={14} /> Print
          </button>
          {i.status !== 'Refunded' && i.paidAmount < i.amount && (
            <button className="btn btn-sm btn-success" onClick={() => openPayment(i)}>
              Payment
            </button>
          )}
          {i.paidAmount > (i.refundedAmount || 0) && i.status !== 'Refunded' && (
            <button className="btn btn-sm btn-warning" onClick={() => openRefund(i)}>
              Refund
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(i._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Billing & Invoice Management"
        subtitle="Manage OPD, IPD, Lab, Radiology, and OT invoices, payments, and refunds"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Generate Invoice
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search invoice # or description..."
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
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="form-select-custom">
              <option value="All">Category: All</option>
              <option value="Consolidated">Consolidated</option>
              <option value="OPD">OPD</option>
              <option value="IPD">IPD</option>
              <option value="Lab">Lab</option>
              <option value="Radiology">Radiology</option>
              <option value="Blood Bank">Blood Bank</option>
              <option value="OT">OT</option>
              <option value="Ambulance">Ambulance</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={invoices} loading={loading} emptyMessage="No invoices found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Generate Hospital Invoice" maxWidth="680px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Patient *</label>
              <SearchableSelect
                required
                value={form.patientId}
                onChange={(e) => handleSelectPatient(e.target.value)}
                placeholder="Select patient"
                options={patients.map((p) => ({
                  value: p.user?._id,
                  label: `${p.user?.name || 'Unnamed Patient'}${p.user?.phone ? ` • ${p.user.phone}` : ''}`
                })).filter((option) => option.value)}
                getOptionValue={(option) => option.value}
                getOptionLabel={(option) => option.label}
                emptyText="No patient found"
              />
            </div>

            {form.patientId && (
              <div className="col-12">
                <div className="p-3 rounded" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0369A1' }}>
                      Auto-Calculated Charges (OPD, Lab, Radiology, Blood Bank, IPD, OT & Ambulance)
                    </span>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0F766E' }}>
                      {selectedChargeIds.length} item(s) selected
                    </span>
                  </div>
                  {loadingCharges ? (
                    <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Fetching OPD, Lab, Radiology, Blood Bank, IPD, OT & Ambulance charges...</div>
                  ) : patientCharges.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                      No pending OPD, Lab, Radiology, Blood Bank, IPD, OT, or Ambulance charges found for this patient. You can enter an amount manually below.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-1.5" style={{ maxHeight: '210px', overflowY: 'auto' }}>
                      {patientCharges.map((ch) => {
                        const checked = selectedChargeIds.includes(ch.sourceId);
                        return (
                          <div
                            key={ch.sourceId}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.5rem',
                              padding: '0.4rem 0.55rem',
                              borderRadius: '6px',
                              backgroundColor: checked ? '#F0FDF4' : '#FFFFFF',
                              border: checked ? '1px solid #86EFAC' : '1px solid #E2E8F0',
                              fontSize: '0.8rem'
                            }}
                          >
                            <label
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                margin: 0,
                                cursor: 'pointer',
                                flex: 1,
                                minWidth: 0
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleChargeSelection(ch.sourceId)}
                              />
                              <span style={{ fontWeight: 600, color: '#0F172A' }}>{ch.label}</span>
                              {ch.alreadyBilled && (
                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '4px',
                                    backgroundColor: '#DCFCE7',
                                    color: '#15803D',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  Billed ({ch.invoiceNumber})
                                </span>
                              )}
                            </label>
                            {ch.editableAmount ? (
                              <div className="d-flex align-items-center gap-1" style={{ flexShrink: 0 }}>
                                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0369A1' }}>₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="Enter ₹"
                                  value={ch.rawAmount !== undefined ? ch.rawAmount : (ch.amount > 0 ? ch.amount : '')}
                                  onChange={(e) => handleChargeAmountChange(ch.sourceId, e.target.value)}
                                  className="form-control form-control-sm"
                                  style={{ width: '96px', fontWeight: 700, fontSize: '0.8rem' }}
                                />
                              </div>
                            ) : (
                              <strong style={{ color: '#0369A1', whiteSpace: 'nowrap' }}>
                                ₹{Number(ch.amount || 0).toLocaleString('en-IN')}
                              </strong>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {form.patientId && patientClaims.length > 0 && (
              <div className="col-12">
                <div className="p-2.5 rounded" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: '0.8rem' }}>
                  <div className="fw-bold mb-1" style={{ color: '#1D4ED8' }}>
                    Insurance / TPA Coverage Detected ({patientClaims.length})
                  </div>
                  <div className="d-flex flex-column gap-1">
                    {patientClaims.map((clm) => {
                      const canApply = clm.status === 'Approved' && !clm.settledWithBilling && !clm.invoice;
                      const isPicked = selectedClaimId === clm._id;
                      return (
                        <div
                          key={clm._id}
                          className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 rounded bg-white border"
                        >
                          <div>
                            <strong style={{ fontFamily: 'monospace' }}>{clm.claimNumber}</strong> • {clm.providerName} ({clm.claimType})
                            <div style={{ fontSize: '0.73rem', color: '#475569' }}>
                              Claimed: ₹{Number(clm.claimAmount || 0).toLocaleString('en-IN')} • Approved: <strong>₹{Number(clm.approvedAmount || 0).toLocaleString('en-IN')}</strong>
                              {clm.invoiceNumber ? ` • Linked: ${clm.invoiceNumber}` : ''}
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <StatusBadge status={clm.status} />
                            {canApply && (
                              <label className="d-flex align-items-center gap-1 mb-0" style={{ cursor: 'pointer', fontWeight: 700, color: '#059669' }}>
                                <input
                                  type="checkbox"
                                  checked={isPicked}
                                  onChange={() => {
                                    const nextId = isPicked ? '' : clm._id;
                                    setSelectedClaimId(nextId);
                                    if (nextId) {
                                      setForm((prev) => ({ ...prev, paymentMethod: 'Insurance' }));
                                    }
                                  }}
                                />
                                Apply Claim
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {selectedClaimId && (
                    <div className="mt-1 fw-bold" style={{ fontSize: '0.75rem', color: '#059669' }}>
                      Selected approved claim will automatically credit towards this invoice & mark the claim Settled!
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="col-md-6">
              <label className="form-label-custom">Category</label>
              <select className="form-select-custom" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Consolidated">Consolidated</option>
                <option value="OPD">OPD</option>
                <option value="IPD">IPD</option>
                <option value="Lab">Lab</option>
                <option value="Radiology">Radiology</option>
                <option value="Blood Bank">Blood Bank</option>
                <option value="OT">OT</option>
                <option value="Ambulance">Ambulance</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Payment Method</label>
              <select className="form-select-custom" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="UPI">UPI</option>
                <option value="Insurance">Insurance</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Total Amount (₹) *</label>
              <input type="number" step="0.01" required min="0" className="form-control-custom" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="col-md-6">
              <div className="d-flex justify-content-between align-items-center">
                <label className="form-label-custom mb-0">Paid Amount (₹)</label>
                {Number(form.amount) > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, paidAmount: String(prev.amount) }))}
                    className="btn btn-sm btn-link p-0 text-decoration-none"
                    style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669' }}
                  >
                    Pay Full (₹{form.amount})
                  </button>
                )}
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                max={Number(form.amount || 0) > 0 ? Number(form.amount) : undefined}
                className="form-control-custom mt-1"
                value={form.paidAmount}
                onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
              />
              {Number(form.amount) > 0 && Number(form.paidAmount) > Number(form.amount) && (
                <div style={{ fontSize: '0.73rem', color: '#DC2626', fontWeight: 600, marginTop: '3px' }}>
                  Paid amount ₹{Number(form.amount).toLocaleString('en-IN')} se zyada nahi ho sakta.
                </div>
              )}
            </div>
            <div className="col-12">
              <label className="form-label-custom">Description *</label>
              <input type="text" required placeholder="e.g. Cardiology Consultation + ECG" className="form-control-custom" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Generating...' : 'Generate Invoice'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={paymentModal.open} onClose={() => setPaymentModal({ open: false, invoice: null })} title="Record Invoice Payment" maxWidth="480px">
        {(() => {
          const outstanding = Math.max(0, (paymentModal.invoice?.amount || 0) - (paymentModal.invoice?.paidAmount || 0));
          const isOverPayment = Number(paymentForm.amount) > outstanding;
          return (
            <form onSubmit={handlePayment}>
              <div className="alert alert-info py-2">
                Outstanding: <strong>₹{outstanding.toLocaleString('en-IN')}</strong>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label-custom">Payment Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    max={outstanding > 0 ? outstanding : undefined}
                    step="0.01"
                    className="form-control-custom"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  />
                  {isOverPayment && (
                    <div style={{ fontSize: '0.73rem', color: '#DC2626', fontWeight: 600, marginTop: '3px' }}>
                      Outstanding ₹{outstanding.toLocaleString('en-IN')} se zyada payment nahi kar sakte.
                    </div>
                  )}
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Payment Method *</label>
                  <select className="form-select-custom" value={paymentForm.paymentMethod} onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label-custom">Reference / Transaction ID</label>
                  <input type="text" maxLength="100" className="form-control-custom" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label-custom">Note</label>
                  <textarea maxLength="300" rows="2" className="form-control-custom" value={paymentForm.note} onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" disabled={submitting} onClick={() => setPaymentModal({ open: false, invoice: null })} className="btn-secondary-custom">Cancel</button>
                <button type="submit" disabled={submitting || isOverPayment} className="btn-primary-custom">{submitting ? 'Recording...' : 'Record Payment'}</button>
              </div>
            </form>
          );
        })()}
      </Modal>

      <Modal isOpen={refundModal.open} onClose={() => setRefundModal({ open: false, invoice: null })} title="Record Invoice Refund" maxWidth="480px">
        {(() => {
          const refundable = Math.max(0, (refundModal.invoice?.paidAmount || 0) - (refundModal.invoice?.refundedAmount || 0));
          const isOverRefund = Number(refundForm.amount) > refundable;
          return (
            <form onSubmit={handleRefund}>
              <div className="alert alert-warning py-2">
                Refundable: <strong>₹{refundable.toLocaleString('en-IN')}</strong>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label-custom">Refund Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    max={refundable > 0 ? refundable : undefined}
                    step="0.01"
                    className="form-control-custom"
                    value={refundForm.amount}
                    onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                  />
                  {isOverRefund && (
                    <div style={{ fontSize: '0.73rem', color: '#DC2626', fontWeight: 600, marginTop: '3px' }}>
                      Refundable ₹{refundable.toLocaleString('en-IN')} se zyada refund nahi ho sakta.
                    </div>
                  )}
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Refund Method *</label>
                  <select className="form-select-custom" value={refundForm.paymentMethod} onChange={(e) => setRefundForm({ ...refundForm, paymentMethod: e.target.value })}>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label-custom">Reference / Transaction ID</label>
                  <input type="text" maxLength="100" className="form-control-custom" value={refundForm.reference} onChange={(e) => setRefundForm({ ...refundForm, reference: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label-custom">Refund Reason *</label>
                  <textarea required maxLength="300" rows="2" className="form-control-custom" value={refundForm.reason} onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" disabled={submitting} onClick={() => setRefundModal({ open: false, invoice: null })} className="btn-secondary-custom">Cancel</button>
                <button type="submit" disabled={submitting || isOverRefund} className="btn-primary-custom">{submitting ? 'Recording...' : 'Record Refund'}</button>
              </div>
            </form>
          );
        })()}
      </Modal>
      <InvoiceDetailModal
        invoice={viewInvoice}
        onClose={() => setViewInvoice(null)}
        hospitalSettings={hospitalSettings}
      />
    </div>
  );
};

export default BillingManagement;
