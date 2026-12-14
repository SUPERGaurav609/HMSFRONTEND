import React from 'react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { printInvoiceReceiptA4 } from '../../utils/printA4Document';
import { IoPrintOutline } from 'react-icons/io5';

const InvoiceDetailModal = ({ invoice, onClose, hospitalSettings }) => {
  if (!invoice) return null;

  const totalAmount = Number(invoice.amount || 0);
  const paidAmount = Number(invoice.paidAmount || 0);
  const balance = Math.max(0, totalAmount - paidAmount);
  const items = Array.isArray(invoice.billedItems) && invoice.billedItems.length > 0 ? invoice.billedItems : [];
  const transactions = Array.isArray(invoice.transactions) ? invoice.transactions : [];

  return (
    <Modal
      isOpen={!!invoice}
      onClose={onClose}
      title={`Invoice Details • ${invoice.invoiceNumber}`}
      maxWidth="700px"
    >
      <div className="p-3 rounded mb-3" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
              {invoice.patient?.name || 'Patient'}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
              {invoice.patient?.phone || 'No Phone'} • Date:{' '}
              {new Date(invoice.createdAt).toLocaleDateString('en-IN')} • Category: <strong>{invoice.category}</strong>
            </div>
          </div>
          <StatusBadge status={invoice.status} />
        </div>
        <div style={{ fontSize: '0.82rem', color: '#334155', wordBreak: 'break-word' }}>
          <strong>Summary:</strong> {invoice.description}
        </div>
      </div>

      {items.length > 0 && (
        <div className="mb-3">
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0369A1', marginBottom: '0.4rem' }}>
            ITEMIZED BILLING BREAKDOWN ({items.length})
          </div>
          <div className="table-responsive border rounded">
            <table className="table table-sm mb-0" style={{ fontSize: '0.82rem' }}>
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Dept</th>
                  <th>Particulars</th>
                  <th className="text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <span className="badge bg-light text-dark border">{item.kind || invoice.category}</span>
                    </td>
                    <td style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{item.label}</td>
                    <td className="text-end fw-bold">₹{Number(item.amount || 0).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="row g-2 mb-3">
        <div className="col-4">
          <div className="p-2 rounded border bg-white text-center">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Total Bill</div>
            <div style={{ fontWeight: 800, color: '#0F172A' }}>₹{totalAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 rounded border bg-white text-center">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Amount Paid</div>
            <div style={{ fontWeight: 800, color: '#15803D' }}>₹{paidAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 rounded border bg-white text-center">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Balance Due</div>
            <div style={{ fontWeight: 800, color: balance > 0 ? '#B91C1C' : '#15803D' }}>
              ₹{balance.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>

      {transactions.length > 0 && (
        <div className="mb-3">
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '0.35rem' }}>
            PAYMENT / TRANSACTION LOGS ({transactions.length})
          </div>
          <div className="d-flex flex-column gap-1">
            {transactions.map((tx, idx) => (
              <div
                key={idx}
                className="d-flex justify-content-between align-items-center px-2 py-1 rounded border bg-white"
                style={{ fontSize: '0.78rem' }}
              >
                <span>
                  <strong>{tx.type}</strong> via {tx.paymentMethod}
                  {tx.reference ? ` (${tx.reference})` : ''}
                </span>
                <span className={tx.type === 'Refund' ? 'text-warning fw-bold' : 'text-success fw-bold'}>
                  ₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2 pt-3 border-top">
        <button type="button" onClick={onClose} className="btn-secondary-custom">
          Close
        </button>
        <button
          type="button"
          onClick={() => printInvoiceReceiptA4({ invoice, hospitalSettings })}
          className="btn-primary-custom d-flex align-items-center gap-1"
        >
          <IoPrintOutline size={16} /> Print Official Receipt (A4)
        </button>
      </div>
    </Modal>
  );
};

export default InvoiceDetailModal;
