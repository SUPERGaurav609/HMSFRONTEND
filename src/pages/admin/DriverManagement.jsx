import React, { useState, useEffect } from 'react';
import { userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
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
import RequestQuotaModal from '../../components/common/RequestQuotaModal';
import {
  IoAddOutline,
  IoSearchOutline,
  IoFlashOutline,
  IoEyeOutline,
  IoEyeOffOutline,
  IoCopyOutline,
  IoCheckmarkCircle,
  IoKeyOutline,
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
import { generateStrongPassword, copyToClipboard } from '../../utils/passwordGenerator';

const DriverManagement = () => {
  const { toast } = useToast();
  const { user: currentUser, refreshUser } = useAuth();
  const maxDriversQuota = currentUser?.quotas?.maxDrivers ?? 5;

  const [drivers, setDrivers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [confirmDriver, setConfirmDriver] = useState(null);
  const [deleteDriverModal, setDeleteDriverModal] = useState(null);

  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [isCredentialsModalOpen, setIsCredentialsModalOpen] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState(null);
  const [profileUserId, setProfileUserId] = useState(null);
  const [quotaExceededModal, setQuotaExceededModal] = useState(null);

  const [showAddPassword, setShowAddPassword] = useState(true);
  const [copiedAddPassword, setCopiedAddPassword] = useState(false);

  const [newDriver, setNewDriver] = useState({
    name: '',
    email: '',
    password: generateStrongPassword('Drv'),
    phone: ''
  });

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const res = await userService.getUsers({
        role: 'driver',
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        limit
      });
      setDrivers(res.data?.users || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      toast.error('Failed to fetch driver directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser?.();
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDrivers();
  };

  const handleOpenAddModal = () => {
    setNewDriver({
      name: '',
      email: '',
      password: generateStrongPassword('Drv'),
      phone: ''
    });
    setShowAddPassword(true);
    setIsAddModalOpen(true);
  };

  const handleAddDriver = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (newDriver.phone && !isValidOptionalPhone(newDriver.phone)) {
      toast.warning(PHONE_ERROR_MSG, { title: 'Invalid Phone Number' });
      return;
    }
    if (!newDriver.password || newDriver.password.length < 6) {
      toast.warning('Password must be at least 6 characters long.', { title: 'Weak Password' });
      return;
    }
    setSubmitting(true);
    try {
      await userService.createUser({
        name: newDriver.name.trim(),
        email: newDriver.email.trim(),
        password: newDriver.password,
        phone: newDriver.phone.trim(),
        role: 'driver'
      });
      setIsAddModalOpen(false);
      setCreatedCredentials({
        name: newDriver.name.trim(),
        email: newDriver.email.trim(),
        password: newDriver.password,
        role: 'driver'
      });
      setIsCredentialsModalOpen(true);
      toast.success(`Driver account for ${newDriver.name} registered!`, {
        title: 'Driver Registered'
      });
      fetchDrivers();
    } catch (err) {
      if (err.response?.data?.quotaExceeded) {
        setIsAddModalOpen(false);
        setQuotaExceededModal({
          resourceType: 'drivers',
          resourceLabel: 'Drivers',
          currentUsage: err.response.data.currentUsage || 0,
          currentLimit: err.response.data.currentLimit || 0
        });
        return;
      }
      toast.error(err.response?.data?.message || 'Error registering driver account.', {
        title: 'Registration Failed'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateDriver = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (selectedDriver.phone && !isValidOptionalPhone(selectedDriver.phone)) {
      toast.warning(PHONE_ERROR_MSG, { title: 'Invalid Phone Number' });
      return;
    }
    setSubmitting(true);
    try {
      await userService.updateUser(selectedDriver._id, {
        name: selectedDriver.name.trim(),
        phone: selectedDriver.phone.trim(),
        status: selectedDriver.status
      });
      setIsEditModalOpen(false);
      toast.success('Driver details updated successfully.');
      fetchDrivers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update driver.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (driver) => {
    try {
      await userService.toggleStatus(driver._id);
      toast.success(`Driver ${driver.name} status updated.`);
      fetchDrivers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update driver status.');
    }
  };

  const handleDeleteDriver = async () => {
    if (!deleteDriverModal) return;
    try {
      await userService.deleteUser(deleteDriverModal._id);
      toast.success(`${deleteDriverModal.name} deleted permanently.`);
      setDeleteDriverModal(null);
      fetchDrivers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete driver.');
    }
  };

  const columns = [
    {
      header: 'Driver Profile',
      render: (d) => (
        <div className="d-flex align-items-center gap-2">
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: '#E0F2FE',
              color: '#0369A1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              flexShrink: 0
            }}
          >
            <IoCarOutline size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{d.name}</div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{d.email}</div>
          </div>
        </div>
      )
    },
    {
      header: 'Phone',
      render: (d) => <span>{d.phone || '—'}</span>
    },
    {
      header: 'Account Status',
      render: (d) => (
        <div className="d-flex align-items-center gap-2">
          <StatusBadge status={d.status || 'active'} />
          <ActionBtn
            variant={d.status === 'active' ? 'deactivate' : 'activate'}
            label={d.status === 'active' ? 'Deactivate' : 'Activate'}
            size="xs"
            onClick={() => (d.status === 'active' ? setConfirmDriver(d) : handleToggleStatus(d))}
          />
        </div>
      )
    },
    {
      header: 'Registered On',
      render: (d) => (
        <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
          {d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN') : 'N/A'}
        </span>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="Dossier" size="sm" onClick={() => setProfileUserId(d._id)} />
          <ActionBtn
            variant="edit"
            label="Edit"
            size="sm"
            onClick={() => {
              setSelectedDriver({ ...d });
              setIsEditModalOpen(true);
            }}
          />
          <ActionBtn variant="security" label="Password" size="sm" onClick={() => setResetPasswordUser(d)} />
          <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteDriverModal(d)} />
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Driver Registration & Roster"
        subtitle={`Register hospital & ambulance drivers, manage login credentials, and track capacity (${total} / ${maxDriversQuota === 0 ? 'Unlimited' : maxDriversQuota})`}
        actionButton={
          <button onClick={handleOpenAddModal} className="btn-primary-custom d-flex align-items-center gap-2">
            <IoAddOutline size={18} />
            Register New Driver
          </button>
        }
      />

      <GlassCard>
        <div className="row g-3 align-items-center mb-3">
          <div className="col-12 col-md-6">
            <form onSubmit={handleSearchSubmit} className="d-flex gap-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <IoSearchOutline color="var(--text-secondary)" />
                </span>
                <input
                  type="text"
                  placeholder="Search driver by name, email, or phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-control form-control-custom border-start-0"
                />
              </div>
              <button type="submit" className="btn-secondary-custom">Search</button>
            </form>
          </div>

          <div className="col-6 col-md-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-select-custom"
            >
              <option value="all">Status: All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="col-6 col-md-3 text-md-end" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Quota: <strong>{total} / {maxDriversQuota === 0 ? '∞' : maxDriversQuota}</strong>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={drivers}
          loading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          emptyMessage="No drivers registered yet. Click 'Register New Driver' to add one."
        />
      </GlassCard>

      {/* Register Driver Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Register New Driver" maxWidth="540px">
        <form onSubmit={handleAddDriver}>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label-custom">Full Legal Name <span className="req-star" style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="text"
                required
                value={newDriver.name}
                onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
                placeholder="e.g. Ramesh Kumar"
                className="form-control-custom"
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label-custom">Contact Phone</label>
              <input
                type="tel"
                maxLength={10}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                value={newDriver.phone}
                onChange={(e) => setNewDriver({ ...newDriver, phone: handlePhoneInput(e.target.value) })}
                placeholder={PHONE_PLACEHOLDER}
                className="form-control-custom"
              />
            </div>

            <div className="col-12">
              <label className="form-label-custom">Login Email Address <span className="req-star" style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="email"
                required
                value={newDriver.email}
                onChange={(e) => setNewDriver({ ...newDriver, email: e.target.value })}
                placeholder="driver@hospital.com"
                className="form-control-custom"
              />
            </div>

            <div className="col-12">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label className="form-label-custom mb-0" style={{ color: '#065F46', fontWeight: 700 }}>
                    <IoKeyOutline className="me-1" /> Initial Login Password <span className="req-star" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewDriver((prev) => ({ ...prev, password: generateStrongPassword('Drv') }));
                      setShowAddPassword(true);
                    }}
                    className="btn btn-sm d-flex align-items-center gap-1"
                    style={{ fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#10B981', color: '#FFFFFF', border: 'none', borderRadius: '6px' }}
                  >
                    <IoFlashOutline /> Auto-Generate
                  </button>
                </div>

                <div className="input-group">
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newDriver.password}
                    onChange={(e) => setNewDriver({ ...newDriver, password: e.target.value })}
                    className="form-control-custom"
                    style={{ fontFamily: showAddPassword ? 'monospace' : 'inherit', fontWeight: 700 }}
                  />
                  <button type="button" onClick={() => setShowAddPassword(!showAddPassword)} className="btn btn-light border">
                    {showAddPassword ? <IoEyeOffOutline size={18} /> : <IoEyeOutline size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newDriver.password) return;
                      const ok = await copyToClipboard(newDriver.password);
                      if (ok) {
                        setCopiedAddPassword(true);
                        setTimeout(() => setCopiedAddPassword(false), 2000);
                      }
                    }}
                    className="btn btn-light border"
                  >
                    {copiedAddPassword ? <IoCheckmarkCircle size={18} color="#10B981" /> : <IoCopyOutline size={18} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddModalOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Registering...' : 'Register Driver'}</button>
          </div>
        </form>
      </Modal>

      {/* Edit Driver Modal */}
      {selectedDriver && (
        <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={`Edit Driver: ${selectedDriver.name}`} maxWidth="480px">
          <form onSubmit={handleUpdateDriver}>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label-custom">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={selectedDriver.name || ''}
                  onChange={(e) => setSelectedDriver({ ...selectedDriver, name: e.target.value })}
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Phone</label>
                <input
                  type="tel"
                  maxLength={10}
                  pattern={PHONE_PATTERN}
                  title={PHONE_TITLE}
                  value={selectedDriver.phone || ''}
                  onChange={(e) => setSelectedDriver({ ...selectedDriver, phone: handlePhoneInput(e.target.value) })}
                  placeholder={PHONE_PLACEHOLDER}
                  className="form-control-custom"
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label-custom">Status</label>
                <select
                  value={selectedDriver.status || 'active'}
                  onChange={(e) => setSelectedDriver({ ...selectedDriver, status: e.target.value })}
                  className="form-select-custom"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" disabled={submitting} onClick={() => setIsEditModalOpen(false)} className="btn-secondary-custom">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={!!confirmDriver}
        onClose={() => setConfirmDriver(null)}
        onConfirm={() => {
          if (confirmDriver) handleToggleStatus(confirmDriver);
          setConfirmDriver(null);
        }}
        title="Confirm Driver Deactivation"
        message={`Are you sure you want to deactivate ${confirmDriver?.name || 'this driver'}?`}
        confirmText="Deactivate"
        confirmVariant="danger"
      />

      <ConfirmDialog
        isOpen={!!deleteDriverModal}
        onClose={() => setDeleteDriverModal(null)}
        onConfirm={handleDeleteDriver}
        title="Permanently Delete Driver"
        message={`Are you sure you want to permanently delete ${deleteDriverModal?.name || 'this driver'}?`}
        confirmText="Delete Driver"
        confirmVariant="danger"
      />

      <CredentialsSuccessModal
        isOpen={isCredentialsModalOpen}
        onClose={() => setIsCredentialsModalOpen(false)}
        credentials={createdCredentials}
        title="Driver Credentials Provisioned"
      />

      <UserProfileModal
        isOpen={!!profileUserId}
        onClose={() => setProfileUserId(null)}
        userId={profileUserId}
        onResetPasswordClick={(u) => {
          setProfileUserId(null);
          setResetPasswordUser(u);
        }}
      />

      <AdminResetPasswordModal
        isOpen={!!resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
        user={resetPasswordUser}
        onSuccess={(updatedCreds) => {
          setCreatedCredentials(updatedCreds);
          setIsCredentialsModalOpen(true);
        }}
      />

      {quotaExceededModal && (
        <RequestQuotaModal
          isOpen={!!quotaExceededModal}
          onClose={() => setQuotaExceededModal(null)}
          resourceType={quotaExceededModal.resourceType}
          resourceLabel={quotaExceededModal.resourceLabel}
          currentLimit={quotaExceededModal.currentLimit}
          currentUsage={quotaExceededModal.currentUsage}
          onSuccess={() => {
            refreshUser?.();
            fetchDrivers();
          }}
        />
      )}
    </div>
  );
};

export default DriverManagement;
