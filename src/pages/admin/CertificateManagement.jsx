import React, { useState, useEffect } from 'react';
import {
  certificateService,
  patientService,
  doctorService,
  settingService
} from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ActionBtn from '../../components/common/ActionButtons';
import SearchableSelect from '../../components/common/SearchableSelect';
import { printHospitalCertificateA4 } from '../../utils/printA4Document';
import {
  IoAddOutline,
  IoSearchOutline,
  IoPrintOutline,
  IoCloudUploadOutline,
  IoDownloadOutline,
  IoDocumentTextOutline,
  IoFolderOpenOutline
} from 'react-icons/io5';

const CERTIFICATE_TYPES = [
  'Refer Letter',
  'Birth Certificate',
  'Death Certificate',
  'Discharge Letter'
];

const DOCUMENT_TYPES = [
  'Lab Report',
  'Radiology / Scan',
  'Prescription',
  'Refer Letter',
  'Consent Form',
  'ID Proof',
  'Discharge Summary',
  'Other'
];

const TYPE_COLORS = {
  'Refer Letter': { bg: '#E0F2FE', text: '#0369A1', border: '#BAE6FD' },
  'Birth Certificate': { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' },
  'Death Certificate': { bg: '#F1F5F9', text: '#334155', border: '#CBD5E1' },
  'Discharge Letter': { bg: '#CCFBF1', text: '#0F766E', border: '#99F6E4' }
};

const createInitialCertForm = (certificateType = 'Refer Letter') => ({
  certificateType,
  patientId: '',
  patientName: '',
  patientAge: '',
  patientGender: '',
  patientPhone: '',
  patientAddress: '',
  doctorId: '',
  doctorName: '',
  issuedDate: new Date().toISOString().split('T')[0],
  status: 'Issued',
  remarks: '',
  referDetails: {
    referredToHospital: '',
    referredToDepartment: '',
    referredDoctor: '',
    reasonForReferral: '',
    clinicalSummary: '',
    vitalsAtReferral: '',
    urgency: 'Routine'
  },
  birthDetails: {
    childName: '',
    childGender: 'Male',
    dateOfBirth: new Date().toISOString().split('T')[0],
    timeOfBirth: '',
    birthWeight: '',
    deliveryType: 'Normal Delivery',
    motherName: '',
    fatherName: '',
    placeOfBirth: ''
  },
  deathDetails: {
    dateOfDeath: new Date().toISOString().split('T')[0],
    timeOfDeath: '',
    causeOfDeath: '',
    mannerOfDeath: 'Natural',
    wardOrLocation: '',
    certifiedBy: '',
    bodyHandedOverTo: ''
  },
  dischargeDetails: {
    admissionDate: '',
    dischargeDate: new Date().toISOString().split('T')[0],
    wardAndBed: '',
    admissionDiagnosis: '',
    finalDiagnosis: '',
    treatmentGiven: '',
    investigationsSummary: '',
    medicationsSummary: '',
    followUpInstructions: '',
    conditionAtDischarge: 'Stable'
  }
});

const toInputDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
};

const CertificateManagement = () => {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('certificates');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [certificates, setCertificates] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [hospitalSettings, setHospitalSettings] = useState(null);

  // Filters
  const [certTypeFilter, setCertTypeFilter] = useState('All');
  const [certSearch, setCertSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('All');
  const [docSearch, setDocSearch] = useState('');

  // Certificate Modals
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [editingCertId, setEditingCertId] = useState(null);
  const [certForm, setCertForm] = useState(createInitialCertForm());
  const [viewCert, setViewCert] = useState(null);
  const [deleteCertTarget, setDeleteCertTarget] = useState(null);

  // Document Upload Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    patientId: '',
    documentTitle: '',
    documentType: 'Lab Report',
    recordDate: new Date().toISOString().split('T')[0],
    notes: '',
    file: null
  });
  const [deleteDocTarget, setDeleteDocTarget] = useState(null);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [certsRes, docsRes, patRes, docRes, settingsRes] = await Promise.all([
        certificateService.getCertificates({ limit: 100 }),
        certificateService.getDocuments({ limit: 100 }),
        patientService.getPatients({ limit: 150 }).catch(() => ({ data: { patients: [] } })),
        doctorService.getDoctors().catch(() => ({ data: { doctors: [] } })),
        settingService.getSettings().catch(() => ({ data: { settings: null } }))
      ]);
      setCertificates(certsRes.data?.certificates || []);
      setDocuments(docsRes.data?.documents || []);
      setPatients(
        (patRes.data?.patients || [])
          .map((item) => (item?.user ? { ...item.user, profile: item.profile } : item))
          .filter((item) => item && item._id)
      );
      setDoctors(
        (docRes.data?.doctors || [])
          .map((item) => (item?.user ? { ...item.user, specialization: item.specialization, department: item.department } : item))
          .filter((item) => item && item._id)
      );
      setHospitalSettings(settingsRes.data?.settings || null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load certificates & documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSelectPatientForCert = (patientId) => {
    const p = patients.find((item) => item._id === patientId);
    let computedAge = '';
    if (p?.profile?.dateOfBirth) {
      const years = Math.floor((Date.now() - new Date(p.profile.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      if (years >= 0 && years < 140) computedAge = `${years} yrs`;
    } else if (p?.profile?.age) {
      computedAge = String(p.profile.age);
    }
    const validGender = ['Male', 'Female', 'Other'].includes(p?.profile?.gender) ? p.profile.gender : '';

    setCertForm((prev) => ({
      ...prev,
      patientId: patientId || '',
      patientName: p?.name || prev.patientName,
      patientPhone: p?.phone || prev.patientPhone,
      patientAge: computedAge || prev.patientAge,
      patientGender: validGender || prev.patientGender,
      patientAddress: p?.profile?.address || prev.patientAddress
    }));
  };

  const handleSelectDoctorForCert = (doctorId) => {
    const d = doctors.find((item) => item._id === doctorId);
    setCertForm((prev) => ({
      ...prev,
      doctorId: doctorId || '',
      doctorName: d?.name || prev.doctorName
    }));
  };

  const updateNestedField = (section, key, value) => {
    setCertForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const openCreateCertModal = (type = 'Refer Letter') => {
    setEditingCertId(null);
    setCertForm(createInitialCertForm(type));
    setIsCertModalOpen(true);
  };

  const openEditCertModal = (cert) => {
    setEditingCertId(cert._id);
    const defaults = createInitialCertForm(cert.certificateType);
    setCertForm({
      ...defaults,
      certificateType: cert.certificateType,
      patientId: cert.patient?._id || '',
      patientName: cert.patientName || '',
      patientAge: cert.patientAge || '',
      patientGender: cert.patientGender || '',
      patientPhone: cert.patientPhone || '',
      patientAddress: cert.patientAddress || '',
      doctorId: cert.doctor?._id || '',
      doctorName: cert.doctorName || '',
      issuedDate: toInputDate(cert.issuedDate) || defaults.issuedDate,
      status: cert.status || 'Issued',
      remarks: cert.remarks || '',
      referDetails: { ...defaults.referDetails, ...(cert.referDetails || {}) },
      birthDetails: {
        ...defaults.birthDetails,
        ...(cert.birthDetails || {}),
        dateOfBirth: toInputDate(cert.birthDetails?.dateOfBirth)
      },
      deathDetails: {
        ...defaults.deathDetails,
        ...(cert.deathDetails || {}),
        dateOfDeath: toInputDate(cert.deathDetails?.dateOfDeath)
      },
      dischargeDetails: {
        ...defaults.dischargeDetails,
        ...(cert.dischargeDetails || {}),
        admissionDate: toInputDate(cert.dischargeDetails?.admissionDate),
        dischargeDate: toInputDate(cert.dischargeDetails?.dischargeDate)
      }
    });
    setIsCertModalOpen(true);
  };

  const handleSaveCertificate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    try {
      setSubmitting(true);
      const payload = { ...certForm };
      if (!payload.patientId) delete payload.patientId;
      if (!payload.doctorId) delete payload.doctorId;

      if (editingCertId) {
        await certificateService.updateCertificate(editingCertId, payload);
        toast.success('Certificate updated successfully.', { title: 'Updated' });
      } else {
        await certificateService.createCertificate(payload);
        toast.success(`${certForm.certificateType} generated successfully.`, { title: 'Certificate Issued' });
      }
      setIsCertModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save certificate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCertificate = async () => {
    if (!deleteCertTarget || submitting) return;
    try {
      setSubmitting(true);
      await certificateService.deleteCertificate(deleteCertTarget._id);
      toast.success('Certificate deleted.', { title: 'Deleted' });
      setDeleteCertTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete certificate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!docForm.patientId || !docForm.documentTitle.trim() || !docForm.file) {
      return toast.warning('Patient, document title, and file are required.');
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('patientId', docForm.patientId);
      formData.append('documentTitle', docForm.documentTitle.trim());
      formData.append('documentType', docForm.documentType);
      formData.append('recordDate', docForm.recordDate);
      formData.append('notes', docForm.notes);
      formData.append('documentFile', docForm.file);

      await certificateService.uploadDocument(formData);
      toast.success('Patient document uploaded to vault.', { title: 'Uploaded' });
      setIsUploadModalOpen(false);
      setDocForm({
        patientId: '',
        documentTitle: '',
        documentType: 'Lab Report',
        recordDate: new Date().toISOString().split('T')[0],
        notes: '',
        file: null
      });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload document.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadDocument = async (docItem) => {
    try {
      const res = await certificateService.downloadDocument(docItem._id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', docItem.fileName || 'patient-document');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to download document file.');
    }
  };

  const handleDeleteDocument = async () => {
    if (!deleteDocTarget || submitting) return;
    try {
      setSubmitting(true);
      await certificateService.deleteDocument(deleteDocTarget._id);
      toast.success('Patient document deleted.', { title: 'Deleted' });
      setDeleteDocTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete document.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCertificates = certificates.filter((c) => {
    if (certTypeFilter !== 'All' && c.certificateType !== certTypeFilter) return false;
    if (!certSearch.trim()) return true;
    const term = certSearch.toLowerCase();
    return (
      c.certificateNumber?.toLowerCase().includes(term) ||
      c.patientName?.toLowerCase().includes(term) ||
      c.doctorName?.toLowerCase().includes(term) ||
      c.patientPhone?.toLowerCase().includes(term)
    );
  });

  const filteredDocuments = documents.filter((d) => {
    if (docTypeFilter !== 'All' && d.documentType !== docTypeFilter) return false;
    if (!docSearch.trim()) return true;
    const term = docSearch.toLowerCase();
    return (
      d.documentTitle?.toLowerCase().includes(term) ||
      d.fileName?.toLowerCase().includes(term) ||
      d.patient?.name?.toLowerCase().includes(term)
    );
  });

  const certColumns = [
    {
      header: 'Ref No. & Date',
      render: (c) => (
        <div>
          <span className="font-monospace fw-bold" style={{ fontSize: '0.8rem', color: '#0F172A' }}>
            {c.certificateNumber}
          </span>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
            {new Date(c.issuedDate || c.createdAt).toLocaleDateString('en-IN')}
          </div>
        </div>
      )
    },
    {
      header: 'Certificate / Letter',
      render: (c) => {
        const style = TYPE_COLORS[c.certificateType] || TYPE_COLORS['Refer Letter'];
        return (
          <span
            style={{
              backgroundColor: style.bg,
              color: style.text,
              border: `1px solid ${style.border}`,
              fontSize: '0.76rem',
              fontWeight: 700,
              padding: '0.2rem 0.55rem',
              borderRadius: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            {c.certificateType}
          </span>
        );
      }
    },
    {
      header: 'Patient / Person',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{c.patientName}</div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
            {[c.patientAge, c.patientGender, c.patientPhone].filter(Boolean).join(' • ') || 'Registered Record'}
          </div>
        </div>
      )
    },
    {
      header: 'Key Details',
      render: (c) => {
        if (c.certificateType === 'Refer Letter') {
          return <span style={{ fontSize: '0.82rem' }}>To: <strong>{c.referDetails?.referredToHospital || '-'}</strong></span>;
        }
        if (c.certificateType === 'Birth Certificate') {
          return <span style={{ fontSize: '0.82rem' }}>Mother: <strong>{c.birthDetails?.motherName || '-'}</strong></span>;
        }
        if (c.certificateType === 'Death Certificate') {
          return <span style={{ fontSize: '0.82rem' }}>Cause: <strong>{c.deathDetails?.causeOfDeath || '-'}</strong></span>;
        }
        return <span style={{ fontSize: '0.82rem' }}>Diagnosis: <strong>{c.dischargeDetails?.finalDiagnosis || '-'}</strong></span>;
      }
    },
    {
      header: 'Doctor',
      render: (c) => <span style={{ fontSize: '0.82rem', color: '#334155' }}>{c.doctorName || c.doctor?.name || '-'}</span>
    },
    {
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />
    },
    {
      header: 'Actions',
      render: (c) => (
        <div className="d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
            onClick={() => printHospitalCertificateA4({ certificate: c, hospitalSettings })}
            style={{ fontSize: '0.75rem', fontWeight: 700, backgroundColor: '#F0FDF4', color: '#059669', borderColor: '#A7F3D0' }}
          >
            <IoPrintOutline size={15} /> Print
          </button>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewCert(c)} />
          <ActionBtn variant="edit" label="Edit" size="sm" onClick={() => openEditCertModal(c)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteCertTarget(c)} />
        </div>
      )
    }
  ];

  const docColumns = [
    {
      header: 'Document Title',
      render: (d) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{d.documentTitle}</div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{d.fileName}</div>
        </div>
      )
    },
    {
      header: 'Patient',
      render: (d) => (
        <div>
          <div style={{ fontWeight: 600 }}>{d.patient?.name || 'Patient'}</div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{d.patient?.phone || ''}</div>
        </div>
      )
    },
    {
      header: 'Category',
      render: (d) => (
        <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: '#F1F5F9', color: '#334155' }}>
          {d.documentType}
        </span>
      )
    },
    {
      header: 'Record Date',
      render: (d) => (
        <span style={{ fontSize: '0.82rem', color: '#475569' }}>
          {new Date(d.recordDate || d.createdAt).toLocaleDateString('en-IN')}
        </span>
      )
    },
    {
      header: 'Uploaded By',
      render: (d) => <span style={{ fontSize: '0.82rem' }}>{d.uploadedBy?.name || 'Staff'}</span>
    },
    {
      header: 'Actions',
      render: (d) => (
        <div className="d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
            onClick={() => handleDownloadDocument(d)}
            style={{ fontSize: '0.75rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' }}
          >
            <IoDownloadOutline size={15} /> Download
          </button>
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteDocTarget(d)} />
        </div>
      )
    }
  ];

  const renderTypeSpecificInputs = () => {
    if (certForm.certificateType === 'Refer Letter') {
      const r = certForm.referDetails;
      return (
        <div className="col-12">
          <div className="p-3 rounded" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <h6 style={{ fontWeight: 800, color: '#0369A1', marginBottom: '0.75rem' }}>Refer Letter Details</h6>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Referred To Hospital *</label>
                <input
                  type="text"
                  required
                  value={r.referredToHospital}
                  onChange={(e) => updateNestedField('referDetails', 'referredToHospital', e.target.value)}
                  placeholder="e.g. AIIMS / City Super Specialty Hospital"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Department / Specialty</label>
                <input
                  type="text"
                  value={r.referredToDepartment}
                  onChange={(e) => updateNestedField('referDetails', 'referredToDepartment', e.target.value)}
                  placeholder="e.g. Neurosurgery / Cardiology"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Referred Doctor (Optional)</label>
                <input
                  type="text"
                  value={r.referredDoctor}
                  onChange={(e) => updateNestedField('referDetails', 'referredDoctor', e.target.value)}
                  placeholder="Dr. Name or Concerned Specialist"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Referral Urgency</label>
                <select
                  value={r.urgency}
                  onChange={(e) => updateNestedField('referDetails', 'urgency', e.target.value)}
                  className="form-select-custom"
                >
                  <option value="Routine">Routine</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
              <div className="col-12">
                <label className="form-label-custom">Reason for Referral *</label>
                <textarea
                  rows={2}
                  required
                  value={r.reasonForReferral}
                  onChange={(e) => updateNestedField('referDetails', 'reasonForReferral', e.target.value)}
                  placeholder="Reason for transfer / higher center evaluation..."
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-8">
                <label className="form-label-custom">Clinical Summary & Treatment Given</label>
                <textarea
                  rows={2}
                  value={r.clinicalSummary}
                  onChange={(e) => updateNestedField('referDetails', 'clinicalSummary', e.target.value)}
                  placeholder="Brief history, vitals, and initial treatment given..."
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Vitals at Referral</label>
                <input
                  type="text"
                  value={r.vitalsAtReferral}
                  onChange={(e) => updateNestedField('referDetails', 'vitalsAtReferral', e.target.value)}
                  placeholder="BP 120/80, SpO2 98%"
                  className="form-control-custom"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (certForm.certificateType === 'Birth Certificate') {
      const b = certForm.birthDetails;
      return (
        <div className="col-12">
          <div className="p-3 rounded" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
            <h6 style={{ fontWeight: 800, color: '#15803D', marginBottom: '0.75rem' }}>Birth Record Details</h6>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Mother Name *</label>
                <input
                  type="text"
                  required
                  value={b.motherName}
                  onChange={(e) => updateNestedField('birthDetails', 'motherName', e.target.value)}
                  placeholder="Mother full name"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Father Name</label>
                <input
                  type="text"
                  value={b.fatherName}
                  onChange={(e) => updateNestedField('birthDetails', 'fatherName', e.target.value)}
                  placeholder="Father full name"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Child Name (or Baby of ...)</label>
                <input
                  type="text"
                  value={b.childName}
                  onChange={(e) => updateNestedField('birthDetails', 'childName', e.target.value)}
                  placeholder="e.g. Baby of Priya Sharma"
                  className="form-control-custom"
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Child Gender</label>
                <select
                  value={b.childGender}
                  onChange={(e) => updateNestedField('birthDetails', 'childGender', e.target.value)}
                  className="form-select-custom"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Birth Weight</label>
                <input
                  type="text"
                  value={b.birthWeight}
                  onChange={(e) => updateNestedField('birthDetails', 'birthWeight', e.target.value)}
                  placeholder="e.g. 3.1 kg"
                  className="form-control-custom"
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Date of Birth *</label>
                <input
                  type="date"
                  required
                  value={b.dateOfBirth}
                  onChange={(e) => updateNestedField('birthDetails', 'dateOfBirth', e.target.value)}
                  className="form-control-custom"
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Time of Birth</label>
                <input
                  type="time"
                  value={b.timeOfBirth}
                  onChange={(e) => updateNestedField('birthDetails', 'timeOfBirth', e.target.value)}
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Delivery Type</label>
                <input
                  type="text"
                  value={b.deliveryType}
                  onChange={(e) => updateNestedField('birthDetails', 'deliveryType', e.target.value)}
                  placeholder="Normal / LSCS"
                  className="form-control-custom"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (certForm.certificateType === 'Death Certificate') {
      const d = certForm.deathDetails;
      return (
        <div className="col-12">
          <div className="p-3 rounded" style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1' }}>
            <h6 style={{ fontWeight: 800, color: '#334155', marginBottom: '0.75rem' }}>Death Certification Details</h6>
            <div className="row g-3">
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Date of Death *</label>
                <input
                  type="date"
                  required
                  value={d.dateOfDeath}
                  onChange={(e) => updateNestedField('deathDetails', 'dateOfDeath', e.target.value)}
                  className="form-control-custom"
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label-custom">Time of Death</label>
                <input
                  type="time"
                  value={d.timeOfDeath}
                  onChange={(e) => updateNestedField('deathDetails', 'timeOfDeath', e.target.value)}
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Ward / Location</label>
                <input
                  type="text"
                  value={d.wardOrLocation}
                  onChange={(e) => updateNestedField('deathDetails', 'wardOrLocation', e.target.value)}
                  placeholder="e.g. ICU Bed-02 / Emergency"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12">
                <label className="form-label-custom">Cause of Death *</label>
                <textarea
                  rows={2}
                  required
                  value={d.causeOfDeath}
                  onChange={(e) => updateNestedField('deathDetails', 'causeOfDeath', e.target.value)}
                  placeholder="Primary & immediate clinical cause of death..."
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Manner of Death</label>
                <input
                  type="text"
                  value={d.mannerOfDeath}
                  onChange={(e) => updateNestedField('deathDetails', 'mannerOfDeath', e.target.value)}
                  placeholder="Natural / Accidental / Medical"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Certified By</label>
                <input
                  type="text"
                  value={d.certifiedBy}
                  onChange={(e) => updateNestedField('deathDetails', 'certifiedBy', e.target.value)}
                  placeholder="Certifying Doctor Name"
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label-custom">Body Handed Over To</label>
                <input
                  type="text"
                  value={d.bodyHandedOverTo}
                  onChange={(e) => updateNestedField('deathDetails', 'bodyHandedOverTo', e.target.value)}
                  placeholder="Relative Name & Relation"
                  className="form-control-custom"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    const dis = certForm.dischargeDetails;
    return (
      <div className="col-12">
        <div className="p-3 rounded" style={{ backgroundColor: '#F0FDFA', border: '1px solid #99F6E4' }}>
          <h6 style={{ fontWeight: 800, color: '#0F766E', marginBottom: '0.75rem' }}>Discharge Letter Summary</h6>
          <div className="row g-3">
            <div className="col-6 col-md-4">
              <label className="form-label-custom">Admission Date</label>
              <input
                type="date"
                value={dis.admissionDate}
                onChange={(e) => updateNestedField('dischargeDetails', 'admissionDate', e.target.value)}
                className="form-control-custom"
              />
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label-custom">Discharge Date</label>
              <input
                type="date"
                value={dis.dischargeDate}
                onChange={(e) => updateNestedField('dischargeDetails', 'dischargeDate', e.target.value)}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label-custom">Ward & Bed</label>
              <input
                type="text"
                value={dis.wardAndBed}
                onChange={(e) => updateNestedField('dischargeDetails', 'wardAndBed', e.target.value)}
                placeholder="e.g. General Ward / BED-101"
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Admission Diagnosis</label>
              <input
                type="text"
                value={dis.admissionDiagnosis}
                onChange={(e) => updateNestedField('dischargeDetails', 'admissionDiagnosis', e.target.value)}
                placeholder="Initial diagnosis at admission"
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Final Diagnosis *</label>
              <input
                type="text"
                required
                value={dis.finalDiagnosis}
                onChange={(e) => updateNestedField('dischargeDetails', 'finalDiagnosis', e.target.value)}
                placeholder="Confirmed final diagnosis"
                className="form-control-custom"
              />
            </div>
            <div className="col-12">
              <label className="form-label-custom">Treatment Given</label>
              <textarea
                rows={2}
                value={dis.treatmentGiven}
                onChange={(e) => updateNestedField('dischargeDetails', 'treatmentGiven', e.target.value)}
                placeholder="Procedures, IV fluids, hospital course..."
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Investigations / Jaanch Summary</label>
              <textarea
                rows={2}
                value={dis.investigationsSummary}
                onChange={(e) => updateNestedField('dischargeDetails', 'investigationsSummary', e.target.value)}
                placeholder="CBC, X-Ray, LFT, KFT results..."
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Medications / Dawai Advice</label>
              <textarea
                rows={2}
                value={dis.medicationsSummary}
                onChange={(e) => updateNestedField('dischargeDetails', 'medicationsSummary', e.target.value)}
                placeholder="Medicines given & discharge Rx..."
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-8">
              <label className="form-label-custom">Follow-Up Instructions</label>
              <input
                type="text"
                value={dis.followUpInstructions}
                onChange={(e) => updateNestedField('dischargeDetails', 'followUpInstructions', e.target.value)}
                placeholder="Review after 7 days in OPD..."
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label-custom">Condition at Discharge</label>
              <input
                type="text"
                value={dis.conditionAtDischarge}
                onChange={(e) => updateNestedField('dischargeDetails', 'conditionAtDischarge', e.target.value)}
                placeholder="Stable / Improved"
                className="form-control-custom"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Certificates, Letters & Patient Documents"
        subtitle="Generate official Refer Letters, Birth & Death Certificates, Discharge Letters, and manage uploaded patient documents"
        actionButton={
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="btn-secondary-custom d-flex align-items-center gap-2"
            >
              <IoCloudUploadOutline size={18} /> Upload Patient Document
            </button>
            <button
              type="button"
              onClick={() => openCreateCertModal('Refer Letter')}
              className="btn-primary-custom d-flex align-items-center gap-2"
            >
              <IoAddOutline size={18} /> Issue Certificate / Letter
            </button>
          </div>
        }
      />

      {/* Quick Issue Shortcut Cards */}
      <div className="row g-3 mb-4">
        {CERTIFICATE_TYPES.map((type) => {
          const count = certificates.filter((c) => c.certificateType === type).length;
          const style = TYPE_COLORS[type];
          return (
            <div className="col-6 col-lg-3" key={type}>
              <div
                onClick={() => {
                  setActiveTab('certificates');
                  openCreateCertModal(type);
                }}
                style={{
                  cursor: 'pointer',
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${style.border}`,
                  borderRadius: '12px',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: style.text }}>{type}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A' }}>{count}</div>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.55rem',
                    borderRadius: '6px',
                    backgroundColor: style.bg,
                    color: style.text
                  }}
                >
                  + Create
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Module Tabs */}
      <div className="d-flex gap-2 mb-3">
        <button
          type="button"
          onClick={() => setActiveTab('certificates')}
          className={activeTab === 'certificates' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoDocumentTextOutline className="me-1" /> Certificates & Letters ({certificates.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={activeTab === 'documents' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoFolderOpenOutline className="me-1" /> Patient Document Vault ({documents.length})
        </button>
      </div>

      {activeTab === 'certificates' ? (
        <GlassCard>
          <div className="row g-3 align-items-center mb-3">
            <div className="col-12 col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <IoSearchOutline className="text-muted" />
                </span>
                <input
                  type="text"
                  placeholder="Search by Ref No., patient name, doctor, or phone..."
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  className="form-control form-control-custom border-start-0"
                />
              </div>
            </div>
            <div className="col-12 col-md-5">
              <select
                value={certTypeFilter}
                onChange={(e) => setCertTypeFilter(e.target.value)}
                className="form-select-custom"
              >
                <option value="All">All Certificate & Letter Types</option>
                {CERTIFICATE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            columns={certColumns}
            data={filteredCertificates}
            loading={loading}
            emptyMessage="No certificates or letters generated yet. Click '+ Issue Certificate / Letter' above to create one."
          />
        </GlassCard>
      ) : (
        <GlassCard>
          <div className="row g-3 align-items-center mb-3">
            <div className="col-12 col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <IoSearchOutline className="text-muted" />
                </span>
                <input
                  type="text"
                  placeholder="Search by document title, filename, or patient name..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  className="form-control form-control-custom border-start-0"
                />
              </div>
            </div>
            <div className="col-12 col-md-5">
              <select
                value={docTypeFilter}
                onChange={(e) => setDocTypeFilter(e.target.value)}
                className="form-select-custom"
              >
                <option value="All">All Document Categories</option>
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            columns={docColumns}
            data={filteredDocuments}
            loading={loading}
            emptyMessage="No patient documents uploaded yet. Click 'Upload Patient Document' to upload PDFs or scanned papers."
          />
        </GlassCard>
      )}

      {/* Create / Edit Certificate Modal */}
      <Modal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        title={editingCertId ? `Edit ${certForm.certificateType}` : `Issue ${certForm.certificateType}`}
        maxWidth="820px"
      >
        <form onSubmit={handleSaveCertificate}>
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label className="form-label-custom">Certificate / Letter Type *</label>
              <select
                value={certForm.certificateType}
                disabled={!!editingCertId}
                onChange={(e) => setCertForm({ ...createInitialCertForm(e.target.value), patientId: certForm.patientId, patientName: certForm.patientName, patientPhone: certForm.patientPhone })}
                className="form-select-custom"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-custom">Link Registered Patient (Optional)</label>
              <SearchableSelect
                value={certForm.patientId}
                onChange={(e) => handleSelectPatientForCert(e.target.value)}
                placeholder="-- Select Patient --"
                options={patients}
                getOptionValue={(p) => p._id}
                getOptionLabel={(p) => `${p.name} (${p.phone || 'N/A'})`}
                emptyText="No patient found"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-custom">Attending Doctor (Optional)</label>
              <SearchableSelect
                value={certForm.doctorId}
                onChange={(e) => handleSelectDoctorForCert(e.target.value)}
                placeholder="-- Select Doctor --"
                options={doctors}
                getOptionValue={(d) => d._id}
                getOptionLabel={(d) => `Dr. ${d.name}`}
                emptyText="No doctor found"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-custom">Patient / Person Full Name *</label>
              <input
                type="text"
                required
                value={certForm.patientName}
                onChange={(e) => setCertForm({ ...certForm, patientName: e.target.value })}
                placeholder="Full name printed on document"
                className="form-control-custom"
              />
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label-custom">Age</label>
              <input
                type="text"
                value={certForm.patientAge}
                onChange={(e) => setCertForm({ ...certForm, patientAge: e.target.value })}
                placeholder="34 yrs"
                className="form-control-custom"
              />
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label-custom">Gender</label>
              <select
                value={certForm.patientGender}
                onChange={(e) => setCertForm({ ...certForm, patientGender: e.target.value })}
                className="form-select-custom"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label-custom">Contact Phone</label>
              <input
                type="text"
                value={certForm.patientPhone}
                onChange={(e) => setCertForm({ ...certForm, patientPhone: e.target.value })}
                placeholder="Mobile number"
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label-custom">Address</label>
              <input
                type="text"
                value={certForm.patientAddress}
                onChange={(e) => setCertForm({ ...certForm, patientAddress: e.target.value })}
                placeholder="Residential address"
                className="form-control-custom"
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-custom">Doctor Name (Print)</label>
              <input
                type="text"
                value={certForm.doctorName}
                onChange={(e) => setCertForm({ ...certForm, doctorName: e.target.value })}
                placeholder="Dr. Name"
                className="form-control-custom"
              />
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label-custom">Issue Date</label>
              <input
                type="date"
                value={certForm.issuedDate}
                onChange={(e) => setCertForm({ ...certForm, issuedDate: e.target.value })}
                className="form-control-custom"
              />
            </div>

            {renderTypeSpecificInputs()}

            <div className="col-12 col-md-9">
              <label className="form-label-custom">Additional Remarks (Optional)</label>
              <input
                type="text"
                value={certForm.remarks}
                onChange={(e) => setCertForm({ ...certForm, remarks: e.target.value })}
                placeholder="Any special hospital remarks..."
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-3">
              <label className="form-label-custom">Status</label>
              <select
                value={certForm.status}
                onChange={(e) => setCertForm({ ...certForm, status: e.target.value })}
                className="form-select-custom"
              >
                <option value="Issued">Issued</option>
                <option value="Draft">Draft</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsCertModalOpen(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Saving...' : editingCertId ? 'Update Document' : 'Generate & Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Certificate Preview Modal */}
      {viewCert && (
        <Modal
          isOpen={!!viewCert}
          onClose={() => setViewCert(null)}
          title={`${viewCert.certificateType} • ${viewCert.certificateNumber}`}
          maxWidth="660px"
        >
          <div className="p-3 rounded mb-3" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <div className="d-flex justify-content-between mb-2">
              <strong>{viewCert.patientName}</strong>
              <StatusBadge status={viewCert.status} />
            </div>
            <div style={{ fontSize: '0.84rem', color: '#475569' }}>
              <div><strong>Issued On:</strong> {new Date(viewCert.issuedDate || viewCert.createdAt).toLocaleDateString('en-IN')}</div>
              <div><strong>Doctor:</strong> {viewCert.doctorName || viewCert.doctor?.name || 'N/A'}</div>
              {viewCert.remarks && <div><strong>Remarks:</strong> {viewCert.remarks}</div>}
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" onClick={() => setViewCert(null)} className="btn-secondary-custom">
              Close
            </button>
            <button
              type="button"
              onClick={() => printHospitalCertificateA4({ certificate: viewCert, hospitalSettings })}
              className="btn-primary-custom d-flex align-items-center gap-2"
            >
              <IoPrintOutline size={18} /> Print Official A4 Document
            </button>
          </div>
        </Modal>
      )}

      {/* Upload Patient Document Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload Patient Document / External Paper"
        maxWidth="580px"
      >
        <form onSubmit={handleUploadDocument}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-custom">Select Patient *</label>
              <SearchableSelect
                value={docForm.patientId}
                onChange={(e) => setDocForm({ ...docForm, patientId: e.target.value })}
                required
                placeholder="-- Select Patient --"
                options={patients}
                getOptionValue={(p) => p._id}
                getOptionLabel={(p) => `${p.name} (${p.phone || 'N/A'})`}
                emptyText="No patient found"
              />
            </div>

            <div className="col-12 col-md-7">
              <label className="form-label-custom">Document Title *</label>
              <input
                type="text"
                required
                value={docForm.documentTitle}
                onChange={(e) => setDocForm({ ...docForm, documentTitle: e.target.value })}
                placeholder="e.g. Old MRI Report / Consent Form"
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-5">
              <label className="form-label-custom">Category</label>
              <select
                value={docForm.documentType}
                onChange={(e) => setDocForm({ ...docForm, documentType: e.target.value })}
                className="form-select-custom"
              >
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-5">
              <label className="form-label-custom">Document Date</label>
              <input
                type="date"
                value={docForm.recordDate}
                onChange={(e) => setDocForm({ ...docForm, recordDate: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-7">
              <label className="form-label-custom">Attach File (PDF / Image, max 10MB) *</label>
              <input
                type="file"
                required
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setDocForm({ ...docForm, file: e.target.files?.[0] || null })}
                className="form-control form-control-custom"
              />
            </div>

            <div className="col-12">
              <label className="form-label-custom">Notes (Optional)</label>
              <textarea
                rows={2}
                value={docForm.notes}
                onChange={(e) => setDocForm({ ...docForm, notes: e.target.value })}
                placeholder="Optional clinical or desk notes..."
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsUploadModalOpen(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteCertTarget}
        onClose={() => setDeleteCertTarget(null)}
        onConfirm={handleDeleteCertificate}
        loading={submitting}
        title="Delete Certificate / Letter"
        message={`Are you sure you want to permanently delete ${deleteCertTarget?.certificateType} (${deleteCertTarget?.certificateNumber})?`}
        confirmText="Delete"
        confirmVariant="danger"
      />

      <ConfirmDialog
        isOpen={!!deleteDocTarget}
        onClose={() => setDeleteDocTarget(null)}
        onConfirm={handleDeleteDocument}
        loading={submitting}
        title="Delete Patient Document"
        message={`Are you sure you want to permanently delete "${deleteDocTarget?.documentTitle}"?`}
        confirmText="Delete"
        confirmVariant="danger"
      />
    </div>
  );
};

export default CertificateManagement;
