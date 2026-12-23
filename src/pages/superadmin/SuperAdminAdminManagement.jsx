import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { userService } from '../../services/api';
import { resolveAssetUrl } from '../../utils/fileUrl';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CredentialsSuccessModal from '../../components/common/CredentialsSuccessModal';
import UserProfileModal from '../../components/common/UserProfileModal';
import AdminResetPasswordModal from '../../components/common/AdminResetPasswordModal';
import BlockAdminModal from '../../components/common/BlockAdminModal';
import {
  IoAddOutline,
  IoSearchOutline,
  IoToggleOutline,
  IoCreateOutline,
  IoFlashOutline,
  IoEyeOutline,
  IoEyeOffOutline,
  IoKeyOutline,
  IoTrashOutline,
  IoMailOutline,
  IoCallOutline,
  IoShieldCheckmarkOutline,
  IoStatsChartOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoCheckmarkCircle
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

const SuperAdminAdminManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null, danger: false });

  const [selectedUser, setSelectedUser] = useState(null);
  const [newCredentials, setNewCredentials] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Default initial Quotas & Permissions (all empty, non-prefilled)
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

  // Form state
  const initialFormData = {
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'admin',
    quotas: defaultQuotas,
    permissions: defaultPermissions
  };
  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAdmins();
  }, [page, statusFilter]);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const params = {
        role: 'admin',
        page,
        limit,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search.trim() || undefined
      };
      const res = await userService.getUsers(params);
      setUsers(res.data.users || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      toast.error('Failed to load administrators');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchAdmins();
  };

  const handleOpenCreate = () => {
    navigate('/superadmin/admins/create');
  };

  const handleGenerateNewPassword = () => {
    const newPass = generateStrongPassword('adm');
    setFormData((prev) => ({ ...prev, password: newPass }));
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      toast.error('Name, email, and password are required');
      return;
    }

    if (!isValidOptionalPhone(formData.phone)) {
      toast.error(PHONE_ERROR_MSG);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone: formData.phone.trim(),
        role: 'admin',
        quotas: {
          maxDoctors: Number(formData.quotas.maxDoctors) || 50,
          maxStaffs: Number(formData.quotas.maxStaffs) || 50,
          maxBeds: Number(formData.quotas.maxBeds) || 100,
          maxDepartments: Number(formData.quotas.maxDepartments) || 20,
          maxLabs: Number(formData.quotas.maxLabs) || 50,
          maxDrivers: formData.quotas.maxDrivers !== '' ? Number(formData.quotas.maxDrivers) : 5,
          maxAmbulances: formData.quotas.maxAmbulances !== '' ? Number(formData.quotas.maxAmbulances) : 5
        },
        permissions: formData.permissions
      };

      await userService.createUser(payload);
      toast.success('Hospital Administrator provisioned with allocation quotas successfully');
      setShowCreateModal(false);

      setNewCredentials({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: 'admin'
      });
      setShowSuccessModal(true);
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create Administrator');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (user) => {
    navigate(`/superadmin/admins/${user._id}/edit`);
  };

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Name is required');
      return;
    }
    if (!isValidOptionalPhone(formData.phone)) {
      toast.error(PHONE_ERROR_MSG);
      return;
    }

    try {
      setSubmitting(true);
      await userService.updateUser(selectedUser._id, {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        status: formData.status,
        quotas: {
          maxDoctors: Number(formData.quotas.maxDoctors) || 50,
          maxStaffs: Number(formData.quotas.maxStaffs) || 50,
          maxBeds: Number(formData.quotas.maxBeds) || 100,
          maxDepartments: Number(formData.quotas.maxDepartments) || 20,
          maxLabs: Number(formData.quotas.maxLabs) || 50,
          maxDrivers: formData.quotas.maxDrivers !== '' ? Number(formData.quotas.maxDrivers) : 5,
          maxAmbulances: formData.quotas.maxAmbulances !== '' ? Number(formData.quotas.maxAmbulances) : 5
        },
        permissions: formData.permissions
      });
      toast.success('Administrator quotas and permissions updated');
      setShowEditModal(false);
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = (user) => {
    const nextStatus = user.status === 'active' ? 'inactive' : 'active';
    setConfirmDialog({
      isOpen: true,
      title: `${nextStatus === 'active' ? 'Activate' : 'Deactivate'} Administrator`,
      message: `Are you sure you want to change ${user.name}'s status to ${nextStatus}?`,
      danger: nextStatus === 'inactive',
      onConfirm: async () => {
        try {
          await userService.toggleStatus(user._id);
          toast.success(`Admin status updated to ${nextStatus}`);
          fetchAdmins();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Action failed');
        }
      }
    });
  };

  const handleDeleteAdmin = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Administrator',
      message: `Are you sure you want to permanently delete administrator account "${user.name}" (${user.email})?`,
      danger: true,
      onConfirm: async () => {
        try {
          await userService.deleteUser(user._id);
          toast.success('Administrator account deleted');
          fetchAdmins();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Delete failed');
        }
      }
    });
  };

  const handleOpenTracking = (user) => {
    navigate(`/superadmin/admins/${user._id}/tracking`);
  };

  const handleOpenBlockModal = (user) => {
    setSelectedUser(user);
    setShowBlockModal(true);
  };

  const columns = [
    {
      header: 'Administrator Name & Email',
      render: (row) => (
        <div className="d-flex align-items-center gap-2">
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              backgroundColor: row?.status === 'blocked' ? '#FFE4E6' : '#ECFDF5',
              color: row?.status === 'blocked' ? '#E11D48' : '#065F46',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.95rem',
              overflow: 'hidden',
              flexShrink: 0,
              border: `1.5px solid ${row?.status === 'blocked' ? '#FECDD3' : '#A7F3D0'}`
            }}
          >
            {row?.avatar ? (
              <img
                src={resolveAssetUrl(row.avatar)}
                alt={row.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              row?.name ? row.name.charAt(0).toUpperCase() : 'A'
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.92rem' }}>
              {row?.name || 'Administrator'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <IoMailOutline size={13} style={{ color: '#0D9488' }} /> {row?.email}
            </div>
          </div>
        </div>
      )
    },
    {
      header: 'Allocated Quotas (Limits)',
      render: (row) => {
        const q = row?.quotas || defaultQuotas;
        return (
          <div style={{ fontSize: '0.78rem', color: '#334155', lineHeight: 1.4, whiteSpace: 'nowrap' }}>
            <div>🩺 Doctors: <b>{q.maxDoctors}</b> • 🛏️ Beds: <b>{q.maxBeds}</b></div>
            <div style={{ color: '#64748B' }}>🏥 Depts: <b>{q.maxDepartments}</b> • 🔬 Labs: <b>{q.maxLabs}</b> • 🚑 Drivers: <b>{q.maxDrivers ?? 5}</b> • 🚨 Amb: <b>{q.maxAmbulances ?? 5}</b></div>
          </div>
        );
      }
    },
    {
      header: 'Phone Contact',
      render: (row) => (
        <span style={{ fontSize: '0.86rem', color: '#334155', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
          {row?.phone ? (
            <>
              <IoCallOutline size={14} style={{ color: '#64748B' }} />
              {row.phone}
            </>
          ) : (
            <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Not provided</span>
          )}
        </span>
      )
    },
    {
      header: 'Account Status',
      render: (row) => (
        row?.status === 'blocked' ? (
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              padding: '0.2rem 0.6rem',
              borderRadius: '5px',
              backgroundColor: '#FFE4E6',
              color: '#BE123C',
              border: '1px solid #FECDD3',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            🔒 Blocked
          </span>
        ) : (
          <StatusBadge status={row?.status} />
        )
      )
    },
    {
      header: 'Created Date',
      render: (row) => (
        <span style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 500, whiteSpace: 'nowrap' }}>
          {row?.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
        </span>
      )
    },
    {
      header: 'SuperAdmin Actions',
      align: 'right',
      render: (row) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          {/* Tracking / Stats Modal */}
          <button
            onClick={() => handleOpenTracking(row)}
            className="btn btn-sm d-flex align-items-center gap-1"
            style={{
              padding: '0.24rem 0.55rem',
              fontSize: '0.74rem',
              fontWeight: 700,
              borderRadius: '5px',
              backgroundColor: '#0D9488',
              color: '#FFFFFF',
              border: 'none',
              whiteSpace: 'nowrap'
            }}
            title="Track Real-time Resource Consumption & Activity"
          >
            <IoStatsChartOutline size={14} /> Track Data
          </button>

          {/* Block / Unblock Action Button */}
          <button
            onClick={() => handleOpenBlockModal(row)}
            className="btn btn-sm d-flex align-items-center gap-1"
            style={{
              padding: '0.24rem 0.55rem',
              fontSize: '0.74rem',
              fontWeight: 700,
              borderRadius: '5px',
              backgroundColor: row?.status === 'blocked' ? '#16A34A' : '#E11D48',
              color: '#FFFFFF',
              border: 'none',
              whiteSpace: 'nowrap'
            }}
            title={row?.status === 'blocked' ? 'Unblock Administrator' : 'Block & Suspend Administrator'}
          >
            {row?.status === 'blocked' ? (
              <>
                <IoLockOpenOutline size={14} /> Unblock
              </>
            ) : (
              <>
                <IoLockClosedOutline size={14} /> Block
              </>
            )}
          </button>

          {/* Edit Admin & Permissions */}
          <ActionBtn
            icon={IoCreateOutline}
            title="Configure Quotas & Permissions"
            onClick={() => handleOpenEdit(row)}
          />

          {/* Reset Password */}
          <ActionBtn
            icon={IoKeyOutline}
            title="Reset Password"
            onClick={() => {
              setSelectedUser(row);
              setShowResetModal(true);
            }}
          />

          {/* Delete Admin */}
          <ActionBtn
            icon={IoTrashOutline}
            title="Delete Admin Account"
            danger
            onClick={() => handleDeleteAdmin(row)}
          />
        </div>
      )
    }
  ];

  return (
    <div className="superadmin-admins-page">
      <PageHeader
        title="Hospital Administrator Management"
        subtitle="Provision, supervise, allocate quotas, track live consumption, and enforce governance over Hospital Administrators."
        actionButton={
          <button
            onClick={handleOpenCreate}
            className="btn-primary-custom"
          >
            <IoAddOutline size={18} /> Provision New Admin
          </button>
        }
      />

      {/* Filter and Search Bar Card */}
      <GlassCard className="mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6">
            <form onSubmit={handleSearchSubmit} className="d-flex gap-2">
              <input
                type="text"
                placeholder="Search administrator by name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-custom"
              />
              <button type="submit" className="btn-secondary-custom">
                <IoSearchOutline size={16} />
              </button>
            </form>
          </div>

          <div className="col-12 col-md-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-select-custom"
            >
              <option value="all">Status: All Status</option>
              <option value="active">Active (Authorized)</option>
              <option value="inactive">Inactive (Suspended)</option>
              <option value="blocked">Blocked by Policy</option>
            </select>
          </div>

          <div className="col-12 col-md-3 text-md-end">
            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 600 }}>
              Total: {total} {total === 1 ? 'Admin' : 'Admins'}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Administrators Table Card */}
      <GlassCard>
        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          total={total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          emptyMessage="No hospital administrators found."
        />
      </GlassCard>

      {/* ==================== CREATE ADMIN MODAL (WITH QUOTAS) ==================== */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Provision Hospital Administrator & Resource Quotas"
      >
        <form onSubmit={handleCreateAdmin}>
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Full Name <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Arthur Mitchell"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="form-control-custom"
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Email Address <span style={{ color: '#E11D48' }}>*</span>
              </label>
              <input
                type="email"
                required
                placeholder="admin@hospital.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="form-control-custom"
              />
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label mb-0" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                  Initial Password <span style={{ color: '#E11D48' }}>*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGenerateNewPassword}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0D9488',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Generate secure password"
                >
                  <IoFlashOutline size={12} className="me-1" /> Re-generate
                </button>
              </div>
              <div className="position-relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="form-control-custom"
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    cursor: 'pointer'
                  }}
                >
                  {showPassword ? <IoEyeOffOutline size={18} /> : <IoEyeOutline size={18} />}
                </button>
              </div>
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Contact Phone (Optional)
              </label>
              <input
                type="tel"
                placeholder={PHONE_PLACEHOLDER}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                value={formData.phone}
                onChange={(e) => handlePhoneInput(e, (val) => setFormData({ ...formData, phone: val }))}
                className="form-control-custom"
              />
            </div>
          </div>

          {/* ALLOCATED LIMITS / QUOTAS SECTION */}
          <div className="p-3 mb-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
            <div className="d-flex align-items-center gap-1.5 mb-2">
              <IoShieldCheckmarkOutline size={18} color="#0D9488" />
              <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A' }}>
                Resource Capacity Quotas (Maximum Permitted)
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', marginBottom: '0.75rem' }}>
              Set how many doctors, hospital beds, staff, and departments this admin can register.
            </div>

            <div className="row g-2">
              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Doctors</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Beds</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Staffs</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-6">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Departments</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Lab Tests</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Drivers</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Ambulances</label>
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
                  className="form-control-custom py-1"
                />
              </div>
            </div>
          </div>

          {/* PERMISSIONS TOGGLES */}
          <div className="p-3 mb-4 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '0.5rem' }}>
              Functional Permissions Access
            </span>
            <div className="row g-2">
              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDoctors}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDoctors: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Doctors</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageBeds}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageBeds: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Beds</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageStaffs}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageStaffs: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Staff</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDepartments}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDepartments: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Departments</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageLabs}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageLabs: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Lab Tests</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManagePatients}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManagePatients: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Patients</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageAppointments}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageAppointments: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Appointments</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageSettings}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageSettings: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Settings</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDrivers}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDrivers: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Drivers</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageAmbulances}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageAmbulances: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Ambulance Fleet</span>
                </label>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn-secondary-custom"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-custom"
            >
              {submitting ? 'Creating...' : 'Provision Administrator'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ==================== EDIT ADMIN & CONFIGURE QUOTAS MODAL ==================== */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Configure Administrator Quotas & Access"
      >
        <form onSubmit={handleUpdateAdmin}>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
              Full Name <span style={{ color: '#E11D48' }}>*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="form-control-custom"
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Email Address (Read-only)
              </label>
              <input
                type="email"
                disabled
                value={formData.email}
                className="form-control-custom"
                style={{ backgroundColor: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }}
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
                Phone Number
              </label>
              <input
                type="tel"
                placeholder={PHONE_PLACEHOLDER}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                value={formData.phone}
                onChange={(e) => handlePhoneInput(e, (val) => setFormData({ ...formData, phone: val }))}
                className="form-control-custom"
              />
            </div>
          </div>

          {/* QUOTA LIMITS IN EDIT */}
          <div className="p-3 mb-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '0.5rem' }}>
              Resource Allocation Quotas
            </span>
            <div className="row g-2">
              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Doctors</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Beds</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Staffs</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-6">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Departments</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Lab Tests</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Drivers</label>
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
                  className="form-control-custom py-1"
                />
              </div>

              <div className="col-6 col-md-4">
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Max Ambulances</label>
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
                  className="form-control-custom py-1"
                />
              </div>
            </div>
          </div>

          {/* PERMISSIONS IN EDIT */}
          <div className="p-3 mb-4 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1.5px solid #E2E8F0' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '0.5rem' }}>
              Functional Permissions Access
            </span>
            <div className="row g-2">
              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDoctors}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDoctors: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Doctors</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageBeds}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageBeds: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Beds</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageStaffs}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageStaffs: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Staff</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDepartments}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDepartments: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Departments</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageLabs}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageLabs: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Lab Tests</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManagePatients}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManagePatients: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Patients</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageAppointments}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageAppointments: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Appointments</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageSettings}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageSettings: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Settings</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageDrivers}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageDrivers: e.target.checked }
                      })
                    }
                  />
                  <span>Can Add Drivers</span>
                </label>
              </div>

              <div className="col-6">
                <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.permissions.canManageAmbulances}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, canManageAmbulances: e.target.checked }
                      })
                    }
                  />
                  <span>Can Manage Ambulance Fleet</span>
                </label>
              </div>
            </div>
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
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CREDENTIALS SUCCESS MODAL */}
      <CredentialsSuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        credentials={newCredentials}
      />

      {/* USER PROFILE MODAL */}
      <UserProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userId={selectedUser?._id}
      />

      {/* RESET PASSWORD MODAL */}
      <AdminResetPasswordModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        user={selectedUser}
        onSuccess={fetchAdmins}
      />

      {/* BLOCK / UNBLOCK ADMIN MODAL */}
      <BlockAdminModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        admin={selectedUser}
        onSuccess={fetchAdmins}
      />

      {/* CONFIRM ACTION DIALOG */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        danger={confirmDialog.danger}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null, danger: false })}
      />
    </div>
  );
};

export default SuperAdminAdminManagement;
