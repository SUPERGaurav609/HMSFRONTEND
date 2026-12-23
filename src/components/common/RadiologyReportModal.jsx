import React from 'react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { printRadiologyReportA4 } from '../../utils/printA4Document';
import { IoPrintOutline } from 'react-icons/io5';

const RadiologyReportModal = ({ order, onClose }) => {
  if (!order) return null;
  const fee = Number(order.price > 0 ? order.price : order.radiologyTest?.price || 0);

  return (
    <Modal
      isOpen={Boolean(order)}
      onClose={onClose}
      title={`Radiology Order & Report: ${order.orderNumber || ''}`}
      maxWidth="600px"
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
          <div className="col-6">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Patient</div>
            <div style={{ fontWeight: 700, color: '#0F172A' }}>{order.patient?.name || 'Patient'}</div>
          </div>
          <div className="col-6">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Referring Doctor</div>
            <div style={{ fontWeight: 600, color: '#334155' }}>{order.doctor?.name || 'Self / Direct'}</div>
          </div>
          <div className="col-6">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Modality & Study</div>
            <div style={{ fontWeight: 700, color: '#0F172A' }}>
              {order.modality} {order.scanName || order.radiologyTest?.scanName ? `• ${order.scanName || order.radiologyTest?.scanName}` : ''}
            </div>
          </div>
          <div className="col-6">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Body Part</div>
            <div style={{ fontWeight: 600, color: '#334155' }}>{order.bodyPart}</div>
          </div>
          <div className="col-4">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Fixed Fee</div>
            <div style={{ fontWeight: 800, color: '#0F766E' }}>₹{fee.toLocaleString('en-IN')}</div>
          </div>
          <div className="col-4">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Performed By</div>
            <div style={{ fontWeight: 600, color: '#334155' }}>{order.performedBy?.name || '—'}</div>
          </div>
          <div className="col-4">
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
            <StatusBadge status={order.status} />
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Diagnostic Impression</div>
          <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', whiteSpace: 'pre-wrap' }}>
            {order.impression || 'Report pending scan completion.'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Clinical Findings</div>
          <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', whiteSpace: 'pre-wrap' }}>
            {order.findings || '—'}
          </div>
        </div>

        {/* Temporarily commented out uploaded scan file display per user request
        <div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
            Uploaded Scan / Diagnostic Report File
          </div>
          {reportAssetUrl ? (
            <div className="p-3 rounded-2 mt-1" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
              <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <IoDocumentTextOutline size={20} color="#059669" />
                  <span style={{ fontWeight: 700, color: '#065F46', fontSize: '0.84rem' }}>
                    {order.reportFileName || 'Scan Report Document'}
                  </span>
                </div>
                <a
                  href={reportAssetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-success d-flex align-items-center gap-1"
                >
                  <IoDownloadOutline size={15} /> View / Download Report
                </a>
              </div>
              {isImageFile(reportAssetUrl) && (
                <div className="mt-2">
                  <img
                    src={reportAssetUrl}
                    alt={order.reportFileName || 'Radiology Scan'}
                    style={{ maxHeight: '220px', maxWidth: '100%', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="p-2 rounded-2 mt-1 text-muted" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
              No scan report file uploaded yet.
            </div>
          )}
        </div>
        */}

        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn-secondary-custom" onClick={onClose}>Close</button>
          <button
            type="button"
            className="btn-primary-custom d-flex align-items-center gap-1"
            onClick={() => printRadiologyReportA4({ order })}
          >
            <IoPrintOutline size={16} /> Print Report (A4)
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default RadiologyReportModal;
