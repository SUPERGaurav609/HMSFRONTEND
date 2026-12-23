import React, { useState, useEffect } from 'react';
import { insuranceService, billingService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoRefreshOutline, IoSearchOutline } from 'react-icons/io5';

const INITIAL_FORM = {
  invoiceId: '',
  providerName: '',
  tpaName: '',
  policyNumber: '',
  claimType: 'Cashless',
  claimAmount: '',
  remarks: ''
};

const PatientInsurance = () => {
  const { toast } = useToast();
  const [claims, setClaims] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [viewingClaim, setViewingClaim] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [clmRes, invRes] = await Promise.all([
        insuranceService.getClaims({ status: statusFilter, search: search.trim() || undefined }),
        billingService.getInvoices({ limit: 100 }).catch(() => ({ data: { invoices: [] } }))
      ]);
      setClaims(clmRes.data?.claims || []);
      setInvoices(
        (invRes.data?.invoices || []).filter(
          (inv) => inv.status !== 'Refunded' && Math.max(0, Number(inv.amount || 0) - Number(inv.paidAmount || 0)) > 0
        )
      );
    } catch {
      toast.error('Failed to load your insurance claims.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSelectInvoice = (invoiceId) => {
    const selected = invoices.find((inv) => inv._id === invoiceId);
    const due = selected ? Math.max(0, Number(selected.amount || 0) - Number(selected.paidAmount || 0)) : 0;
    setForm((prev) => ({
      ...prev,
      invoiceId,
      claimAmount: selected && due > 0 ? String(due) : ''
    }));
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const claimAmount = Number(form.claimAmount);
    if (!form.providerName.trim() || !form.policyNumber.trim()) {
      toast.error('Insurance provider and policy number are required.');
      return;
    }
    if (!Number.isFinite(claimAmount) || claimAmount < 0.01) {
      toast.error('Enter a valid claim amount.');
      return;
    }
    if (Math.abs(claimAmount * 100 - Math.round(claimAmount * 100)) >= 0.000001) {
      toast.error('Claim amount cannot have more than 2 decimal places.');
      return;
    }
    setSubmitting(true);
    try {
      await insuranceService.createClaim({
        ...form,
        claimAmount
      });
      toast.success('Insurance claim request submitted for hospital TPA review.');
      setIsApplyOpen(false);
      setForm(INITIAL_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit insurance claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Claim #', render: (c) => <strong style={{ fontFamily: 'monospace' }}>{c.claimNumber}</strong> },
    {
      header: 'Provider & Policy',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{c.providerName}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
            {c.policyNumber} • {c.claimType}{c.tpaName ? ` (${c.tpaName})` : ''}
          </div>
        </div>
      )
    },
    {
      header: 'Linked Invoice',
      render: (c) => {
        const invNo = c.invoiceNumber || c.invoice?.invoiceNumber;
        if (!invNo) return <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>Pre-Auth / Standalone</span>;
        return (
          <div>
            <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.8rem', color: '#0369A1' }}>{invNo}</div>
            {c.settledWithBilling && (
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#059669' }}>Credited to Bill</span>
            )}
          </div>
        );
      }
    },
    { header: 'Claimed', render: (c) => <strong>₹{Number(c.claimAmount || 0).toLocaleString('en-IN')}</strong> },
    { header: 'Approved', render: (c) => <strong style={{ color: '#059669' }}>₹{Number(c.approvedAmount || 0).toLocaleString('en-IN')}</strong> },
    { header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (c) => <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingClaim(c)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="My Insurance & TPA Claims"
        subtitle="Apply for cashless or reimbursement insurance claims and track TPA approval & billing settlement"
        actionButton={
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="btn-secondary-custom d-flex align-items-center gap-1"
            >
              <IoRefreshOutline size={17} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setIsApplyOpen(true)}
              className="btn-primary-custom d-flex align-items-center gap-1"
            >
              <IoAddOutline size={18} /> Apply for Claim
            </button>
          </div>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchData();
              }}
              className="d-flex gap-2"
            >
              <input
                type="text"
                className="form-control-custom"
                placeholder="Search claim #, provider, policy #, or invoice..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </form>
          </div>
          <div className="col-12 col-md-4">
            <select
              className="form-select-custom"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">Status: All</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Settled">Settled</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={claims}
          loading={loading}
          emptyMessage="You have not submitted any insurance claims yet. Click 'Apply for Claim' to submit your policy details."
        />
      </GlassCard>

      {/* Apply Insurance Claim Modal */}
      <Modal
        isOpen={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        title="Apply for Insurance / TPA Claim"
        maxWidth="560px"
      >
        <form onSubmit={handleSubmitClaim}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Link Hospital Invoice (Optional)</label>
              <select
                className="form-select-custom"
                value={form.invoiceId}
                onChange={(e) => handleSelectInvoice(e.target.value)}
              >
                <option value="">-- Pre-Authorization / Apply Without Selecting Invoice --</option>
                {invoices.map((inv) => {
                  const due = Math.max(0, Number(inv.amount || 0) - Number(inv.paidAmount || 0));
                  return (
                    <option key={inv._id} value={inv._id}>
                      {inv.invoiceNumber} • {inv.category} • Total ₹{inv.amount} (Due: ₹{due} • {inv.status})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Insurance Provider *</label>
              <input
                type="text"
                required
                placeholder="e.g. Star Health, Aditya Birla, HDFC Ergo"
                className="form-control-custom"
                value={form.providerName}
                onChange={(e) => setForm({ ...form, providerName: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">TPA Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. MediAssist, Raksha TPA"
                className="form-control-custom"
                value={form.tpaName}
                onChange={(e) => setForm({ ...form, tpaName: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Policy Number *</label>
              <input
                type="text"
                required
                placeholder="Enter policy #"
                className="form-control-custom"
                value={form.policyNumber}
                onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Claim Type</label>
              <select
                className="form-select-custom"
                value={form.claimType}
                onChange={(e) => setForm({ ...form, claimType: e.target.value })}
              >
                <option value="Cashless">Cashless</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Claim Amount (₹) *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="form-control-custom"
                value={form.claimAmount}
                onChange={(e) => setForm({ ...form, claimAmount: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Notes / Treatment Details (Optional)</label>
              <textarea
                rows={2}
                maxLength={500}
                placeholder="e.g. IPD admission / surgery cashless request"
                className="form-control-custom"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsApplyOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Claim Details Modal */}
      <Modal
        isOpen={Boolean(viewingClaim)}
        onClose={() => setViewingClaim(null)}
        title={`Claim Status • ${viewingClaim?.claimNumber || ''}`}
        maxWidth="540px"
      >
        {viewingClaim && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-8">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Insurance Provider</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>{viewingClaim.providerName}</div>
                {viewingClaim.tpaName && <div style={{ fontSize: '0.78rem', color: '#64748B' }}>TPA: {viewingClaim.tpaName}</div>}
              </div>
              <div className="col-4 text-end">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>Status</div>
                <StatusBadge status={viewingClaim.status} />
              </div>

              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Policy Number</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 700 }}>{viewingClaim.policyNumber}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Claim Type</div>
                <div style={{ fontWeight: 700 }}>{viewingClaim.claimType}</div>
              </div>

              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Claimed</div>
                <div style={{ fontWeight: 800 }}>₹{Number(viewingClaim.claimAmount || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Approved</div>
                <div style={{ fontWeight: 800, color: '#059669' }}>₹{Number(viewingClaim.approvedAmount || 0).toLocaleString('en-IN')}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Balance / Co-Pay</div>
                <div style={{ fontWeight: 700, color: '#475569' }}>
                  ₹{Math.max(0, Number(viewingClaim.claimAmount || 0) - Number(viewingClaim.approvedAmount || 0)).toLocaleString('en-IN')}
                </div>
              </div>

              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Linked Hospital Invoice</div>
                {viewingClaim.invoiceNumber || viewingClaim.invoice?.invoiceNumber ? (
                  <div>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0369A1' }}>
                      {viewingClaim.invoiceNumber || viewingClaim.invoice?.invoiceNumber}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: viewingClaim.settledWithBilling ? '#059669' : '#D97706', fontWeight: 600 }}>
                      {viewingClaim.settledWithBilling ? 'Credited to Your Bill' : 'Pending Settlement'}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.82rem', color: '#64748B' }}>Not Linked Yet</div>
                )}
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Submitted Date</div>
                <div style={{ fontSize: '0.82rem', color: '#334155' }}>
                  {viewingClaim.createdAt ? new Date(viewingClaim.createdAt).toLocaleDateString('en-IN') : '—'}
                </div>
              </div>
            </div>

            {viewingClaim.remarks && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Remarks</div>
                <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.84rem' }}>
                  {viewingClaim.remarks}
                </div>
              </div>
            )}

            <div className="d-flex justify-content-end">
              <button type="button" onClick={() => setViewingClaim(null)} className="btn-secondary-custom">Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PatientInsurance;
