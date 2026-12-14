import React, { useState, useEffect } from 'react';
import { inventoryService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoAddOutline } from 'react-icons/io5';

const InventoryManagement = () => {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ name: '', category: 'Consumables', quantity: '', reorderLevel: 10, unitPrice: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await inventoryService.getItems({ category: categoryFilter });
      setItems(res.data?.items || []);
    } catch {
      toast.error('Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [categoryFilter]);

  const handleCreate = async (e) => {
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
      await inventoryService.createItem(form);
      toast.success('Inventory item added.');
      setIsAddOpen(false);
      setForm({ name: '', category: 'Consumables', quantity: '', reorderLevel: 10, unitPrice: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await inventoryService.deleteItem(id);
      toast.success('Item deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete item.');
    }
  };

  const columns = [
    { header: 'Code', render: (i) => <strong style={{ fontFamily: 'monospace' }}>{i.itemCode}</strong> },
    { header: 'Item Name', render: (i) => <strong>{i.name}</strong> },
    { header: 'Category', render: (i) => <span className="badge bg-light text-dark border">{i.category}</span> },
    { header: 'Quantity', render: (i) => <strong>{i.quantity}</strong> },
    { header: 'Unit Price', render: (i) => <span>₹{i.unitPrice?.toLocaleString('en-IN')}</span> },
    { header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      header: 'Actions',
      align: 'right',
      render: (i) => <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => handleDelete(i._id)} />
    }
  ];

  return (
    <div>
      <PageHeader
        title="Hospital Inventory & Stock"
        subtitle="Track medical equipment, furniture, consumables, and medicine stock levels"
        actionButton={<button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1"><IoAddOutline size={18} /> Add Stock Item</button>}
      />
      <GlassCard>
        <div className="mb-3" style={{ maxWidth: 260 }}>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="form-select-custom">
            <option value="All">Category: All</option>
            <option value="Equipment">Equipment</option>
            <option value="Furniture">Furniture</option>
            <option value="Consumables">Consumables</option>
            <option value="Medicine">Medicine</option>
          </select>
        </div>
        <DataTable columns={columns} data={items} loading={loading} emptyMessage="No inventory items found." />
      </GlassCard>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Inventory Item" maxWidth="520px">
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-custom">Item Name *</label>
              <input type="text" required className="form-control-custom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Category</label>
              <select className="form-select-custom" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Equipment">Equipment</option>
                <option value="Furniture">Furniture</option>
                <option value="Consumables">Consumables</option>
                <option value="Medicine">Medicine</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Quantity *</label>
              <input type="number" required min="0" className="form-control-custom" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Reorder Level</label>
              <input type="number" min="0" className="form-control-custom" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Unit Price (₹)</label>
              <input type="number" min="0" className="form-control-custom" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Item'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InventoryManagement;
