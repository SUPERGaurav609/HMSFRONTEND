import React, { useState, useEffect } from 'react';
import { inventoryService, departmentService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  IoAddOutline,
  IoSearchOutline,
  IoWarningOutline,
  IoCubeOutline,
  IoSwapHorizontalOutline
} from 'react-icons/io5';
import {
  handlePhoneInput,
  PHONE_PLACEHOLDER,
  PHONE_PATTERN,
  PHONE_TITLE
} from '../../utils/phoneValidation';

const CATEGORIES = ['Equipment', 'Consumables', 'Medicine', 'Surgical', 'Reagents', 'Furniture'];
const UNITS = ['Pcs', 'Box', 'Strip', 'Vial', 'Bottle', 'Pack', 'Set', 'Kit', 'Litre', 'Kg'];
const DEFAULT_STORES = ['Central Store', 'Pharmacy Store', 'OT Store', 'ICU Store', 'Laboratory Store', 'Emergency Store'];
const CLINICAL_AREAS = ['ICU', 'Operation Theatre (OT)', 'Emergency / Casualty', 'Pathology Lab', 'Radiology', 'OPD Desk', 'IPD Ward'];
const PURCHASE_PAYMENT_MODES = ['Cash', 'Bank Transfer', 'UPI', 'Card', 'Bank'];

const INITIAL_FORM = {
  name: '',
  category: 'Consumables',
  unit: 'Pcs',
  quantity: '',
  reorderLevel: 10,
  unitPrice: '',
  batchNumber: '',
  expiryDate: '',
  supplierName: '',
  supplierPhone: '',
  storageLocation: 'Central Store',
  manufacturer: '',
  referenceNumber: '',
  paymentMode: 'Cash'
};

const getExpiryDisplay = (expiryDate, status) => {
  if (!expiryDate) return null;
  const exp = new Date(expiryDate);
  const diffDays = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const label = exp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  if (diffDays <= 0 || status === 'Expired') {
    return <span style={{ color: '#DC2626', fontWeight: 700, fontSize: '0.74rem' }}>Exp: {label} (Expired)</span>;
  }
  if (diffDays <= 30) {
    return <span style={{ color: '#D97706', fontWeight: 700, fontSize: '0.74rem' }}>Exp: {label} ({diffDays}d left)</span>;
  }
  return <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Exp: {label}</span>;
};

const InventoryManagement = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState({
    totalItems: 0,
    totalUnits: 0,
    totalStockValue: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    expiringSoonCount: 0,
    expiredCount: 0
  });
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('All');
  const [txSearch, setTxSearch] = useState('');

  // Add / Edit item modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Stock In / Out / Write-off transaction modal
  const [txModal, setTxModal] = useState(null); // { item, type: 'Stock In' | 'Stock Out' | 'Write-Off' }
  const [txForm, setTxForm] = useState({
    quantity: '',
    department: '',
    recipientName: '',
    referenceNumber: '',
    notes: '',
    batchNumber: '',
    expiryDate: '',
    unitPrice: '',
    supplierName: '',
    paymentMode: 'Cash'
  });

  // View details + Delete confirm
  const [viewingItem, setViewingItem] = useState(null);
  const [itemHistory, setItemHistory] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [itemRes, txRes, deptRes] = await Promise.all([
        inventoryService.getItems({
          category: categoryFilter,
          status: statusFilter,
          search: search.trim() || undefined
        }),
        inventoryService.getTransactions({
          type: txTypeFilter,
          search: txSearch.trim() || undefined
        }),
        departmentService.getDepartments().catch(() => ({ data: { departments: [] } }))
      ]);
      setItems(itemRes.data?.items || []);
      if (itemRes.data?.summary) {
        setSummary(itemRes.data.summary);
      }
      setTransactions(txRes.data?.transactions || []);
      setDepartments(deptRes.data?.departments || []);
    } catch {
      toast.error('Failed to load hospital inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [categoryFilter, statusFilter, txTypeFilter]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setIsFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name || '',
      category: item.category || 'Consumables',
      unit: item.unit || 'Pcs',
      quantity: item.quantity ?? 0,
      reorderLevel: item.reorderLevel ?? 10,
      unitPrice: item.unitPrice ?? 0,
      batchNumber: item.batchNumber || '',
      expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : '',
      supplierName: item.supplierName || '',
      supplierPhone: item.supplierPhone || '',
      storageLocation: item.storageLocation || 'Central Store',
      manufacturer: item.manufacturer || '',
      referenceNumber: ''
    });
    setIsFormOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const quantity = Number(form.quantity);
    const reorderLevel = Number(form.reorderLevel);
    const unitPrice = Number(form.unitPrice || 0);
    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error('Item name must be at least 2 characters.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      toast.error('Quantity must be a valid whole number.');
      return;
    }
    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
      toast.error('Reorder level must be a valid whole number.');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      toast.error('Unit price must be valid.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        quantity,
        reorderLevel,
        unitPrice,
        expiryDate: form.expiryDate || null
      };
      if (editingItem) {
        await inventoryService.updateItem(editingItem._id, payload);
        toast.success('Inventory item updated.');
      } else {
        const res = await inventoryService.createItem(payload);
        toast.success(res.data?.message || 'Inventory item added.');
      }
      setIsFormOpen(false);
      setEditingItem(null);
      setForm(INITIAL_FORM);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save inventory item.');
    } finally {
      setSubmitting(false);
    }
  };

  const departmentChoices = Array.from(
    new Set([
      ...(departments || []).map((d) => d.name).filter(Boolean),
      ...CLINICAL_AREAS
    ])
  );

  const openTransactionModal = (item, type) => {
    setTxModal({ item, type });
    setTxForm({
      quantity: '',
      department: type === 'Stock Out' ? (departmentChoices[0] || 'ICU') : (item.storageLocation || 'Central Store'),
      recipientName: '',
      referenceNumber: '',
      notes: '',
      batchNumber: item.batchNumber || '',
      expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : '',
      unitPrice: item.unitPrice ?? '',
      supplierName: item.supplierName || '',
      paymentMode: 'Cash'
    });
  };

  const handleConfirmTransaction = async (e) => {
    e.preventDefault();
    if (!txModal || submitting) return;
    const qty = Number(txForm.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      toast.error('Enter a valid positive whole number for quantity.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await inventoryService.recordTransaction(txModal.item._id, {
        type: txModal.type,
        quantity: qty,
        department: txForm.department,
        recipientName: txForm.recipientName,
        referenceNumber: txForm.referenceNumber,
        notes: txForm.notes,
        ...(txModal.type === 'Stock In'
          ? {
              batchNumber: txForm.batchNumber,
              expiryDate: txForm.expiryDate || undefined,
              unitPrice: txForm.unitPrice,
              supplierName: txForm.supplierName,
              paymentMode: txForm.paymentMode
            }
          : {})
      });
      toast.success(res.data?.message || 'Stock movement recorded.');
      setTxModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record stock movement.');
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (item) => {
    setViewingItem(item);
    setItemHistory([]);
    try {
      const res = await inventoryService.getTransactions({ itemId: item._id, limit: 8 });
      setItemHistory(res.data?.transactions || []);
    } catch {
      setItemHistory([]);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await inventoryService.deleteItem(deleteTarget._id);
      toast.success('Item deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast.error('Failed to delete item.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      header: 'Code & Store',
      render: (i) => (
        <div>
          <strong style={{ fontFamily: 'monospace' }}>{i.itemCode}</strong>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{i.storageLocation || 'Central Store'}</div>
        </div>
      )
    },
    {
      header: 'Item & Batch',
      render: (i) => (
        <div>
          <strong style={{ color: '#0F172A' }}>{i.name}</strong>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
            {i.batchNumber ? `Batch: ${i.batchNumber}` : i.manufacturer || i.supplierName || 'Hospital Stock'}
          </div>
        </div>
      )
    },
    {
      header: 'Category',
      render: (i) => <span className="badge bg-light text-dark border">{i.category}</span>
    },
    {
      header: 'Stock & Expiry',
      render: (i) => (
        <div>
          <strong>
            {i.quantity} {i.unit || 'Pcs'}
          </strong>
          <span style={{ fontSize: '0.73rem', color: '#64748B', marginLeft: '5px' }}>
            (Min: {i.reorderLevel ?? 10})
          </span>
          {i.expiryDate && <div>{getExpiryDisplay(i.expiryDate, i.status)}</div>}
        </div>
      )
    },
    {
      header: 'Price & Value',
      render: (i) => {
        const total = Number(i.quantity || 0) * Number(i.unitPrice || 0);
        return (
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              ₹{Number(i.unitPrice || 0).toLocaleString('en-IN')}/{i.unit || 'Pcs'}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#0F766E', fontWeight: 700 }}>
              Val: ₹{total.toLocaleString('en-IN')}
            </div>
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
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            title="Restock / Stock In"
            onClick={() => openTransactionModal(i, 'Stock In')}
          >
            + In
          </button>
          {i.quantity > 0 && i.status !== 'Expired' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              title="Issue to Department"
              onClick={() => openTransactionModal(i, 'Stock Out')}
            >
              - Issue
            </button>
          )}
          <ActionBtn variant="view" label="View" size="sm" onClick={() => openViewModal(i)} />
          <ActionBtn variant="edit" label="Edit" size="sm" onClick={() => openEditModal(i)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteTarget(i)} />
        </div>
      )
    }
  ];

  const txColumns = [
    {
      header: 'Date & Time',
      render: (t) => (
        <span style={{ fontSize: '0.78rem', color: '#475569' }}>
          {new Date(t.createdAt).toLocaleString('en-IN')}
        </span>
      )
    },
    { header: 'Type', render: (t) => <StatusBadge status={t.type} /> },
    {
      header: 'Item',
      render: (t) => (
        <div>
          <strong>{t.itemName}</strong>
          <div style={{ fontSize: '0.73rem', color: '#64748B', fontFamily: 'monospace' }}>{t.itemCode}</div>
        </div>
      )
    },
    {
      header: 'Qty Change',
      render: (t) => (
        <strong style={{ color: t.quantityChanged >= 0 ? '#059669' : '#DC2626' }}>
          {t.quantityChanged >= 0 ? `+${t.quantityChanged}` : t.quantityChanged} {t.unit || 'Pcs'}
        </strong>
      )
    },
    {
      header: 'Balance',
      render: (t) => (
        <span style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600 }}>
          {t.previousQuantity} → {t.newQuantity} {t.unit || 'Pcs'}
        </span>
      )
    },
    {
      header: 'Department / Ref',
      render: (t) => (
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{t.department || '—'}</div>
          {(t.recipientName || t.referenceNumber) && (
            <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
              {[t.recipientName, t.referenceNumber ? `Ref: ${t.referenceNumber}` : ''].filter(Boolean).join(' • ')}
            </div>
          )}
        </div>
      )
    },
    {
      header: 'By & Notes',
      render: (t) => (
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>{t.performedByName || 'Admin'}</div>
          {t.notes && <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.notes}</div>}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Hospital Medical Store & Inventory"
        subtitle="Manage equipment, consumables, medicines, batch & expiry tracking, restocking, and department stock issuance"
        actionButton={
          <button onClick={openAddModal} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Add Stock Item
          </button>
        }
      />

      {/* Alert Banner */}
      {(summary.lowStockCount > 0 || summary.outOfStockCount > 0 || summary.expiringSoonCount > 0 || summary.expiredCount > 0) && (
        <div
          className="p-2.5 px-3 mb-3 d-flex align-items-center justify-content-between gap-2 flex-wrap"
          style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '5px', fontSize: '0.84rem', color: '#92400E' }}
        >
          <div className="d-flex align-items-center gap-2">
            <IoWarningOutline size={18} color="#D97706" />
            <span>
              <strong>Store Alert:</strong> {summary.lowStockCount} low stock • {summary.outOfStockCount} out of stock •{' '}
              {summary.expiringSoonCount} expiring within 30d • {summary.expiredCount} expired.
            </span>
          </div>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="row g-2 mb-3">
        <div className="col-6 col-lg-3">
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="w-100 text-start p-3"
            style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '5px', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Stock Value</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F766E' }}>
              ₹{Number(summary.totalStockValue || 0).toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
              {summary.totalItems} items • {summary.totalUnits} total units
            </div>
          </button>
        </div>
        <div className="col-6 col-lg-3">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Low Stock' ? 'All' : 'Low Stock')}
            className="w-100 text-start p-3"
            style={{
              backgroundColor: statusFilter === 'Low Stock' ? '#FFFBEB' : '#FFFFFF',
              border: statusFilter === 'Low Stock' ? '1.5px solid #D97706' : '1px solid #E2E8F0',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Low Stock Alerts</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: summary.lowStockCount > 0 ? '#D97706' : '#0F172A' }}>
              {summary.lowStockCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>At or below reorder level</div>
          </button>
        </div>
        <div className="col-6 col-lg-3">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Out of Stock' ? 'All' : 'Out of Stock')}
            className="w-100 text-start p-3"
            style={{
              backgroundColor: statusFilter === 'Out of Stock' ? '#FFF1F2' : '#FFFFFF',
              border: statusFilter === 'Out of Stock' ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Out of Stock</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: summary.outOfStockCount > 0 ? '#DC2626' : '#0F172A' }}>
              {summary.outOfStockCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Immediate restock needed</div>
          </button>
        </div>
        <div className="col-6 col-lg-3">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Expired' ? 'All' : 'Expired')}
            className="w-100 text-start p-3"
            style={{
              backgroundColor: statusFilter === 'Expired' ? '#FFF1F2' : '#FFFFFF',
              border: statusFilter === 'Expired' ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Expiring / Expired</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: summary.expiredCount > 0 ? '#DC2626' : '#0F172A' }}>
              {summary.expiringSoonCount} / {summary.expiredCount}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>30d soon / already expired</div>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={activeTab === 'stock' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoCubeOutline size={16} /> Store Inventory ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={activeTab === 'transactions' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoSwapHorizontalOutline size={16} /> Stock Movement Ledger ({transactions.length})
        </button>
      </div>

      {activeTab === 'stock' ? (
        <GlassCard>
          <div className="row g-2 align-items-center mb-3">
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
                  placeholder="Search item name, code, batch #, supplier, store..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-control-custom"
                />
                <button type="submit" className="btn-secondary-custom">
                  <IoSearchOutline size={16} />
                </button>
              </form>
            </div>
            <div className="col-6 col-md-4">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="form-select-custom">
                <option value="All">Category: All</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
                <option value="All">Status: All</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>
          <DataTable columns={columns} data={items} loading={loading} emptyMessage="No inventory items found." />
        </GlassCard>
      ) : (
        <GlassCard>
          <div className="row g-2 align-items-center mb-3">
            <div className="col-12 col-md-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchData();
                }}
                className="d-flex gap-2"
              >
                <input
                  type="text"
                  placeholder="Search item, department, recipient, invoice/PO #..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  className="form-control-custom"
                />
                <button type="submit" className="btn-secondary-custom">
                  <IoSearchOutline size={16} />
                </button>
              </form>
            </div>
            <div className="col-12 col-md-3">
              <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)} className="form-select-custom">
                <option value="All">Type: All</option>
                <option value="Stock In">Stock In (Restock)</option>
                <option value="Stock Out">Stock Out (Issue)</option>
                <option value="Adjustment">Adjustment</option>
                <option value="Write-Off">Write-Off</option>
              </select>
            </div>
          </div>
          <DataTable columns={txColumns} data={transactions} loading={loading} emptyMessage="No stock transactions recorded yet." />
        </GlassCard>
      )}

      {/* Add / Edit Item Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingItem ? `Edit Stock Item • ${editingItem.itemCode}` : 'Add Hospital Stock Item'}
        maxWidth="680px"
      >
        <form onSubmit={handleSaveItem}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Item Name *</label>
              <input type="text" required className="form-control-custom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label-custom">Category *</label>
              <select className="form-select-custom" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label-custom">Unit *</label>
              <select className="form-select-custom" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Quantity *</label>
              <input type="number" required min="0" className="form-control-custom" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Reorder Alert Level</label>
              <input type="number" min="0" className="form-control-custom" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Unit Price (₹)</label>
              <input type="number" min="0" className="form-control-custom" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Storage Location</label>
              <input
                type="text"
                list="store-locations-list"
                className="form-control-custom"
                value={form.storageLocation}
                onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
              />
              <datalist id="store-locations-list">
                {DEFAULT_STORES.map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Batch / Lot Number</label>
              <input type="text" placeholder="Optional" className="form-control-custom" value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Expiry Date</label>
              <input type="date" className="form-control-custom" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>

            <div className="col-md-4">
              <label className="form-label-custom">Manufacturer / Brand</label>
              <input type="text" placeholder="Optional" className="form-control-custom" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Supplier / Vendor</label>
              <input type="text" placeholder="Optional" className="form-control-custom" value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Supplier Phone</label>
              <input
                type="tel"
                maxLength={10}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                placeholder={PHONE_PLACEHOLDER}
                className="form-control-custom"
                value={form.supplierPhone}
                onChange={(e) => setForm({ ...form, supplierPhone: handlePhoneInput(e.target.value) })}
              />
            </div>

            {!editingItem && (
              <>
                <div className="col-md-6">
                  <label className="form-label-custom">Purchase Payment Mode</label>
                  <select className="form-select-custom" value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}>
                    {PURCHASE_PAYMENT_MODES.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Purchase Invoice / PO # (Optional)</label>
                  <input type="text" placeholder="e.g. PO-2026-104" className="form-control-custom" value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} />
                </div>
                {Number(form.quantity) > 0 && Number(form.unitPrice) > 0 && (
                  <div className="col-12">
                    <div className="p-2 rounded-2" style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', fontSize: '0.78rem', color: '#92400E' }}>
                      Auto-Sync to Accounts: Saving this stock will record a <strong>₹{(Number(form.quantity) * Number(form.unitPrice)).toLocaleString('en-IN')} Expense</strong> entry in <strong>/admin/accounts</strong>.
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsFormOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Saving...' : editingItem ? 'Update Item' : 'Save Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Stock Movement Modal (Restock / Issue / Write-Off) */}
      <Modal
        isOpen={Boolean(txModal)}
        onClose={() => setTxModal(null)}
        title={
          txModal?.type === 'Stock In'
            ? `Restock (Stock In) • ${txModal?.item?.itemCode || ''}`
            : txModal?.type === 'Stock Out'
              ? `Issue to Department • ${txModal?.item?.itemCode || ''}`
              : `Write-Off Damaged / Expired • ${txModal?.item?.itemCode || ''}`
        }
        maxWidth="540px"
      >
        {txModal && (
          <form onSubmit={handleConfirmTransaction}>
            <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.84rem' }}>
              <div><strong>Item:</strong> {txModal.item.name} ({txModal.item.category})</div>
              <div>
                <strong>Current Balance:</strong> {txModal.item.quantity} {txModal.item.unit || 'Pcs'} •{' '}
                <span>{txModal.item.storageLocation || 'Central Store'}</span>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label-custom">Movement Type</label>
                <select
                  className="form-select-custom"
                  value={txModal.type}
                  onChange={(e) => setTxModal({ ...txModal, type: e.target.value })}
                >
                  <option value="Stock In">Stock In (Restock / Purchase)</option>
                  {txModal.item.quantity > 0 && txModal.item.status !== 'Expired' && (
                    <option value="Stock Out">Stock Out (Issue to Department)</option>
                  )}
                  {txModal.item.quantity > 0 && (
                    <option value="Write-Off">Write-Off (Damaged / Expired)</option>
                  )}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label-custom">Quantity ({txModal.item.unit || 'Pcs'}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={txModal.type === 'Stock In' ? 1000000 : txModal.item.quantity}
                  className="form-control-custom"
                  value={txForm.quantity}
                  onChange={(e) => setTxForm({ ...txForm, quantity: e.target.value })}
                />
              </div>

              {txModal.type === 'Stock Out' && (
                <>
                  <div className="col-md-6">
                    <label className="form-label-custom">Receiving Department / Ward *</label>
                    <input
                      type="text"
                      required
                      list="dept-choices-list"
                      className="form-control-custom"
                      value={txForm.department}
                      onChange={(e) => setTxForm({ ...txForm, department: e.target.value })}
                    />
                    <datalist id="dept-choices-list">
                      {departmentChoices.map((d) => <option key={d} value={d} />)}
                    </datalist>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label-custom">Issued To / Staff Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Nurse Roshni"
                      className="form-control-custom"
                      value={txForm.recipientName}
                      onChange={(e) => setTxForm({ ...txForm, recipientName: e.target.value })}
                    />
                  </div>
                </>
              )}

              {txModal.type === 'Stock In' && (
                <>
                  <div className="col-md-6">
                    <label className="form-label-custom">Supplier / Vendor</label>
                    <input
                      type="text"
                      className="form-control-custom"
                      value={txForm.supplierName}
                      onChange={(e) => setTxForm({ ...txForm, supplierName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label-custom">Unit Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control-custom"
                      value={txForm.unitPrice}
                      onChange={(e) => setTxForm({ ...txForm, unitPrice: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label-custom">Batch #</label>
                    <input
                      type="text"
                      className="form-control-custom"
                      value={txForm.batchNumber}
                      onChange={(e) => setTxForm({ ...txForm, batchNumber: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label-custom">Expiry Date</label>
                    <input
                      type="date"
                      className="form-control-custom"
                      value={txForm.expiryDate}
                      onChange={(e) => setTxForm({ ...txForm, expiryDate: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label-custom">Purchase Payment Mode (Accounts Expense)</label>
                    <select
                      className="form-select-custom"
                      value={txForm.paymentMode}
                      onChange={(e) => setTxForm({ ...txForm, paymentMode: e.target.value })}
                    >
                      {PURCHASE_PAYMENT_MODES.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                    {Number(txForm.quantity) > 0 && Number(txForm.unitPrice || txModal.item.unitPrice || 0) > 0 && (
                      <div className="mt-1 p-2 rounded-2" style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', fontSize: '0.76rem', color: '#92400E' }}>
                        Auto-Sync: <strong>₹{(Number(txForm.quantity) * Number(txForm.unitPrice || txModal.item.unitPrice || 0)).toLocaleString('en-IN')} Expense</strong> will be recorded in Accounts.
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="col-md-6">
                <label className="form-label-custom">
                  {txModal.type === 'Stock In' ? 'Invoice / PO #' : 'Requisition / Slip #'}
                </label>
                <input
                  type="text"
                  placeholder="Optional"
                  className="form-control-custom"
                  value={txForm.referenceNumber}
                  onChange={(e) => setTxForm({ ...txForm, referenceNumber: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label-custom">Notes / Remarks</label>
                <input
                  type="text"
                  maxLength={500}
                  placeholder="Optional remarks"
                  className="form-control-custom"
                  value={txForm.notes}
                  onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" disabled={submitting} onClick={() => setTxModal(null)} className="btn-secondary-custom">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary-custom">
                {submitting ? 'Saving...' : txModal.type === 'Stock In' ? 'Confirm Restock' : txModal.type === 'Stock Out' ? 'Confirm Issue' : 'Confirm Write-Off'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Item Details + Item Movement History Modal */}
      <Modal
        isOpen={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title={`Inventory Details • ${viewingItem?.itemCode || ''}`}
        maxWidth="600px"
      >
        {viewingItem && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-3 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-8">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Item Name</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>{viewingItem.name}</div>
                {viewingItem.manufacturer && <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Mfr: {viewingItem.manufacturer}</div>}
              </div>
              <div className="col-4 text-end">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>Status</div>
                <StatusBadge status={viewingItem.status} />
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Category</div>
                <div><span className="badge bg-light text-dark border">{viewingItem.category}</span></div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Store Location</div>
                <div style={{ fontWeight: 600 }}>{viewingItem.storageLocation || 'Central Store'}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Batch & Expiry</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {viewingItem.batchNumber || '—'}
                  {viewingItem.expiryDate && <div>{getExpiryDisplay(viewingItem.expiryDate, viewingItem.status)}</div>}
                </div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Available Stock</div>
                <div style={{ fontWeight: 800, color: '#0F172A' }}>{viewingItem.quantity} {viewingItem.unit || 'Pcs'}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Reorder Level</div>
                <div style={{ fontWeight: 700, color: '#475569' }}>{viewingItem.reorderLevel ?? 10} {viewingItem.unit || 'Pcs'}</div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Unit / Total Value</div>
                <div style={{ fontWeight: 800, color: '#0F766E' }}>
                  ₹{Number(viewingItem.unitPrice || 0).toLocaleString('en-IN')} / ₹
                  {(Number(viewingItem.quantity || 0) * Number(viewingItem.unitPrice || 0)).toLocaleString('en-IN')}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Supplier / Vendor</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                  {viewingItem.supplierName || '—'}
                  {viewingItem.supplierPhone && <span className="text-secondary"> ({viewingItem.supplierPhone})</span>}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Last Updated</div>
                <div style={{ fontSize: '0.82rem', color: '#334155' }}>
                  {viewingItem.updatedAt ? new Date(viewingItem.updatedAt).toLocaleString('en-IN') : '—'}
                </div>
              </div>
            </div>

            {itemHistory.length > 0 && (
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Recent Stock Movements
                </div>
                <div className="d-flex flex-column gap-1">
                  {itemHistory.map((h) => (
                    <div
                      key={h._id}
                      className="d-flex justify-content-between align-items-center p-2 rounded-2"
                      style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.8rem' }}
                    >
                      <div>
                        <StatusBadge status={h.type} className="me-2" />
                        <strong style={{ color: h.quantityChanged >= 0 ? '#059669' : '#DC2626' }}>
                          {h.quantityChanged >= 0 ? `+${h.quantityChanged}` : h.quantityChanged} {h.unit}
                        </strong>
                        <span className="text-secondary ms-2">({h.department || 'Store'})</span>
                      </div>
                      <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                        Bal: {h.newQuantity} • {new Date(h.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center">
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                disabled={viewingItem.quantity === 0}
                onClick={() => {
                  const target = viewingItem;
                  setViewingItem(null);
                  openTransactionModal(target, 'Write-Off');
                }}
              >
                Write-Off Stock
              </button>
              <button type="button" onClick={() => setViewingItem(null)} className="btn-secondary-custom">Close</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Stock Item"
        message={`Remove ${deleteTarget?.name || ''} (${deleteTarget?.itemCode || ''}) from hospital inventory?`}
        confirmText="Delete"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default InventoryManagement;
