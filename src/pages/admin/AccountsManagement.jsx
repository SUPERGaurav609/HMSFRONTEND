import React, { useState, useEffect } from 'react';
import { accountsService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import { MdAccountBalanceWallet, MdTrendingUp, MdTrendingDown } from 'react-icons/md';

const AccountsManagement = () => {
  const { toast } = useToast();
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    type: 'Income',
    category: '',
    amount: '',
    paymentMode: 'Cash',
    description: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await accountsService.getEntries({ type: typeFilter, search });
      setEntries(res.data?.entries || []);
      setSummary(res.data?.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 });
    } catch (err) {
      toast.error('Failed to load accounts ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [typeFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const amount = Number(form.amount);
    if (!form.category.trim()) {
      toast.error('Category is required.');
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
      await accountsService.createEntry(form);
      toast.success('Account entry recorded.');
      setIsAddOpen(false);
      setForm({ type: 'Income', category: '', amount: '', paymentMode: 'Cash', description: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await accountsService.deleteEntry(id);
      toast.success('Entry deleted.');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete entry.');
    }
  };

  const columns = [
    { header: 'Entry #', render: (e) => <strong style={{ fontFamily: 'monospace' }}>{e.entryCode}</strong> },
    {
      header: 'Type',
      render: (e) => (
        <span className={`badge ${e.type === 'Income' ? 'bg-success' : 'bg-danger'}`}>{e.type}</span>
      )
    },
    { header: 'Category', render: (e) => <strong>{e.category}</strong> },
    { header: 'Mode', render: (e) => <span>{e.paymentMode}</span> },
    {
      header: 'Amount',
      render: (e) => (
        <strong className={e.type === 'Income' ? 'text-success' : 'text-danger'}>
          {e.type === 'Income' ? '+' : '-'}₹{e.amount?.toLocaleString('en-IN')}
        </strong>
      )
    },
    { header: 'Date', render: (e) => <span>{new Date(e.entryDate).toLocaleDateString()}</span> },
    {
      header: 'Actions',
      align: 'right',
      render: (e) => <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(e._id)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Accounts & Financial Ledger"
        subtitle="Track hospital income, operational expenses, cash/bank flow, and net balance"
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Record Entry
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard title="Total Income" value={`₹${summary.totalIncome.toLocaleString('en-IN')}`} icon={MdTrendingUp} variant="success" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Total Expenses" value={`₹${summary.totalExpense.toLocaleString('en-IN')}`} icon={MdTrendingDown} variant="danger" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Net Balance" value={`₹${summary.netBalance.toLocaleString('en-IN')}`} icon={MdAccountBalanceWallet} variant="info" />
        </div>
      </div>

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-5">
            <div className="d-flex gap-2">
              <input type="text" placeholder="Search entry # or category..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-control-custom" />
              <button type="button" onClick={fetchData} className="btn-secondary-custom"><IoSearchOutline size={16} /></button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="form-select-custom">
              <option value="All">Type: All</option>
              <option value="Income">Income Only</option>
              <option value="Expense">Expense Only</option>
            </select>
          </div>
        </div>

        <DataTable columns={columns} data={entries} loading={loading} emptyMessage="No account entries found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Record Account Entry" maxWidth="520px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Type *</label>
              <select className="form-select-custom" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Payment Mode</label>
              <select className="form-select-custom" value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}>
                <option value="Cash">Cash</option>
                <option value="Bank">Bank</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Category *</label>
              <input type="text" required placeholder="e.g. OPD Collection, Medical Supplies" className="form-control-custom" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Amount (₹) *</label>
              <input type="number" required min="0" className="form-control-custom" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Description</label>
              <input type="text" className="form-control-custom" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Entry'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AccountsManagement;
