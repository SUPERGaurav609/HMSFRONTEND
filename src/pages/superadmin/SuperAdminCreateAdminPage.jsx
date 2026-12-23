import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import CredentialsSuccessModal from '../../components/common/CredentialsSuccessModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  IoArrowBackOutline,
  IoShieldCheckmarkOutline,
  IoFlashOutline,
  IoEyeOutline,
  IoEyeOffOutline,
  IoPersonOutline,
  IoMailOutline,
  IoCallOutline,
  IoLockClosedOutline,
  IoBusinessOutline,
  IoBedOutline,
  IoPeopleOutline,
  IoFlaskOutline,
  IoCarOutline
} from 'react-icons/io5';
import {
  handlePhoneInput,
  isValidOptionalPhone,
  PHONE_PLACEHOLDER,
  PHONE_PATTERN,
  PHONE_TITLE,
  PHONE_ERROR_MSG
} from '../../utils/phoneValidation';
import { generateStrongPassword } from '../../utils/passwordGenerator';

const SuperAdminCreateAdminPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [newCredentials, setNewCredentials] = useState(null);

  const defaultQuotas = {
    maxDoctors: '',
    maxStaffs: '',
    maxBeds: '',
    maxDepartments: '',
    maxLabs: '',
    maxDrivers: '',
    maxAmbulances: ''
  };

  const defaultPermissions = {
    canManageDoctors: false,
    canManageStaffs: false,
    canManageBeds: false,
    canManageDepartments: false,
    canManageLabs: false,
    canManagePatients: false,
    canManageAppointments: false,
    canManageSettings: false,
    canManageDrivers: false,
    canManageAmbulances: false
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    status: 'active',
    role: 'admin',
    quotas: defaultQuotas,
    permissions: defaultPermissions
  });

  useEffect(() => {
    if (isEditMode) {
      fetchAdminDetails();
    }
  }, [id]);

  const fetchAdminDetails = async () => {
    try {
      setLoading(true);
      const res = await userService.getUserById(id);
      const user = res.data.user || res.data;
      setFormData({
        name: user.name || '',
        email: user.email || '',
        password: '',
        phone: user.phone || '',
        status: user.status || 'active',
        role: 'admin',
        quotas: {
          maxDoctors: user.quotas?.maxDoctors ?? '',
          maxStaffs: user.quotas?.maxStaffs ?? '',
          maxBeds: user.quotas?.maxBeds ?? '',
          maxDepartments: user.quotas?.maxDepartments ?? '',
          maxLabs: user.quotas?.maxLabs ?? '',
          maxDrivers: user.quotas?.maxDrivers ?? '',
          maxAmbulances: user.quotas?.maxAmbulances ?? ''
        },
        permissions: {
          canManageDoctors: Boolean(user.permissions?.canManageDoctors),
          canManageStaffs: Boolean(user.permissions?.canManageStaffs),
          canManageBeds: Boolean(user.permissions?.canManageBeds),
          canManageDepartments: Boolean(user.permissions?.canManageDepartments),
          canManageLabs: Boolean(user.permissions?.canManageLabs),
          canManagePatients: Boolean(user.permissions?.canManagePatients),
          canManageAppointments: Boolean(user.permissions?.canManageAppointments),
          canManageSettings: Boolean(user.permissions?.canManageSettings),
          canManageDrivers: Boolean(user.permissions?.canManageDrivers),
          canManageAmbulances: user.permissions?.canManageAmbulances !== false
        }
      });
    } catch (err) {
      toast.error('Failed to load administrator details');
      navigate('/superadmin/admins');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNewPassword = () => {
    const newPass = generateStrongPassword('adm');
    setFormData((prev) => ({ ...prev, password: newPass }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Full legal name is required');
      return;
    }

    if (!isEditMode && (!formData.email.trim() || !formData.password)) {
      toast.error('Email and password are required to create an administrator');
      return;
    }

    if (!isValidOptionalPhone(formData.phone)) {
      toast.error(PHONE_ERROR_MSG);
      return;
    }

    try {
      setSubmitting(true);
      if (isEditMode) {
        // Update Admin
        const updatePayload = {
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          status: formData.status,
          quotas: {
            maxDoctors: Number(formData.quotas.maxDoctors) || 0,
            maxStaffs: Number(formData.quotas.maxStaffs) || 0,
            maxBeds: Number(formData.quotas.maxBeds) || 0,
            maxDepartments: Number(formData.quotas.maxDepartments) || 0,
            maxLabs: Number(formData.quotas.maxLabs) || 0,
            maxDrivers: Number(formData.quotas.maxDrivers) || 0,
            maxAmbulances: Number(formData.quotas.maxAmbulances) || 0
          },
          permissions: formData.permissions
        };

        if (formData.password.trim()) {
          updatePayload.password = formData.password.trim();
        }

        await userService.updateUser(id, updatePayload);
        toast.success('Hospital Administrator quotas and configuration updated successfully.');
        navigate('/superadmin/admins');
      } else {
        // Create Admin
        const createPayload = {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          phone: formData.phone.trim(),
          role: 'admin',
          quotas: {
            maxDoctors: Number(formData.quotas.maxDoctors) || 0,
            maxStaffs: Number(formData.quotas.maxStaffs) || 0,
            maxBeds: Number(formData.quotas.maxBeds) || 0,
            maxDepartments: Number(formData.quotas.maxDepartments) || 0,
            maxLabs: Number(formData.quotas.maxLabs) || 0,
            maxDrivers: Number(formData.quotas.maxDrivers) || 0,
            maxAmbulances: Number(formData.quotas.maxAmbulances) || 0
          },
          permissions: formData.permissions
        };

        const res = await userService.createUser(createPayload);
        const createdUser = res.data.user || res.data;

        setNewCredentials({
          name: createdUser.name || formData.name,
          email: createdUser.email || formData.email,
          password: formData.password,
          role: 'admin'
        });

        toast.success('Hospital Administrator provisioned successfully with quotas.');
        setShowSuccessModal(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} administrator`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading administrator configuration..." />;
  }

  return (
    <div>
      <PageHeader
        title={isEditMode ? `Edit Administrator: ${formData.name || 'Account'}` : 'Provision Hospital Administrator'}
        subtitle={
          isEditMode
            ? 'Modify administrator personal credentials, resource consumption ceilings, and assigned permissions.'
            : 'Create a new hospital administrator account, configure strict resource quotas, and assign module permissions.'
        }
        actionButton={
          <button
            onClick={() => navigate('/superadmin/admins')}
            className="btn btn-outline-secondary d-flex align-items-center gap-1.5"
            style={{ fontWeight: 600, padding: '0.45rem 0.9rem', borderRadius: '8px' }}
          >
            <IoArrowBackOutline size={17} /> Back to Administrators
          </button>
        }
      />

      <div className="row">
        <div className="col-12">
          <form onSubmit={handleSubmit}>
            {/* 1. Basic Account Credentials Card */}
            <GlassCard className="p-4 mb-4">
              <div className="d-flex align-items-center gap-2 mb-3 pb-2" style={{ borderBottom: '1px solid #E2E8F0' }}>
                <IoPersonOutline size={20} color="#0D9488" />
                <h5 className="mb-0 fw-bold text-slate-800" style={{ fontSize: '1.05rem' }}>
                  {isEditMode ? 'Administrator Profile & Account Credentials' : 'Administrator Identity & Access Credentials'}
                </h5>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                    Full Legal Name <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0">
                      <IoPersonOutline size={16} className="text-muted" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Arthur Mitchell"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="form-control form-control-custom border-start-0"
                    />
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                    Hospital Email Address <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0">
                      <IoMailOutline size={16} className="text-muted" />
                    </span>
                    <input
                      type="email"
                      required
                      disabled={isEditMode}
                      placeholder="admin@hospital.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="form-control form-control-custom border-start-0"
                      style={isEditMode ? { backgroundColor: '#F1F5F9', cursor: 'not-allowed' } : {}}
                    />
                  </div>
                  {isEditMode && (
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Primary administrative email address is immutable once provisioned.
                    </small>
                  )}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label mb-0" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                      {isEditMode ? 'Update Master Password (Optional)' : 'Master Password *'}
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateNewPassword}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#0D9488',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                      title="Generate fresh strong password"
                    >
                      <IoFlashOutline size={13} className="me-1" /> Re-generate
                    </button>
                  </div>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0">
                      <IoLockClosedOutline size={16} className="text-muted" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!isEditMode}
                      placeholder={isEditMode ? 'Leave blank to preserve current password' : ''}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="form-control form-control-custom border-start-0 border-end-0"
                    />
                    <button
                      type="button"
                      className="input-group-text bg-white border-start-0"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <IoEyeOffOutline size={17} color="#64748B" /> : <IoEyeOutline size={17} color="#64748B" />}
                    </button>
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                    Contact Phone Number (Optional)
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0">
                      <IoCallOutline size={16} className="text-muted" />
                    </span>
                    <input
                      type="tel"
                      placeholder={PHONE_PLACEHOLDER}
                      pattern={PHONE_PATTERN}
                      title={PHONE_TITLE}
                      value={formData.phone}
                      onChange={(e) => handlePhoneInput(e, (val) => setFormData({ ...formData, phone: val }))}
                      className="form-control form-control-custom border-start-0"
                    />
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* 2. Resource Quotas / Allocation Limits Card */}
            <GlassCard className="p-4 mb-4">
              <div className="d-flex align-items-center gap-2 mb-1">
                <IoShieldCheckmarkOutline size={20} color="#0D9488" />
                <h5 className="mb-0 fw-bold text-slate-800" style={{ fontSize: '1.05rem' }}>
                  Resource Capacity Quotas (Upper Ceiling Limits)
                </h5>
              </div>
              <p className="text-muted mb-3" style={{ fontSize: '0.82rem' }}>
                Define maximum permissible entity allocations this administrator is authorized to create. When an administrator reaches their allocated quota, further creation attempts are blocked by the system.
              </p>

              <div className="row g-3">
                <div className="col-12 col-sm-6 col-md-4">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoPeopleOutline size={16} color="#0D9488" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Doctors
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxDoctors}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxDoctors: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Permitted doctor accounts
                    </small>
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoBedOutline size={16} color="#6366F1" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Beds
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxBeds}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxBeds: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Total ward and ICU beds
                    </small>
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoPeopleOutline size={16} color="#F59E0B" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Staff & Nurses
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxStaffs}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxStaffs: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Clinical support staff
                    </small>
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-6">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoBusinessOutline size={16} color="#059669" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Departments
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxDepartments}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxDepartments: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Cardiology, OPD, Pediatrics, etc.
                    </small>
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoFlaskOutline size={16} color="#DC2626" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Lab Tests Catalog
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxLabs}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxLabs: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Diagnostic tests & panel setups
                    </small>
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-6">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoCarOutline size={16} color="#0284C7" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Drivers
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxDrivers}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxDrivers: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Permitted ambulance & transport driver accounts
                    </small>
                  </div>
                </div>

                {/* Max Ambulances */}
                <div className="col-12 col-sm-6 col-md-4">
                  <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
                    <div className="d-flex align-items-center gap-1.5 mb-1.5">
                      <IoCarOutline size={16} color="#DC2626" />
                      <label className="fw-bold mb-0 text-slate-700" style={{ fontSize: '0.82rem' }}>
                        Max Ambulances
                      </label>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={formData.quotas.maxAmbulances}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quotas: { ...formData.quotas, maxAmbulances: e.target.value }
                        })
                      }
                      className="form-control form-control-custom py-1.5"
                    />
                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                      Permitted ambulance fleet vehicles
                    </small>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* 3. Granular Functional Permissions Card */}
            <GlassCard className="p-4 mb-4">
              <div className="d-flex align-items-center gap-2 mb-1">
                <IoShieldCheckmarkOutline size={20} color="#0D9488" />
                <h5 className="mb-0 fw-bold text-slate-800" style={{ fontSize: '1.05rem' }}>
                  Functional Module Governance & Access Grants
                </h5>
              </div>
              <p className="text-muted mb-3" style={{ fontSize: '0.82rem' }}>
                Toggle specific administrative privileges. Disabling a module denies the administrator access to that creation subsystem.
              </p>

              <div className="row g-3">
                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Doctor Management</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can register & onboard doctors</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageDoctors}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageDoctors: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Beds & Wards</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can add beds & assign rooms</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageBeds}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageBeds: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Hospital Staff</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can provision receptionist & nurses</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageStaffs}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageStaffs: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Departments</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can add clinical wings</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageDepartments}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageDepartments: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Laboratory Catalog</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can add laboratory tests</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageLabs}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageLabs: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Patient Directory</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can register walk-in patients</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManagePatients}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManagePatients: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>OPD & Appointments</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can manage & book OPD appointments</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageAppointments}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageAppointments: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Hospital Settings</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can configure hospital & branches</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageSettings}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageSettings: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Driver Management</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can register & manage drivers</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageDrivers}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageDrivers: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div
                    className="p-3 rounded-3 h-100 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}
                  >
                    <div>
                      <div className="fw-bold text-slate-800" style={{ fontSize: '0.86rem' }}>Ambulance Fleet</div>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>Can access Ambulance Fleet & dispatch</small>
                    </div>
                    <input
                      type="checkbox"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      checked={formData.permissions.canManageAmbulances}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: { ...formData.permissions, canManageAmbulances: e.target.checked }
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Action Buttons */}
            <div className="d-flex justify-content-end gap-2 mb-5">
              <button
                type="button"
                onClick={() => navigate('/superadmin/admins')}
                className="btn btn-secondary-custom"
                style={{ padding: '0.65rem 1.4rem', fontWeight: 600 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-custom"
                style={{ padding: '0.65rem 1.8rem', fontWeight: 700, fontSize: '0.92rem' }}
              >
                {submitting
                  ? isEditMode
                    ? 'Updating Administrator...'
                    : 'Provisioning Administrator...'
                  : isEditMode
                  ? 'Update Administrator'
                  : 'Provision Administrator'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* CREDENTIALS SUCCESS POPUP AFTER CREATION */}
      {!isEditMode && (
        <CredentialsSuccessModal
          isOpen={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            navigate('/superadmin/admins');
          }}
          credentials={newCredentials}
        />
      )}
    </div>
  );
};

export default SuperAdminCreateAdminPage;
