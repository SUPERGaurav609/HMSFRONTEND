import React, { useEffect, useState } from 'react';
import { billingService, settingService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { printInvoiceReceiptA4 } from '../../utils/printA4Document';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import InvoiceDetailModal from '../../components/common/InvoiceDetailModal';
import ActionBtn from '../../components/common/ActionButtons';
import { IoPrintOutline } from 'react-icons/io5';

const PatientBilling = () => {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [hospitalSettings, setHospitalSettings] = useState(null);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        setLoading(true);
        const [res, setRes] = await Promise.all([
          billingService.getInvoices({ limit: 100 }),
          settingService.getSettings().catch(() => ({ data: { settings: null } }))
        ]);
        setInvoices(res.data?.invoices || []);
        setHospitalSettings(setRes.data?.settings || null);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load billing records.');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
  }, []);

  const columns = [
    { header: 'Invoice', render: (i) => <strong style={{ fontFamily: 'monospace' }}>{i.invoiceNumber}</strong> },
    { header: 'Category', render: (i) => i.category },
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
            fontSize: '0.84rem'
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
    { header: 'Total', render: (i) => <strong>₹{Number(i.amount || 0).toLocaleString('en-IN')}</strong> },
    { header: 'Paid', render: (i) => <span className="text-success">₹{Number(i.paidAmount || 0).toLocaleString('en-IN')}</span> },
    { header: 'Outstanding', render: (i) => <strong>₹{Math.max(0, i.amount - i.paidAmount).toLocaleString('en-IN')}</strong> },
    { header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      header: 'Receipt',
      render: (i) => (
        <div className="d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewInvoice(i)} />
          <button
            type="button"
            onClick={() => printInvoiceReceiptA4({ invoice: i, hospitalSettings })}
            className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
            style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}
          >
            <IoPrintOutline size={14} /> Print
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader title="My Billing" subtitle="View only your hospital invoices and payment status" />
      <GlassCard>
        <DataTable columns={columns} data={invoices} loading={loading} emptyMessage="No billing records found." />
      </GlassCard>
      <InvoiceDetailModal
        invoice={viewInvoice}
        onClose={() => setViewInvoice(null)}
        hospitalSettings={hospitalSettings}
      />
    </div>
  );
};

export default PatientBilling;
