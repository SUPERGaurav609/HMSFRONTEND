import React, { useState, useEffect, useRef } from 'react';
import Modal from './Modal';
import { radiologyService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { IoCloudUploadOutline, IoDocumentTextOutline, IoCloseCircleOutline } from 'react-icons/io5';

const RadiologyCompleteModal = ({ order, onClose, onSuccess }) => {
  const { toast } = useToast();
  const fileInputRef = useRef(null);
  const [impression, setImpression] = useState('');
  const [findings, setFindings] = useState('');
  const [reportFile, setReportFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [publishNow, setPublishNow] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setImpression(order.impression || '');
      setFindings(order.findings || '');
      setReportFile(null);
      setPreviewUrl('');
      setPublishNow(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [order]);

  useEffect(() => {
    if (!reportFile || !reportFile.type?.startsWith('image/')) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(reportFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [reportFile]);

  if (!order) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 10 * 1024 * 1024) {
      toast.error('File size cannot exceed 10 MB.');
      e.target.value = '';
      return;
    }
    setReportFile(file);
  };

  const handleClearFile = () => {
    setReportFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!impression.trim() && !findings.trim()) {
      toast.error('Please enter diagnostic impression or clinical findings.');
      return;
    }

    const nextStatus = order.status === 'Published' ? 'Published' : publishNow ? 'Published' : 'Completed';

    try {
      setSaving(true);
      if (reportFile) {
        const fd = new FormData();
        fd.append('reportFile', reportFile);
        fd.append('impression', impression.trim());
        fd.append('findings', findings.trim());
        if (order.status === 'In Progress' || order.status === 'Requested' || nextStatus === 'Published') {
          fd.append('status', nextStatus);
        }
        await radiologyService.uploadReport(order._id, fd);
        toast.success('Scan report & file uploaded successfully.');
      } else {
        await radiologyService.updateOrder(order._id, {
          status: nextStatus,
          impression: impression.trim(),
          findings: findings.trim()
        });
        toast.success(`Scan marked as ${nextStatus}.`);
      }
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save radiology report.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(order)}
      onClose={onClose}
      title={`Complete Imaging Scan • ${order.orderNumber || ''}`}
      maxWidth="560px"
    >
      <form onSubmit={handleSubmit}>
        <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
          <div><strong>Patient:</strong> {order.patient?.name || 'Patient'}</div>
          <div>
            <strong>Scan:</strong> {order.modality} {order.scanName ? `(${order.scanName})` : ''} — {order.bodyPart}
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label-custom">Diagnostic Impression *</label>
          <textarea
            required
            rows={3}
            placeholder="e.g. Normal chest study, lungs clear, no acute abnormality."
            className="form-control-custom"
            value={impression}
            onChange={(e) => setImpression(e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label className="form-label-custom">Clinical Findings (Optional)</label>
          <textarea
            rows={2}
            placeholder="Detailed scan observations..."
            className="form-control-custom"
            value={findings}
            onChange={(e) => setFindings(e.target.value)}
          />
        </div>

        {/* Temporarily commented out scan file upload per user request
        <div className="mb-3">
          <label className="form-label-custom">Upload Scan Film / Report File (PDF / Image)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <div
            className="p-3"
            style={{
              backgroundColor: reportFile ? '#F0FDF4' : '#F8FAFC',
              border: reportFile ? '1.5px dashed #10B981' : '1.5px dashed #CBD5E1',
              borderRadius: '5px'
            }}
          >
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                <IoDocumentTextOutline size={20} color={reportFile ? '#059669' : '#64748B'} />
                <div style={{ minWidth: 0 }}>
                  <div
                    className="text-truncate"
                    style={{ fontSize: '0.84rem', fontWeight: 700, color: reportFile ? '#065F46' : '#334155', maxWidth: '280px' }}
                  >
                    {reportFile
                      ? reportFile.name
                      : order.reportFileName
                      ? `Uploaded: ${order.reportFileName}`
                      : 'No scan file selected'}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
                    {reportFile
                      ? `${(reportFile.size / 1024).toFixed(1)} KB ready to upload`
                      : 'Supports PDF, PNG, JPG, WEBP (Max 10 MB)'}
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                {reportFile && (
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="btn btn-sm btn-light border d-flex align-items-center gap-1"
                    title="Remove selected file"
                  >
                    <IoCloseCircleOutline size={15} color="#DC2626" /> Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-sm d-flex align-items-center gap-1"
                  style={{
                    backgroundColor: '#0D9488',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    padding: '0.42rem 0.85rem',
                    borderRadius: '5px',
                    border: 'none'
                  }}
                >
                  <IoCloudUploadOutline size={16} />
                  {reportFile ? 'Change File' : 'Upload Report File'}
                </button>
              </div>
            </div>

            {previewUrl && (
              <div className="mt-2 pt-2" style={{ borderTop: '1px solid #BBF7D0' }}>
                <img
                  src={previewUrl}
                  alt="Scan preview"
                  style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '5px', border: '1px solid #CBD5E1' }}
                />
              </div>
            )}
          </div>
        </div>
        */}

        {order.status !== 'Published' && (
          <label className="d-flex align-items-center gap-2 mb-3" style={{ fontSize: '0.84rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
            />
            <span>Publish immediately to Patient & Doctor after saving</span>
          </label>
        )}

        <div className="d-flex justify-content-end gap-2 mt-3">
          <button type="button" disabled={saving} onClick={onClose} className="btn-secondary-custom">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary-custom">
            {saving ? 'Saving...' : reportFile ? 'Save & Upload Report' : 'Complete Scan'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default RadiologyCompleteModal;
