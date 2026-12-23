import React, { useState, useEffect } from 'react';
import { bedService, departmentService, patientService, doctorService, settingService } from '../../services/api';
import { printHospitalCertificateA4 } from '../../utils/printA4Document';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import RequestQuotaModal from '../../components/common/RequestQuotaModal';
import SearchableSelect from '../../components/common/SearchableSelect';
import {
  IoAddOutline,
  IoSearchOutline,
  IoCreateOutline,
  IoTrashOutline,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoBuildOutline,
  IoInformationCircleOutline,
  IoSwapHorizontalOutline,
  IoLogOutOutline,
  IoLogInOutline,
  IoTimeOutline,
  IoPersonOutline,
  IoDocumentTextOutline,
  IoPrintOutline
} from 'react-icons/io5';
import { MdHotel, MdDomain, MdMeetingRoom } from 'react-icons/md';

const WARD_TYPES = [
  'General Ward',
  'ICU',
  'HDU',
  'CCU',
  'NICU',
  'Emergency',
  'Semi-Private',
  'Private Deluxe',
  'Post-Op Recovery',
  'Maternity'
];

const BedManagement = () => {
  const { toast } = useToast();
  const [beds, setBeds] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentSummary, setDepartmentSummary] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, occupied: 0, maintenance: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Lists for Dropdowns
  const [registeredPatients, setRegisteredPatients] = useState([]);
  const [doctorsList, setDoctorsList] = useState([]);
  const [availableBedsList, setAvailableBedsList] = useState([]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [selectedBed, setSelectedBed] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null, danger: false });
  const [quotaExceededModal, setQuotaExceededModal] = useState(null);

  // Bed Stay History List
  const [bedHistoryList, setBedHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [hospitalSettings, setHospitalSettings] = useState(null);
  const [dischargeContextLoading, setDischargeContextLoading] = useState(false);
  const [dischargeContextCounts, setDischargeContextCounts] = useState(null);
  const [issuedDischargeLetter, setIssuedDischargeLetter] = useState(null);

  // Form State
  const initialForm = {
    bedNumber: '',
    department: '',
    wardType: 'General Ward',
    roomNumber: '',
    floor: 'Ground Floor',
    dailyCharge: 1000,
    status: 'available',
    notes: ''
  };
  const [formData, setFormData] = useState(initialForm);

  // Quick Status Form
  const [statusForm, setStatusForm] = useState({
    status: 'available',
    patientName: ''
  });

  // Check-In (Admit) Form
  const initialCheckInForm = {
    patient: '',
    patientName: '',
    patientPhone: '',
    attendingDoctor: '',
    checkInTime: new Date().toISOString().slice(0, 16),
    expectedCheckOutTime: '',
    admissionReason: '',
    notes: ''
  };
  const [checkInForm, setCheckInForm] = useState(initialCheckInForm);

  // Transfer Form
  const initialTransferForm = {
    targetBedId: '',
    transferReason: '',
    notes: ''
  };
  const [transferForm, setTransferForm] = useState(initialTransferForm);

  // Check-Out (Discharge) Form
  const initialCheckOutForm = {
    actualCheckOutTime: new Date().toISOString().slice(0, 16),
    dischargeNotes: '',
    finalDiagnosis: '',
    investigationsSummary: '',
    medicationsSummary: '',
    treatmentGiven: '',
    followUpInstructions: '',
    conditionAtDischarge: 'Stable',
    generateDischargeLetter: true
  };
  const [checkOutForm, setCheckOutForm] = useState(initialCheckOutForm);

  useEffect(() => {
    fetchDepartments();
    fetchSummary();
    fetchRegisteredPatients();
    fetchDoctors();
    settingService.getSettings().then((r) => setHospitalSettings(r.data?.settings || null)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchBeds();
  }, [page, deptFilter, statusFilter, wardFilter]);

  const fetchDepartments = async () => {
    try {
      const res = await departmentService.getDepartments({ limit: 100 });
      setDepartments(res.data.departments || []);
    } catch (err) {
      console.error('Failed to load departments', err);
    }
  };

  const fetchRegisteredPatients = async () => {
    try {
      const res = await patientService.getPatients({ limit: 150 });
      const activePatients = (res.data?.patients || []).filter((patient) => {
        const account = patient?.user || patient;
        return !account.status || account.status === 'active';
      });
      setRegisteredPatients(activePatients);
    } catch (err) {
      console.warn('Could not load patients list', err);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await doctorService.getDoctors({ limit: 100 });
      const activeDoctors = (res.data?.doctors || []).filter((doctor) => {
        return Boolean(doctor?.user?._id) &&
          (!doctor.user.status || doctor.user.status === 'active');
      });
      setDoctorsList(activeDoctors);
    } catch (err) {
      console.warn('Could not load doctors list', err);
    }
  };

  const fetchSummary = async () => {
    try {
      const res = await bedService.getDepartmentBedSummary();
      setDepartmentSummary(res.data.summary || []);
    } catch (err) {
      console.error('Failed to load bed summary', err);
    }
  };

  const fetchBeds = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        department: deptFilter !== 'all' ? deptFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        wardType: wardFilter !== 'all' ? wardFilter : undefined,
        search: search.trim() || undefined
      };
      const res = await bedService.getBeds(params);
      setBeds(res.data.beds || []);
      setTotal(res.data.total || 0);
      if (res.data.stats) setStats(res.data.stats);
    } catch (err) {
      toast.error('Failed to load beds');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBeds();
  };

  const [generatingCode, setGeneratingCode] = useState(false);

  // Auto fetch next bed number whenever department or ward type changes in create modal
  const fetchNextBedCode = async (deptId, ward) => {
    if (!deptId) return;
    try {
      setGeneratingCode(true);
      const res = await bedService.getNextBedNumber({ department: deptId, wardType: ward });
      if (res.data?.bedNumber) {
        setFormData((prev) => ({
          ...prev,
          bedNumber: res.data.bedNumber
        }));
      }
    } catch (err) {
      console.warn('Auto code generation fallback:', err);
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleOpenAdd = () => {
    const defaultDept = departments[0]?._id || '';
    const defaultWard = 'General Ward';
    setFormData({
      ...initialForm,
      department: defaultDept,
      wardType: defaultWard
    });
    setShowAddModal(true);
    if (defaultDept) {
      fetchNextBedCode(defaultDept, defaultWard);
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    if (!formData.bedNumber.trim() || !formData.department) {
      toast.error('Bed Number and Department are required');
      return;
    }

    try {
      setSubmitting(true);
      await bedService.createBed(formData);
      toast.success('Bed created successfully');
      setShowAddModal(false);
      fetchBeds();
      fetchSummary();
    } catch (err) {
      if (err.response?.data?.quotaExceeded) {
        setShowAddModal(false);
        setQuotaExceededModal({
          resourceType: 'beds',
          resourceLabel: 'Hospital Beds',
          currentUsage: err.response.data.currentUsage || 0,
          currentLimit: err.response.data.currentLimit || 0
        });
        return;
      }
      toast.error(err.response?.data?.message || 'Failed to create bed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (bed) => {
    setSelectedBed(bed);
    setFormData({
      bedNumber: bed.bedNumber,
      department: bed.department?._id || bed.department,
      wardType: bed.wardType,
      roomNumber: bed.roomNumber || '',
      floor: bed.floor || 'Ground Floor',
      dailyCharge: bed.dailyCharge || 1000,
      status: bed.status,
      notes: bed.notes || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateBed = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await bedService.updateBed(selectedBed._id, formData);
      toast.success('Bed details updated');
      setShowEditModal(false);
      fetchBeds();
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenStatusModal = (bed) => {
    setSelectedBed(bed);
    setStatusForm({
      status: bed.status,
      patientName: bed.patientName || ''
    });
    setShowStatusModal(true);
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await bedService.updateStatus(selectedBed._id, statusForm);
      toast.success(`Bed marked as ${statusForm.status}`);
      setShowStatusModal(false);
      fetchBeds();
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBed = (bed) => {
    if (bed.status === 'occupied') {
      toast.error('Cannot delete an occupied bed. Discharge or transfer patient first.');
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: 'Delete Bed',
      message: `Are you sure you want to permanently delete bed "${bed.bedNumber}" from ${bed.department?.name || 'department'}?`,
      danger: true,
      onConfirm: async () => {
        try {
          await bedService.deleteBed(bed._id);
          toast.success('Bed deleted successfully');
          fetchBeds();
          fetchSummary();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Delete failed');
        }
      }
    });
  };

  // ==================== PATIENT CHECK-IN (ADMIT) ==================== //
  const handleOpenCheckIn = (bed) => {
    if (!bed?._id) {
      toast.error('This bed record is invalid. Refresh the bed list and try again.');
      return;
    }
    setSelectedBed(bed);
    setCheckInForm({
      ...initialCheckInForm,
      checkInTime: new Date().toISOString().slice(0, 16)
    });
    setShowCheckInModal(true);
  };

  const handlePatientSelectChange = (e) => {
    const pId = e.target.value;
    if (!pId) {
      setCheckInForm((prev) => ({ ...prev, patient: '', patientName: '', patientPhone: '' }));
      return;
    }
    const found = registeredPatients.find(
      (p) => (p._id === pId) || (p.user?._id === pId)
    );
    if (found) {
      // Handle both { user: {...}, profile: {...} } format or flat patient object
      const patientUserId = found.user?._id || found._id;
      const patientName = found.user?.name || found.name || '';
      const patientPhone = found.user?.phone || found.phone || found.profile?.emergencyContact?.phone || '';

      setCheckInForm((prev) => ({
        ...prev,
        patient: patientUserId,
        patientName: patientName,
        patientPhone: patientPhone
      }));
    }
  };

  const handleExecuteCheckIn = async (e) => {
    e.preventDefault();
    if (!checkInForm.patientName?.trim() || checkInForm.patientName.trim().length < 2) {
      toast.error('A valid Patient Name is required for bed admission');
      return;
    }
    if (!checkInForm.patient) {
      toast.error('Please select a registered patient');
      return;
    }
    if (!checkInForm.attendingDoctor) {
      toast.error('Please select an attending doctor');
      return;
    }
    if (!checkInForm.admissionReason?.trim() || checkInForm.admissionReason.trim().length < 3) {
      toast.error('Admission reason is required');
      return;
    }
    if (checkInForm.expectedCheckOutTime) {
      const checkIn = new Date(checkInForm.checkInTime);
      const expectedOut = new Date(checkInForm.expectedCheckOutTime);
      if (Number.isNaN(checkIn.getTime()) || Number.isNaN(expectedOut.getTime()) || expectedOut <= checkIn) {
        toast.error('Expected discharge time must be after admission time');
        return;
      }
    }

    try {
      setSubmitting(true);
      if (!selectedBed?._id) {
        throw new Error('Selected bed is missing. Refresh and select the bed again.');
      }
      const freshBeds = await bedService.getBeds({ page: 1, limit: 1000 });
      const freshBed = (freshBeds.data?.beds || []).find((bed) => bed._id === selectedBed._id);
      if (!freshBed) {
        setShowCheckInModal(false);
        fetchBeds();
        throw new Error('This bed no longer exists or belongs to another hospital. Bed list refreshed.');
      }
      if (freshBed.status === 'occupied') {
        setShowCheckInModal(false);
        fetchBeds();
        throw new Error(`Bed ${freshBed.bedNumber} is already occupied.`);
      }
      await bedService.checkIn(freshBed._id, checkInForm);
      toast.success(`Patient admitted to bed ${selectedBed.bedNumber} successfully`);
      setShowCheckInModal(false);
      fetchBeds();
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Admission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ==================== BED TRANSFER ==================== //
  const handleOpenTransfer = async (bed) => {
    setSelectedBed(bed);
    setTransferForm(initialTransferForm);
    setShowTransferModal(true);
    // Fetch available beds for target selection
    try {
      const res = await bedService.getBeds({ status: 'available', limit: 100 });
      // Exclude current bed
      const avail = (res.data?.beds || []).filter((b) => b._id !== bed._id);
      setAvailableBedsList(avail);
    } catch (err) {
      console.warn('Failed to load available beds for transfer', err);
    }
  };

  const handleExecuteTransfer = async (e) => {
    e.preventDefault();
    if (!transferForm.targetBedId) {
      toast.error('Please select destination target bed');
      return;
    }
    if (!transferForm.transferReason?.trim() || transferForm.transferReason.trim().length < 3) {
      toast.error('Please provide a transfer reason');
      return;
    }

    try {
      setSubmitting(true);
      await bedService.transfer(selectedBed._id, transferForm);
      toast.success(`Patient transferred successfully from ${selectedBed.bedNumber}`);
      setShowTransferModal(false);
      fetchBeds();
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bed transfer failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ==================== CHECK-OUT / DISCHARGE ==================== //
  const handleOpenCheckOut = async (bed) => {
    setSelectedBed(bed);
    setDischargeContextCounts(null);
    setCheckOutForm({
      ...initialCheckOutForm,
      actualCheckOutTime: new Date().toISOString().slice(0, 16),
      finalDiagnosis: bed?.admissionReason || '',
      dischargeNotes: ''
    });
    setShowCheckOutModal(true);

    try {
      setDischargeContextLoading(true);
      const res = await bedService.getDischargeContext(bed._id);
      const ctx = res.data?.context;
      if (ctx) {
        setDischargeContextCounts(ctx.counts || null);
        setCheckOutForm((prev) => ({
          ...prev,
          finalDiagnosis: ctx.finalDiagnosis || prev.finalDiagnosis,
          investigationsSummary: ctx.investigationsSummary || '',
          medicationsSummary: ctx.medicationsSummary || '',
          treatmentGiven: ctx.treatmentGiven || ''
        }));
      }
    } catch (err) {
      // Non-blocking: admin can still enter discharge details manually
    } finally {
      setDischargeContextLoading(false);
    }
  };

  const handleExecuteCheckOut = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!checkOutForm.actualCheckOutTime) {
      toast.error('Actual discharge time is required');
      return;
    }
    if (!checkOutForm.dischargeNotes?.trim() || checkOutForm.dischargeNotes.trim().length < 3) {
      toast.error('Discharge summary / notes are required');
      return;
    }
    if (
      selectedBed?.admissionDate &&
      new Date(checkOutForm.actualCheckOutTime) < new Date(selectedBed.admissionDate)
    ) {
      toast.error('Discharge time cannot be before admission time');
      return;
    }
    try {
      setSubmitting(true);
      const res = await bedService.checkOut(selectedBed._id, checkOutForm);
      const chargeInfo = res.data?.billing
        ? ` (Billed: ₹${res.data.billing.totalCharge} for ${res.data.billing.billedDays} days)`
        : '';
      toast.success(`Patient discharged successfully${chargeInfo}`);
      setShowCheckOutModal(false);
      if (res.data?.dischargeCertificate) {
        setIssuedDischargeLetter(res.data.dischargeCertificate);
      }
      fetchBeds();
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Discharge failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ==================== BED ALLOCATION & TRANSFER AUDIT HISTORY ==================== //
  const handleOpenHistory = async (bed) => {
    setSelectedBed(bed);
    setShowHistoryModal(true);
    try {
      setHistoryLoading(true);
      const res = await bedService.getHistory(bed._id);
      setBedHistoryList(res.data?.history || []);
    } catch (err) {
      toast.error('Could not load bed stay history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const formatDateTime = (dt) => {
    if (!dt) return '—';
    const d = new Date(dt);
    return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  };

  const formatDoctorLabel = (docName) => {
    const clean = String(docName || '').trim();
    if (!clean) return '';
    return /^dr\.?\s/i.test(clean) ? clean : `Dr. ${clean}`;
  };

  // TABLE COLUMNS - Strictly single line with whiteSpace: 'nowrap'
  const columns = [
    {
      header: 'Bed Number',
      render: (row) => (
        <div className="d-flex align-items-center gap-2" style={{ whiteSpace: 'nowrap' }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              backgroundColor: row.status === 'occupied' ? '#FFE4E6' : '#F0FDF4',
              color: row.status === 'occupied' ? '#E11D48' : '#16A34A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1.5px solid ${row.status === 'occupied' ? '#FECDD3' : '#BBF7D0'}`,
              fontWeight: 750,
              fontSize: '0.85rem',
              flexShrink: 0
            }}
          >
            <MdHotel size={16} />
          </div>
          <span style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.9rem' }}>
            {row.bedNumber}
          </span>
        </div>
      )
    },
    {
      header: 'Department',
      render: (row) => (
        <div className="d-flex align-items-center gap-1.5" style={{ whiteSpace: 'nowrap' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              padding: '0.22rem 0.6rem',
              borderRadius: '6px',
              backgroundColor: '#EFF6FF',
              color: '#1D4ED8',
              border: '1px solid #BFDBFE'
            }}
          >
            {row.department?.name || 'Unassigned'}
          </span>
          {row.department?.code && (
            <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>
              ({row.department.code})
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Ward Type',
      render: (row) => (
        <span style={{ fontSize: '0.82rem', color: '#334155', fontWeight: 600, whiteSpace: 'nowrap' }}>
          {row.wardType}
        </span>
      )
    },
    {
      header: 'Room / Floor',
      render: (row) => (
        <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 500, whiteSpace: 'nowrap' }}>
          {row.roomNumber || 'Open Ward'} • {row.floor || 'Ground Floor'}
        </span>
      )
    },
    {
      header: 'Daily Rate',
      render: (row) => (
        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
          ₹{row.dailyCharge?.toLocaleString('en-IN') || '0'}/day
        </span>
      )
    },
    {
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Current Patient & Stay Info',
      render: (row) => {
        const docLabel = formatDoctorLabel(row.doctorName || row.attendingDoctor?.name);
        return (
          <div style={{ whiteSpace: 'nowrap' }}>
            {row.status === 'occupied' ? (
              <div className="d-flex flex-column" style={{ gap: '3px', whiteSpace: 'nowrap' }}>
                <div className="d-flex align-items-center gap-2">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#BE123C' }}>
                    👤 {row.patientName || row.currentPatient?.name || 'Admitted Patient'}
                  </span>
                  {docLabel && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#0F766E',
                        backgroundColor: '#F0FDFA',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '4px',
                        border: '1px solid #CCFBF1'
                      }}
                    >
                      🩺 {docLabel}
                    </span>
                  )}
                </div>
                <div className="d-flex align-items-center gap-2" style={{ fontSize: '0.72rem', color: '#475569' }}>
                  <span>In: {formatDateTime(row.admissionDate || row.checkInTime)}</span>
                  {row.expectedCheckOutTime && (
                    <span style={{ color: '#64748B' }}>
                      • Exp Out: {new Date(row.expectedCheckOutTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontStyle: 'italic' }}>
                None (Vacant & Ready)
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Bed Actions',
      align: 'right',
      render: (row) => (
        <div className="d-flex align-items-center justify-content-end gap-1.5" style={{ whiteSpace: 'nowrap' }}>
          {/* Contextual Primary Action: Check-In vs Transfer/Discharge */}
          {row.status === 'available' && (
            <button
              onClick={() => handleOpenCheckIn(row)}
              className="btn btn-sm d-flex align-items-center gap-1"
              style={{
                padding: '0.24rem 0.55rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                borderRadius: '6px',
                backgroundColor: '#16A34A',
                color: '#FFFFFF',
                border: 'none',
                whiteSpace: 'nowrap'
              }}
              title="Admit patient to this bed"
            >
              <IoLogInOutline size={14} /> Admit Patient
            </button>
          )}

          {row.status === 'occupied' && (
            <>
              <button
                onClick={() => handleOpenTransfer(row)}
                className="btn btn-sm d-flex align-items-center gap-1"
                style={{
                  padding: '0.24rem 0.55rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '6px',
                  backgroundColor: '#0284C7',
                  color: '#FFFFFF',
                  border: 'none',
                  whiteSpace: 'nowrap'
                }}
                title="Transfer patient to another room/bed"
              >
                <IoSwapHorizontalOutline size={14} /> Transfer
              </button>
              <button
                onClick={() => handleOpenCheckOut(row)}
                className="btn btn-sm d-flex align-items-center gap-1"
                style={{
                  padding: '0.24rem 0.55rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '6px',
                  backgroundColor: '#E11D48',
                  color: '#FFFFFF',
                  border: 'none',
                  whiteSpace: 'nowrap'
                }}
                title="Discharge patient and calculate charges"
              >
                <IoLogOutOutline size={14} /> Discharge
              </button>
            </>
          )}

          {/* Stay & Transfer Audit History */}
          <button
            onClick={() => handleOpenHistory(row)}
            className="btn btn-sm d-flex align-items-center gap-1"
            style={{
              padding: '0.24rem 0.55rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              borderRadius: '6px',
              backgroundColor: '#F8FAFC',
              color: '#334155',
              border: '1px solid #CBD5E1',
              whiteSpace: 'nowrap'
            }}
            title="View Patient Stay & Transfer Audit Trail"
          >
            <IoTimeOutline size={14} /> History
          </button>

          {/* Quick Status Modal */}
          <button
            onClick={() => handleOpenStatusModal(row)}
            className="btn btn-sm"
            style={{
              padding: '0.24rem 0.5rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              borderRadius: '6px',
              backgroundColor: '#F1F5F9',
              color: '#475569',
              border: '1px solid #CBD5E1',
              whiteSpace: 'nowrap'
            }}
            title="Update Live Status"
          >
            Status
          </button>

          {/* Edit Bed */}
          <ActionBtn
            icon={IoCreateOutline}
            title="Edit Bed Specifications"
            onClick={() => handleOpenEdit(row)}
          />

          {/* Delete Bed (Only allowed if vacant) */}
          <ActionBtn
            icon={IoTrashOutline}
            title="Delete Bed"
            danger
            onClick={() => handleDeleteBed(row)}
          />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Department Bed Management"
        subtitle="Manage hospital beds by clinical departments, monitor patient check-in/checkout, handle transfers, and review stay timelines."
        actionButton={
          <button onClick={handleOpenAdd} className="btn-primary-custom">
            <IoAddOutline size={18} /> Add New Bed
          </button>
        }
      />

      {/* Top Metric Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <GlassCard className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase', color: '#64748B' }}>
                  Total Beds
                </div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0F172A', margin: '0.1rem 0' }}>
                  {stats.total}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#0D9488', fontWeight: 600 }}>All Departments</span>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#ECFDF5', color: '#0D9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MdHotel size={22} />
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="col-6 col-md-3">
          <GlassCard className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase', color: '#64748B' }}>
                  Available Beds
                </div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#10B981', margin: '0.1rem 0' }}>
                  {stats.available}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#16A34A', fontWeight: 600 }}>Ready for Admission</span>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IoCheckmarkCircle size={22} />
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="col-6 col-md-3">
          <GlassCard className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase', color: '#64748B' }}>
                  Occupied Beds
                </div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#E11D48', margin: '0.1rem 0' }}>
                  {stats.occupied}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#E11D48', fontWeight: 600 }}>Patients Admitted</span>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#FFE4E6', color: '#E11D48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IoCloseCircle size={22} />
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="col-6 col-md-3">
          <GlassCard className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase', color: '#64748B' }}>
                  Maintenance
                </div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#D97706', margin: '0.1rem 0' }}>
                  {stats.maintenance}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: 600 }}>Sterilizing / Repairs</span>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IoBuildOutline size={20} />
              </div>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Filters Toolbar */}
      <GlassCard className="mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-4">
            <form onSubmit={handleSearchSubmit} className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search bed (e.g. CARD-101, Room 204)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="submit" className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </form>
          </div>

          <div className="col-6 col-md-3">
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              className="form-select-custom"
            >
              <option value="all">Department: All</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-select-custom"
            >
              <option value="all">Status: All</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
              <option value="reserved">Reserved</option>
            </select>
          </div>

          <div className="col-6 col-md-3">
            <select
              value={wardFilter}
              onChange={(e) => {
                setWardFilter(e.target.value);
                setPage(1);
              }}
              className="form-select-custom"
            >
              <option value="all">Ward Type: All</option>
              {WARD_TYPES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Beds Table with Full Slide/Scroll Support */}
      <GlassCard>
        <DataTable
          columns={columns}
          data={beds}
          loading={loading}
          total={total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          emptyMessage="No beds found for selected criteria. Click 'Add New Bed' to create one."
        />
      </GlassCard>

      {/* ==================== CREATE BED MODAL ==================== */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Create New Bed in Department"
      >
        <form onSubmit={handleCreateBed}>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Department <span style={{ color: '#E11D48' }}>*</span>
            </label>
            <select
              required
              value={formData.department}
              onChange={(e) => {
                const newDept = e.target.value;
                setFormData({ ...formData, department: newDept });
                fetchNextBedCode(newDept, formData.wardType);
              }}
              className="form-select-custom"
            >
              <option value="">Select Hospital Department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code}) — {d.location || 'Hospital Block'}
                </option>
              ))}
            </select>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Ward / Room Category <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <select
                value={formData.wardType}
                onChange={(e) => {
                  const newWard = e.target.value;
                  setFormData({ ...formData, wardType: newWard });
                  fetchNextBedCode(formData.department, newWard);
                }}
                className="form-select-custom"
              >
                {WARD_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-6">
              <div className="d-flex align-items-center justify-content-between mb-1">
                <label className="form-label mb-0" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                  Auto Bed Number / Code <span style={{ color: '#E11D48' }}>*</span>
                </label>
                <button
                  type="button"
                  onClick={() => fetchNextBedCode(formData.department, formData.wardType)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0D9488',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Re-generate auto code"
                >
                  {generatingCode ? 'Generating...' : '⚡ Re-generate'}
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="e.g. CARD-GEN-01"
                value={formData.bedNumber}
                onChange={(e) => setFormData({ ...formData, bedNumber: e.target.value.toUpperCase() })}
                className="form-control-custom"
                style={{ fontWeight: 700, letterSpacing: '0.04em', color: '#0F172A' }}
              />
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                Auto-assigned based on Department Code & Ward type.
              </div>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Room Number
              </label>
              <input
                type="text"
                placeholder="e.g. Room 204"
                value={formData.roomNumber}
                onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Floor / Wing
              </label>
              <input
                type="text"
                placeholder="e.g. 2nd Floor, East Wing"
                value={formData.floor}
                onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Daily Rate (₹) <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.dailyCharge}
                onChange={(e) => setFormData({ ...formData, dailyCharge: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Notes / Medical Equipment (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Equipped with ventilator & cardiac monitor"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
            >
              {submitting ? 'Creating Bed...' : 'Save & Register Bed'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== EDIT BED MODAL ==================== */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Bed Specifications"
      >
        <form onSubmit={handleUpdateBed}>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Assigned Department <span style={{ color: '#E11D48' }}>*</span>
            </label>
            <select
              required
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="form-select-custom"
            >
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Bed Number / Code <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="text"
                required
                value={formData.bedNumber}
                onChange={(e) => setFormData({ ...formData, bedNumber: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Ward Type
              </label>
              <select
                value={formData.wardType}
                onChange={(e) => setFormData({ ...formData, wardType: e.target.value })}
                className="form-select-custom"
              >
                {WARD_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Room Number
              </label>
              <input
                type="text"
                value={formData.roomNumber}
                onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Floor / Wing
              </label>
              <input
                type="text"
                value={formData.floor}
                onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Daily Rate (₹)
              </label>
              <input
                type="number"
                min="0"
                value={formData.dailyCharge}
                onChange={(e) => setFormData({ ...formData, dailyCharge: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Notes
            </label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
            >
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== PATIENT CHECK-IN / ADMISSION MODAL ==================== */}
      <Modal
        isOpen={showCheckInModal}
        onClose={() => setShowCheckInModal(false)}
        title={`Admit Patient to Bed: ${selectedBed?.bedNumber || ''}`}
      >
        <form onSubmit={handleExecuteCheckIn}>
          <div className="p-3 mb-3 rounded" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 600 }}>Ward / Department</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#14532D' }}>
                  {selectedBed?.department?.name || 'Department'} • {selectedBed?.wardType}
                </div>
              </div>
              <div className="text-end">
                <span style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 600 }}>Room / Daily Rate</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#14532D' }}>
                  {selectedBed?.roomNumber || 'Open'} • ₹{selectedBed?.dailyCharge}/day
                </div>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Select Registered Patient (Auto-fills name & contact phone)
            </label>
            <SearchableSelect
              value={checkInForm.patient}
              onChange={handlePatientSelectChange}
              placeholder="Choose existing patient or enter manually"
              options={registeredPatients.map((p) => {
                const idVal = p.user?._id || p._id;
                const nameVal = p.user?.name || p.name || 'Unnamed';
                const phoneVal = p.user?.phone || p.phone || p.profile?.emergencyContact?.phone || '';
                return { value: idVal, label: `${nameVal}${phoneVal ? ` (${phoneVal})` : ''}` };
              })}
              getOptionValue={(option) => option.value}
              getOptionLabel={(option) => option.label}
              emptyText="No registered patient found"
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Patient Full Name <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ramesh Chandra"
                value={checkInForm.patientName}
                onChange={(e) => setCheckInForm({ ...checkInForm, patientName: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Contact Phone
              </label>
              <input
                type="tel"
                placeholder="e.g. +91 9876543210"
                value={checkInForm.patientPhone}
                onChange={(e) => setCheckInForm({ ...checkInForm, patientPhone: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Attending Physician / Doctor
            </label>
            <SearchableSelect
              value={checkInForm.attendingDoctor}
              onChange={(e) => setCheckInForm({ ...checkInForm, attendingDoctor: e.target.value })}
              placeholder="Select primary doctor"
              options={doctorsList.map((doc) => ({
                value: doc.user._id,
                label: `Dr. ${doc.user?.name || doc.name}${doc.specialization ? ` (${doc.specialization})` : ' (Physician)'}`
              }))}
              getOptionValue={(option) => option.value}
              getOptionLabel={(option) => option.label}
              emptyText="No doctor found"
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Admission Check-In Time <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={checkInForm.checkInTime}
                onChange={(e) => setCheckInForm({ ...checkInForm, checkInTime: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Expected Check-Out Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={checkInForm.expectedCheckOutTime}
                onChange={(e) => setCheckInForm({ ...checkInForm, expectedCheckOutTime: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Reason for Admission / Clinical Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Acute hypertension observation, Post-operative recovery"
              value={checkInForm.admissionReason}
              onChange={(e) => setCheckInForm({ ...checkInForm, admissionReason: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowCheckInModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
              style={{ backgroundColor: '#16A34A', borderColor: '#16A34A' }}
            >
              {submitting ? 'Admitting...' : 'Confirm Admission & Check-In'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== BED TRANSFER MODAL ==================== */}
      <Modal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title={`Transfer Patient from Bed: ${selectedBed?.bedNumber || ''}`}
      >
        <form onSubmit={handleExecuteTransfer}>
          <div className="p-3 mb-3 rounded" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE' }}>
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span style={{ fontSize: '0.78rem', color: '#1E40AF', fontWeight: 600 }}>Current Patient</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1E3A8A' }}>
                  👤 {selectedBed?.patientName || selectedBed?.currentPatient?.name || 'Active Patient'}
                </div>
              </div>
              <div className="text-end">
                <span style={{ fontSize: '0.78rem', color: '#1E40AF', fontWeight: 600 }}>Source Bed & Ward</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1E3A8A' }}>
                  {selectedBed?.bedNumber} ({selectedBed?.wardType})
                </div>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Target Destination Bed <span style={{ color: '#E11D48' }}>*</span>
            </label>
            <SearchableSelect
              required
              value={transferForm.targetBedId}
              onChange={(e) => setTransferForm({ ...transferForm, targetBedId: e.target.value })}
              placeholder="Choose available bed"
              options={availableBedsList.map((b) => ({
                value: b._id,
                label: `${b.bedNumber} — ${b.department?.name || 'Dept'} (${b.wardType}, ${b.roomNumber || 'Room'}) • ₹${b.dailyCharge}/day`
              }))}
              getOptionValue={(option) => option.value}
              getOptionLabel={(option) => option.label}
              emptyText="No available vacant bed found"
            />
            {availableBedsList.length === 0 && (
              <div style={{ fontSize: '0.75rem', color: '#E11D48', marginTop: '4px' }}>
                No available vacant beds currently found. Please free or create a bed first.
              </div>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Reason for Bed / Room Transfer <span style={{ color: '#E11D48' }}>*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Patient shifted from ICU to General Ward, Condition improved"
              value={transferForm.transferReason}
              onChange={(e) => setTransferForm({ ...transferForm, transferReason: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Additional Transfer Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Oxygen support unhooked, Patient vitals stable"
              value={transferForm.notes}
              onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowTransferModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || availableBedsList.length === 0}
              className="btn-primary-custom"
              style={{ backgroundColor: '#0284C7', borderColor: '#0284C7' }}
            >
              {submitting ? 'Transferring...' : 'Execute Bed Transfer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== PATIENT CHECK-OUT / DISCHARGE MODAL ==================== */}
      <Modal
        isOpen={showCheckOutModal}
        onClose={() => setShowCheckOutModal(false)}
        title={`Discharge Patient from Bed: ${selectedBed?.bedNumber || ''}`}
        maxWidth="780px"
      >
        <form onSubmit={handleExecuteCheckOut}>
          <div className="p-3 mb-3 rounded" style={{ backgroundColor: '#FFF1F2', border: '1px solid #FECDD3' }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div>
                <span style={{ fontSize: '0.78rem', color: '#9F1239', fontWeight: 600 }}>Patient Discharging</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#881337' }}>
                  👤 {selectedBed?.patientName || selectedBed?.currentPatient?.name || 'Active Patient'}
                </div>
              </div>
              <div className="text-end">
                <span style={{ fontSize: '0.78rem', color: '#9F1239', fontWeight: 600 }}>Bed Rate</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#881337' }}>
                  ₹{selectedBed?.dailyCharge}/day
                </div>
              </div>
            </div>
            <div style={{ fontSize: '0.76rem', color: '#9F1239' }}>
              Admission Recorded: {formatDateTime(selectedBed?.admissionDate || selectedBed?.checkInTime)}
            </div>
            {dischargeContextLoading ? (
              <div style={{ fontSize: '0.76rem', color: '#0369A1', marginTop: '0.4rem', fontWeight: 600 }}>
                Auto-loading patient stay Lab tests, Radiology scans, Prescriptions & Nursing notes...
              </div>
            ) : dischargeContextCounts ? (
              <div className="d-flex flex-wrap gap-2 mt-2">
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#FFFFFF', color: '#0369A1' }}>
                  Lab Tests: {dischargeContextCounts.labCount}
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#FFFFFF', color: '#7C3AED' }}>
                  Radiology: {dischargeContextCounts.radiologyCount}
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#FFFFFF', color: '#059669' }}>
                  Prescriptions: {dischargeContextCounts.prescriptionCount}
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#FFFFFF', color: '#0F766E' }}>
                  Nursing Notes: {dischargeContextCounts.nursingCount}
                </span>
              </div>
            ) : null}
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-5">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Actual Check-Out Date & Time <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={checkOutForm.actualCheckOutTime}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, actualCheckOutTime: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Final Diagnosis
              </label>
              <input
                type="text"
                placeholder="e.g. Viral Fever / Post-Op Recovery"
                value={checkOutForm.finalDiagnosis}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, finalDiagnosis: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Condition
              </label>
              <select
                value={checkOutForm.conditionAtDischarge}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, conditionAtDischarge: e.target.value })}
                className="form-select-custom"
              >
                <option value="Stable">Stable</option>
                <option value="Improved">Improved</option>
                <option value="Referred">Referred</option>
                <option value="Critical">Critical</option>
                <option value="LAMA">LAMA</option>
              </select>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Investigations / Jaanch Done in IPD
              </label>
              <textarea
                rows={3}
                placeholder="Auto-filled from Lab & Radiology orders (you can edit)..."
                value={checkOutForm.investigationsSummary}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, investigationsSummary: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Medications / Dawai Given & Advised
              </label>
              <textarea
                rows={3}
                placeholder="Auto-filled from Doctor Prescriptions & Nursing Medication logs..."
                value={checkOutForm.medicationsSummary}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, medicationsSummary: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Hospital Course & Treatment Given
              </label>
              <textarea
                rows={2}
                placeholder="Summary of clinical care and nursing observations..."
                value={checkOutForm.treatmentGiven}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, treatmentGiven: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Discharge Summary & Follow-Up Advice <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Vitals normal, continue prescribed oral medications, review in OPD after 7 days"
                value={checkOutForm.dischargeNotes}
                onChange={(e) => setCheckOutForm({ ...checkOutForm, dischargeNotes: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="form-check mb-3">
            <input
              id="generateDischargeLetterCheck"
              type="checkbox"
              checked={checkOutForm.generateDischargeLetter}
              onChange={(e) => setCheckOutForm({ ...checkOutForm, generateDischargeLetter: e.target.checked })}
              className="form-check-input"
            />
            <label htmlFor="generateDischargeLetterCheck" className="form-check-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#0F766E' }}>
              Auto-generate Official Printable Discharge Letter (saved in Certificates & Docs)
            </label>
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowCheckOutModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
              style={{ backgroundColor: '#E11D48', borderColor: '#E11D48' }}
            >
              {submitting ? 'Discharging...' : 'Confirm Discharge & Free Bed'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== OFFICIAL DISCHARGE LETTER READY MODAL ==================== */}
      {issuedDischargeLetter && (
        <Modal
          isOpen={!!issuedDischargeLetter}
          onClose={() => setIssuedDischargeLetter(null)}
          title={`Discharge Letter Issued • ${issuedDischargeLetter.certificateNumber}`}
          maxWidth="560px"
        >
          <div className="p-3 rounded mb-3" style={{ backgroundColor: '#F0FDFA', border: '1px solid #99F6E4' }}>
            <div style={{ fontWeight: 800, color: '#0F766E', marginBottom: '0.35rem' }}>
              Official Discharge Letter Saved Successfully
            </div>
            <div style={{ fontSize: '0.85rem', color: '#334155' }}>
              <div><strong>Patient:</strong> {issuedDischargeLetter.patientName}</div>
              <div><strong>Ref No:</strong> {issuedDischargeLetter.certificateNumber}</div>
              <div><strong>Final Diagnosis:</strong> {issuedDischargeLetter.dischargeDetails?.finalDiagnosis || '-'}</div>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              onClick={() => setIssuedDischargeLetter(null)}
              className="btn-secondary-custom"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => printHospitalCertificateA4({ certificate: issuedDischargeLetter, hospitalSettings })}
              className="btn-primary-custom d-flex align-items-center gap-2"
            >
              <IoPrintOutline size={18} /> Print Official Discharge Letter (A4)
            </button>
          </div>
        </Modal>
      )}

      {/* ==================== BED STAY & TRANSFER AUDIT HISTORY MODAL ==================== */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        title={`Bed Stay & Transfer Timeline: ${selectedBed?.bedNumber || ''}`}
        maxWidth="920px"
      >
        <div className="mb-3 d-flex align-items-center justify-content-between p-2 rounded" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
          <div>
            <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Location:</span>{' '}
            <span style={{ fontSize: '0.82rem', color: '#0F172A', fontWeight: 700 }}>
              {selectedBed?.department?.name || 'Department'} • {selectedBed?.wardType} • {selectedBed?.roomNumber || 'Open'}
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0D9488' }}>
            Current: {selectedBed?.status?.toUpperCase()}
          </div>
        </div>

        {historyLoading ? (
          <div className="p-4 text-center text-muted">Loading admission records...</div>
        ) : bedHistoryList.length === 0 ? (
          <div className="p-4 text-center text-muted" style={{ fontSize: '0.86rem' }}>
            No previous admission records or transfer history found for this bed.
          </div>
        ) : (
          <div className="custom-table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ whiteSpace: 'nowrap' }}>Patient Name</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Attending Doctor</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Check-In Time</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Check-Out Time</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Status</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Transfer Audit / Notes</th>
                  <th style={{ whiteSpace: 'nowrap' }}>Stay / Charges</th>
                </tr>
              </thead>
              <tbody>
                {bedHistoryList.map((h) => (
                  <tr key={h._id}>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 700, color: '#0F172A' }}>
                      👤 {h.patientName || h.patient?.user?.name || h.patient?.name || 'Patient'}
                      {h.patientPhone && (
                        <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>
                          {h.patientPhone}
                        </div>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', fontWeight: 600, color: '#0F766E' }}>
                      {formatDoctorLabel(h.doctorName || h.attendingDoctor?.name) ? (
                        <span>🩺 {formatDoctorLabel(h.doctorName || h.attendingDoctor?.name)}</span>
                      ) : (
                        <span style={{ color: '#94A3B8', fontWeight: 500 }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#334155' }}>
                      {formatDateTime(h.checkInTime)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#334155' }}>
                      {formatDateTime(h.actualCheckOutTime || h.expectedCheckOutTime)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor:
                            h.status === 'active'
                              ? '#DCFCE7'
                              : h.status === 'transferred'
                              ? '#E0F2FE'
                              : '#F1F5F9',
                          color:
                            h.status === 'active'
                              ? '#166534'
                              : h.status === 'transferred'
                              ? '#0369A1'
                              : '#475569'
                        }}
                      >
                        {h.status?.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: '#475569' }}>
                      {h.status === 'transferred' ? (
                        <span>
                          Transferred to: <b>{h.transferredToBed?.bedNumber || 'New Bed'}</b>
                          {h.transferReason && ` (${h.transferReason})`}
                        </span>
                      ) : h.transferredFromBedNumber ? (
                        <span>
                          Transferred in from: <b>{h.transferredFromBedNumber}</b>
                        </span>
                      ) : (
                        <span>{h.admissionReason || h.dischargeNotes || 'Standard Admission'}</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A' }}>
                      {(() => {
                        const billedDays = h.totalBilledDays || h.billedDays || 0;
                        const dailyRate = h.dailyCharge ?? h.dailyChargeSnapshot ?? selectedBed?.dailyCharge ?? 0;
                        const totalAmt = h.totalCharge ?? billedDays * dailyRate;
                        return billedDays > 0
                          ? `${billedDays}d (₹${Number(totalAmt).toLocaleString('en-IN')})`
                          : `₹${Number(dailyRate).toLocaleString('en-IN')}/day`;
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="d-flex justify-content-end pt-3 mt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
          <button
            type="button"
            onClick={() => setShowHistoryModal(false)}
            className="btn-secondary-custom"
          >
            Close History
          </button>
        </div>
      </Modal>

      {/* QUICK STATUS UPDATE MODAL */}
      <Modal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        title={`Update Live Status: ${selectedBed?.bedNumber || 'Bed'}`}
      >
        <form onSubmit={handleSaveStatus}>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Current Status
            </label>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              className="form-select-custom"
            >
              <option value="available">🟢 Available (Vacant & Ready)</option>
              <option value="occupied">🔴 Occupied (Patient Admitted)</option>
              <option value="maintenance">🟡 Maintenance / Sanitization</option>
              <option value="reserved">🔵 Reserved (Upcoming Intake)</option>
            </select>
          </div>

          {statusForm.status === 'occupied' && (
            <div className="mb-4">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Admitted Patient Name / Reference
              </label>
              <input
                type="text"
                placeholder="e.g. Rajesh Kumar"
                value={statusForm.patientName}
                onChange={(e) => setStatusForm({ ...statusForm, patientName: e.target.value })}
                className="form-control-custom"
                required
              />
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowStatusModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
            >
              {submitting ? 'Saving...' : 'Update Status'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DIALOG */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        danger={confirmDialog.danger}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null, danger: false })}
      />

      {/* Quota Exceeded Request Modal */}
      {quotaExceededModal && (
        <RequestQuotaModal
          isOpen={!!quotaExceededModal}
          onClose={() => setQuotaExceededModal(null)}
          resourceType={quotaExceededModal.resourceType}
          resourceLabel={quotaExceededModal.resourceLabel}
          currentLimit={quotaExceededModal.currentLimit}
          currentUsage={quotaExceededModal.currentUsage}
          onSuccess={() => {
            fetchBeds();
            fetchSummary();
          }}
        />
      )}
    </div>
  );
};

export default BedManagement;
