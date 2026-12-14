import React, { useState, useEffect } from 'react';
import { insuranceService, patientService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import SearchableSelect from '../../components/common/SearchableSelect';

const InsuranceManagement = () => {
  const { toast } = useToast();
  const [claims, setClaims] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [approveClaim, setApproveClaim] = useState(null);
  const [approveForm, setApproveForm] = useState({ approvedAmount: '', remarks: '' });
  const [approving, setApproving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientId: '',
    providerName: '',
    tpaName: '',
    policyNumber: '',
    claimType: 'Cashless',
    claimAmount: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [clmRes, patRes] = await Promise.all([
        insuranceService.getClaims({ status: statusFilter, search }),
        patientService.getPatients({ limit: 100 })
      ]);
      setClaims(clmRes.data?.claims || []);
      setPatients(patRes.data?.patients || []);
    } catch (err) {
      toast.error('Failed to load insurance claims.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const claimAmount = Number(form.claimAmount);
    if (!form.patientId || !form.providerName.trim() || !form.policyNumber.trim()) {
      toast.error('Patient, provider, and policy number are required.');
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
      await insuranceService.createClaim(form);
      toast.success('Insurance claim submitted.');
      setIsAddOpen(false);
      setForm({ patientId: '', providerName: '', tpaName: '', policyNumber: '', claimType: 'Cashless', claimAmount: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, status, claimAmount) => {
    try {
      await insuranceService.updateClaim(id, {
        status,
        approvedAmount: status === 'Settled' ? claimAmount : 0
      });
      toast.success(`Claim marked as ${status}.`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update claim.');
    }
  };

  const handleOpenApproveModal = (claim) => {
    setApproveClaim(claim);
    setApproveForm({
      approvedAmount: String(claim.claimAmount || ''),
      remarks: claim.remarks || ''
    });
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approveClaim) return;
    const approvedAmount = Number(approveForm.approvedAmount);
    if (!Number.isFinite(approvedAmount) || approvedAmount <= 0 || approvedAmount > approveClaim.claimAmount) {
      toast.error('Approved amount must be greater than zero and cannot exceed the claimed amount.');
      return;
    }
    if (Math.abs(approvedAmount * 100 - Math.round(approvedAmount * 100)) >= 0.000001) {
      toast.error('Approved amount cannot have more than 2 decimal places.');
      return;
    }
    try {
      setApproving(true);
      await insuranceService.updateClaim(approveClaim._id, {
        status: 'Approved',
        approvedAmount,
        remarks: approveForm.remarks.trim()
      });
      toast.success('Claim marked as Approved.');
      setApproveClaim(null);
      setApproveForm({ approvedAmount: '', remarks: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve claim.');
    } finally {
      setApproving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await insuranceService.deleteClaim(id);
      toast.success('Claim deleted.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete claim.');
    }
  };

  const columns = [
    { header: 'Claim #', render: (c) => <strong style={{ fontFamily: 'monospace' }}>{c.claimNumber}</strong> },
    { header: 'Patient', render: (c) => <strong>{c.patient?.name || 'Patient'}</strong> },
    {
      header: 'Provider & Policy',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 700 }}>{c.providerName}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{c.policyNumber} • {c.claimType}</div>
        </div>
      )
    },
    { header: 'Claimed', render: (c) => <strong>₹{c.claimAmount?.toLocaleString('en-IN')}</strong> },
    { header: 'Approved', render: (c) => <span className="text-success fw-bold">₹{c.approvedAmount?.toLocaleString('en-IN')}</span> },
    { header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {c.status === 'Submitted' && (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => handleStatusUpdate(c._id, 'Under Review', c.claimAmount)}>
                Review
              </button>
              <button className="btn btn-sm btn-success" onClick={() => handleOpenApproveModal(c)}>
                Approve
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => handleStatusUpdate(c._id, 'Rejected', c.claimAmount)}>
                Reject
              </button>
            </>
          )}
          {c.status === 'Under Review' && (
            <>
              <button className="btn btn-sm btn-success" onClick={() => handleOpenApproveModal(c)}>
                Approve
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => handleStatusUpdate(c._id, 'Rejected', c.claimAmount)}>
                Reject
              </button>
            </>
          )}
          {c.status === 'Approved' && (
            <button className="btn btn-sm btn-primary" onClick={() => handleStatusUpdate(c._id, 'Settled', c.approvedAmount || c.claimAmount)}>
              Settle
            </button>
          )}
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(c._id)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Insurance & TPA Desk"
        subtitle="Manage cashless authorizations, insurance claims, and TPA settlements"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Submit Claim
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input type="text" placeholder="Search claim #, provider, or policy..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-control-custom" />
              <button type="button" onClick={fetchData} className="btn-secondary-custom"><IoSearchOutline size={16} /></button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
              <option value="All">Status: All</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Settled">Settled</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={claims} loading={loading} emptyMessage="No insurance claims found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Submit Insurance / TPA Claim" maxWidth="560px">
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
              <label className="form-label-custom">Insurance Provider *</label>
              <input type="text" required placeholder="e.g. Star Health, HDFC Ergo" className="form-control-custom" value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">TPA Name</label>
              <input type="text" placeholder="e.g. MediAssist" className="form-control-custom" value={form.tpaName} onChange={(e) => setForm({ ...form, tpaName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Policy Number *</label>
              <input type="text" required className="form-control-custom" value={form.policyNumber} onChange={(e) => setForm({ ...form, policyNumber: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Claim Type</label>
              <select className="form-select-custom" value={form.claimType} onChange={(e) => setForm({ ...form, claimType: e.target.value })}>
                <option value="Cashless">Cashless</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Claim Amount (₹) *</label>
              <input type="number" required min="0" className="form-control-custom" value={form.claimAmount} onChange={(e) => setForm({ ...form, claimAmount: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Submitting...' : 'Submit Claim'}</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!approveClaim}
        onClose={() => setApproveClaim(null)}
        title={`Approve Insurance Claim • ${approveClaim?.claimNumber || ''}`}
        maxWidth="500px"
      >
        <form onSubmit={handleApproveSubmit}>
          <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
            <div><strong>Patient:</strong> {approveClaim?.patient?.name || 'Patient'}</div>
            <div><strong>Provider:</strong> {approveClaim?.providerName} ({approveClaim?.policyNumber})</div>
            <div><strong>Claimed Amount:</strong> ₹{approveClaim?.claimAmount?.toLocaleString('en-IN')}</div>
          </div>

          <div className="mb-3">
            <label className="form-label-custom">
              Approved Amount (₹, max ₹{approveClaim?.claimAmount?.toLocaleString('en-IN')}) *
            </label>
            <input
              type="number"
              required
              min="0.01"
              max={approveClaim?.claimAmount}
              step="0.01"
              className="form-control-custom"
              value={approveForm.approvedAmount}
              onChange={(e) => setApproveForm({ ...approveForm, approvedAmount: e.target.value })}
            />
          </div>

          <div className="mb-3">
            <label className="form-label-custom">Approval / TPA Remarks (Optional)</label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="e.g. Cashless authorization approved by TPA"
              className="form-control-custom"
              value={approveForm.remarks}
              onChange={(e) => setApproveForm({ ...approveForm, remarks: e.target.value })}
            />
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" onClick={() => setApproveClaim(null)} className="btn-secondary-custom">
              Cancel
            </button>
            <button type="submit" disabled={approving} className="btn-primary-custom">
              {approving ? 'Approving...' : 'Approve Claim'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InsuranceManagement;
