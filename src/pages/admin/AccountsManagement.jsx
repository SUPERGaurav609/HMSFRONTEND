import React, { useState, useEffect } from 'react';
import { accountsService, settingService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { printAccountsStatementA4 } from '../../utils/printA4Document';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { IoAddOutline, IoSearchOutline, IoPrintOutline, IoDownloadOutline } from 'react-icons/io5';
import { MdAccountBalanceWallet, MdTrendingUp, MdTrendingDown } from 'react-icons/md';

const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank', 'Bank Transfer', 'Insurance'];

const INCOME_CATEGORIES = [
  'OPD Collection',
  'IPD Collection',
  'Lab & Diagnostics',
  'Pharmacy Sale',
  'Insurance / TPA Settlement',
  'Ambulance / OT Collection',
  'Other Income'
];

const EXPENSE_CATEGORIES = [
  'Staff Salary & Payroll',
  'Medical Supplies & Store',
  'Electricity & Water',
  'Facility Rent',
  'Equipment Maintenance',
  'Lab Reagents & Consumables',
  'Housekeeping & Security',
  'Vendor / Pharmacy Purchase',
  'Other Expense'
];

const todayIso = () => new Date().toISOString().slice(0, 10);
const monthStartIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

const INITIAL_FORM = {
  type: 'Income',
  category: '',
  amount: '',
  paymentMode: 'Cash',
  entryDate: todayIso(),
  referenceNumber: '',
  description: ''
};

const AccountsManagement = () => {
  const { toast } = useToast();
  const [entries, setEntries] = useState([]);
  const [hospitalSettings, setHospitalSettings] = useState(null);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    modeSummary: {
      Cash: { income: 0, expense: 0, net: 0 },
      UPI: { income: 0, expense: 0, net: 0 },
      Card: { income: 0, expense: 0, net: 0 },
      Bank: { income: 0, expense: 0, net: 0 },
      Insurance: { income: 0, expense: 0, net: 0 }
    }
  });
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [viewingEntry, setViewingEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [res, setRes] = await Promise.all([
        accountsService.getEntries({
          type: typeFilter,
          paymentMode: modeFilter,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          search: search.trim() || undefined
        }),
        settingService.getSettings().catch(() => ({ data: { settings: null } }))
      ]);
      setEntries(res.data?.entries || []);
      if (res.data?.summary) {
        setSummary(res.data.summary);
      }
      setHospitalSettings(setRes.data?.settings || null);
    } catch {
      toast.error('Failed to load accounts ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [typeFilter, modeFilter, fromDate, toDate]);

  const applyDatePreset = (preset) => {
    if (preset === 'today') {
      const t = todayIso();
      setFromDate(t);
      setToDate(t);
    } else if (preset === 'month') {
      setFromDate(monthStartIso());
      setToDate(todayIso());
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const openAddModal = () => {
    setEditingEntry(null);
    setForm({ ...INITIAL_FORM, entryDate: todayIso() });
    setIsFormOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setForm({
      type: entry.type || 'Income',
      category: entry.category || '',
      amount: entry.amount ?? '',
      paymentMode: entry.paymentMode || 'Cash',
      entryDate: entry.entryDate ? new Date(entry.entryDate).toISOString().slice(0, 10) : todayIso(),
      referenceNumber: entry.referenceNumber || '',
      description: entry.description || ''
    });
    setIsFormOpen(true);
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const amount = Number(form.amount);
    if (!form.category.trim() || form.category.trim().length < 2) {
      toast.error('Category must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 0.01) {
      toast.error('Enter a valid amount.');
      return;
    }
    if (Math.abs(amount * 100 - Math.round(amount * 100)) >= 0.000001) {
      toast.error('Amount cannot have more than 2 decimal places.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...form, amount };
      if (editingEntry) {
        await accountsService.updateEntry(editingEntry._id, payload);
        toast.success('Account entry updated.');
      } else {
        await accountsService.createEntry(payload);
        toast.success('Account entry recorded.');
      }
      setIsFormOpen(false);
      setEditingEntry(null);
      setForm(INITIAL_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await accountsService.deleteEntry(deleteTarget._id);
      toast.success('Account entry deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    if (entries.length === 0) {
      toast.error('No entries to export.');
      return;
    }
    const headers = ['Entry Code', 'Date', 'Type', 'Category', 'Payment Mode', 'Amount (INR)', 'Reference #', 'Description'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...entries.map((e) =>
        [
          e.entryCode,
          new Date(e.entryDate || e.createdAt).toLocaleDateString('en-IN'),
          e.type,
          e.category,
          e.paymentMode,
          e.type === 'Income' ? e.amount : -e.amount,
          e.referenceNumber || '',
          e.description || ''
        ].map(escapeCsv).join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Accounts_Ledger_${todayIso()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Accounts CSV exported.');
  };

  const columns = [
    {
      header: 'Date & Entry #',
      render: (e) => (
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>
            {new Date(e.entryDate || e.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
          <div style={{ fontSize: '0.73rem', fontFamily: 'monospace', color: '#64748B' }}>{e.entryCode}</div>
        </div>
      )
    },
    {
      header: 'Type',
      render: (e) => (
        <span
          style={{
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            backgroundColor: e.type === 'Income' ? '#ECFDF5' : '#FFF1F2',
            color: e.type === 'Income' ? '#059669' : '#E11D48',
            border: e.type === 'Income' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
          }}
        >
          {e.type}
        </span>
      )
    },
    {
      header: 'Category & Description',
      render: (e) => (
        <div style={{ maxWidth: '280px' }}>
          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.85rem' }}>{e.category}</div>
          {(e.description || e.referenceNumber) && (
            <div
              title={e.description}
              style={{
                fontSize: '0.74rem',
                color: '#64748B',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {e.referenceNumber ? `Ref: ${e.referenceNumber} • ` : ''}{e.description}
            </div>
          )}
        </div>
      )
    },
    { header: 'Mode', render: (e) => <span className="badge bg-light text-dark border">{e.paymentMode}</span> },
    {
      header: 'Amount',
      render: (e) => (
        <strong className={e.type === 'Income' ? 'text-success' : 'text-danger'}>
          {e.type === 'Income' ? '+' : '-'}₹{Number(e.amount || 0).toLocaleString('en-IN')}
        </strong>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (e) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingEntry(e)} />
          <ActionBtn variant="edit" label="Edit" size="sm" onClick={() => openEditModal(e)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteTarget(e)} />
        </div>
      )
    }
  ];

  const modeCards = [
    { key: 'Cash', label: 'Cash Drawer', modeVal: 'Cash' },
    { key: 'UPI', label: 'UPI Collections', modeVal: 'UPI' },
    { key: 'Card', label: 'Card / POS', modeVal: 'Card' },
    { key: 'Bank', label: 'Bank / Transfer', modeVal: 'Bank' },
    { key: 'Insurance', label: 'Insurance TPA', modeVal: 'Insurance' }
  ];

  const suggestedCategories = form.type === 'Income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div>
      <PageHeader
        title="Accounts & Financial Ledger"
        subtitle="Track hospital income, expenses, payment-mode reconciliation (Cash / UPI / Card / Insurance), and audit statements"
        actionButton={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-secondary-custom d-flex align-items-center gap-1"
            >
              <IoDownloadOutline size={16} /> Export CSV
            </button>
            <button
              type="button"
              onClick={() =>
                printAccountsStatementA4({
                  entries,
                  summary,
                  filters: { type: typeFilter, paymentMode: modeFilter, fromDate, toDate },
                  hospitalSettings
                })
              }
              className="btn-secondary-custom d-flex align-items-center gap-1"
              style={{ color: '#059669', borderColor: '#A7F3D0', backgroundColor: '#F0FDF4' }}
            >
              <IoPrintOutline size={16} /> Print Statement
            </button>
            <button onClick={openAddModal} className="btn-primary-custom d-flex align-items-center gap-1">
              <IoAddOutline size={18} /> Record Entry
            </button>
          </div>
        }
      />

      <div className="row g-3 mb-3">
        <div className="col-12 col-md-4">
          <StatCard title="Total Income" value={`₹${Number(summary.totalIncome || 0).toLocaleString('en-IN')}`} icon={MdTrendingUp} variant="success" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Total Expenses" value={`₹${Number(summary.totalExpense || 0).toLocaleString('en-IN')}`} icon={MdTrendingDown} variant="danger" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Net Balance" value={`₹${Number(summary.netBalance || 0).toLocaleString('en-IN')}`} icon={MdAccountBalanceWallet} variant="info" />
        </div>
      </div>

      {/* Payment Mode Reconciliation Strip */}
      <div className="row g-2 mb-3">
        {modeCards.map((mc) => {
          const stats = summary.modeSummary?.[mc.key] || { income: 0, expense: 0, net: 0 };
          const active = modeFilter === mc.modeVal;
          return (
            <div className="col-6 col-md-4 col-xl" key={mc.key}>
              <button
                type="button"
                onClick={() => setModeFilter(active ? 'All' : mc.modeVal)}
                className="w-100 text-start p-2.5"
                style={{
                  backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
                  border: active ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{mc.label}</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: stats.net >= 0 ? '#0F766E' : '#DC2626' }}>
                  ₹{Number(stats.net || 0).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  In: ₹{Number(stats.income || 0).toLocaleString('en-IN')} • Out: ₹{Number(stats.expense || 0).toLocaleString('en-IN')}
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <GlassCard>
        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-4">
            <label className="form-label-custom" style={{ fontSize: '0.74rem' }}>Search</label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchData();
              }}
              className="d-flex gap-2"
            >
              <input
                type="text"
                placeholder="Search entry #, category, description, ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="submit" className="btn-secondary-custom"><IoSearchOutline size={16} /></button>
            </form>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label-custom" style={{ fontSize: '0.74rem' }}>Type</label>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="form-select-custom">
              <option value="All">All Types</option>
              <option value="Income">Income Only</option>
              <option value="Expense">Expense Only</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label-custom" style={{ fontSize: '0.74rem' }}>Payment Mode</label>
            <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="form-select-custom">
              <option value="All">All Modes</option>
              {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label-custom" style={{ fontSize: '0.74rem' }}>From Date</label>
            <input type="date" className="form-control-custom" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label-custom" style={{ fontSize: '0.74rem' }}>To Date</label>
            <input type="date" className="form-control-custom" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>Quick Period:</span>
          <button type="button" className="btn btn-sm btn-light border" onClick={() => applyDatePreset('all')}>All Time</button>
          <button type="button" className="btn btn-sm btn-light border" onClick={() => applyDatePreset('today')}>Today</button>
          <button type="button" className="btn btn-sm btn-light border" onClick={() => applyDatePreset('month')}>This Month</button>
        </div>

        <DataTable columns={columns} data={entries} loading={loading} emptyMessage="No account entries match the selected filters." />
      </GlassCard>

      {/* Add / Edit Entry Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingEntry ? `Edit Account Entry • ${editingEntry.entryCode}` : 'Record Account Entry'}
        maxWidth="560px"
      >
        <form onSubmit={handleSaveEntry}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label-custom">Type *</label>
              <select className="form-select-custom" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Payment Mode</label>
              <select className="form-select-custom" value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Entry Date *</label>
              <input
                type="date"
                required
                className="form-control-custom"
                value={form.entryDate}
                onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Category *</label>
              <input
                type="text"
                required
                list="account-category-suggestions"
                placeholder={form.type === 'Income' ? 'e.g. OPD Collection' : 'e.g. Staff Salary / Electricity'}
                className="form-control-custom"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="account-category-suggestions">
                {suggestedCategories.map((cat) => <option key={cat} value={cat} />)}
              </datalist>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Amount (₹) *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="form-control-custom"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Voucher / UTR / Bill Ref #</label>
              <input
                type="text"
                maxLength={100}
                placeholder="Optional reference #"
                className="form-control-custom"
                value={form.referenceNumber}
                onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Description</label>
              <input
                type="text"
                maxLength={500}
                placeholder="Details / particulars"
                className="form-control-custom"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsFormOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Saving...' : editingEntry ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Entry Details Modal */}
      <Modal
        isOpen={Boolean(viewingEntry)}
        onClose={() => setViewingEntry(null)}
        title={`Ledger Entry Details • ${viewingEntry?.entryCode || ''}`}
        maxWidth="520px"
      >
        {viewingEntry && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-8">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Category</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>{viewingEntry.category}</div>
              </div>
              <div className="col-4 text-end">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Type</div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    backgroundColor: viewingEntry.type === 'Income' ? '#ECFDF5' : '#FFF1F2',
                    color: viewingEntry.type === 'Income' ? '#059669' : '#E11D48',
                    border: viewingEntry.type === 'Income' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                  }}
                >
                  {viewingEntry.type}
                </span>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Amount</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: viewingEntry.type === 'Income' ? '#059669' : '#DC2626' }}>
                  {viewingEntry.type === 'Income' ? '+' : '-'}₹{Number(viewingEntry.amount || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Payment Mode</div>
                <div style={{ fontWeight: 700 }}>{viewingEntry.paymentMode}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Entry Date</div>
                <div style={{ fontWeight: 600 }}>
                  {new Date(viewingEntry.entryDate || viewingEntry.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Reference #</div>
                <div style={{ fontWeight: 600 }}>{viewingEntry.referenceNumber || '—'}</div>
              </div>
              <div className="col-12">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Recorded By</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                  {viewingEntry.createdByName || viewingEntry.createdBy?.name || 'System / Admin'}
                </div>
              </div>
            </div>
            {viewingEntry.description && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Description / Particulars</div>
                <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.85rem' }}>
                  {viewingEntry.description}
                </div>
              </div>
            )}
            <div className="d-flex justify-content-end">
              <button type="button" onClick={() => setViewingEntry(null)} className="btn-secondary-custom">Close</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Account Entry"
        message={`Delete ledger entry ${deleteTarget?.entryCode || ''} (${deleteTarget?.category || ''} — ₹${Number(deleteTarget?.amount || 0).toLocaleString('en-IN')})?`}
        confirmText="Delete"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default AccountsManagement;
