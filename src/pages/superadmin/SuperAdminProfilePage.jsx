import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService, userService } from '../../services/api';
import { resolveAssetUrl } from '../../utils/fileUrl';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import { ProfileSkeleton } from '../../components/common/SkeletonLoader';
import {
  MdShield,
  MdPerson,
  MdEmail,
  MdPhone,
  MdLock,
  MdVisibility,
  MdVisibilityOff,
  MdCameraAlt,
  MdSave,
  MdCheckCircleOutline,
  MdInfoOutline
} from 'react-icons/md';
import {
  handlePhoneInput,
  isValidOptionalPhone,
  PHONE_PLACEHOLDER,
  PHONE_PATTERN,
  PHONE_TITLE,
  PHONE_ERROR_MSG
} from '../../utils/phoneValidation';

const SuperAdminProfilePage = () => {
  const { user, logout, refreshUser } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  // Profile data
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: ''
  });

  // Password change data
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await authService.getMe();
      const me = res.data.user || {};
      setFormData({
        name: me.name || '',
        email: me.email || '',
        phone: me.phone || '',
        avatar: me.avatar || ''
      });
    } catch (err) {
      toast.error('Failed to load profile details');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    if (!isValidOptionalPhone(formData.phone)) {
      toast.error(PHONE_ERROR_MSG);
      return;
    }

    try {
      setSavingProfile(true);
      const res = await userService.updateMyProfile({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim()
      });

      if (res.data?.emailChanged) {
        toast.info('Email address changed. Please log in with your updated email.');
        setTimeout(() => logout(), 1500);
      } else {
        toast.success('Super Administrator profile updated successfully.');
        if (refreshUser) refreshUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwords.currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      setSavingPassword(true);
      await authService.updatePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      toast.success('Super Admin password changed successfully. Please keep it safe.');
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    const uploadData = new FormData();
    uploadData.append('avatar', file);

    try {
      setUploadingAvatar(true);
      const res = await userService.uploadAvatar(uploadData);
      setAvatarError(false);
      setFormData((prev) => ({ ...prev, avatar: res.data?.avatar }));
      toast.success('Avatar updated successfully');
      if (refreshUser) refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  return (
    <div>
      <PageHeader
        title="Super Admin Profile & Security"
        subtitle="Manage master credentials, update contact information, and review administrative governance status."
      />

      <div className="row g-4">
        {/* Left Column: Profile Card */}
        <div className="col-12 col-lg-4">
          <GlassCard className="text-center mb-4">
            <div className="d-flex flex-column align-items-center mb-3">
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div
                  style={{
                    width: 106,
                    height: 106,
                    borderRadius: '50%',
                    border: '3px solid #E2E8F0',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                    backgroundColor: '#ECFDF5',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2.5rem',
                    fontWeight: 750,
                    color: '#0D9488',
                    margin: '0 auto',
                    position: 'relative'
                  }}
                >
                  {formData.avatar && !avatarError ? (
                    <img
                      src={resolveAssetUrl(formData.avatar)}
                      alt={formData.name || 'Super Admin'}
                      onError={() => setAvatarError(true)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span>{(formData.name || user?.name || 'S')[0]?.toUpperCase()}</span>
                  )}
                  {uploadingAvatar && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: '0.8rem'
                      }}
                    >
                      <div className="spinner-border spinner-border-sm text-light" role="status"></div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    backgroundColor: '#0D9488',
                    color: '#fff',
                    border: '2px solid #fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                    cursor: 'pointer'
                  }}
                  title="Upload profile photo"
                >
                  <MdCameraAlt size={16} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="d-none"
                  onChange={handleAvatarChange}
                />
              </div>
            </div>

            <h5 style={{ fontWeight: 800, margin: '0.5rem 0 0.2rem 0', color: '#0F172A' }}>
              {formData.name || user?.name || 'Super Administrator'}
            </h5>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '0.75rem' }}>
              {formData.email || user?.email}
            </div>

            <div className="d-flex justify-content-center gap-2 mb-3">
              <span
                style={{
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid #A7F3D0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <MdShield size={14} /> Super Administrator
              </span>
              <span
                style={{
                  backgroundColor: '#DCFCE7',
                  color: '#16A34A',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid #BBF7D0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <MdCheckCircleOutline size={14} /> Active Account
              </span>
            </div>

            <div
              className="p-3 rounded text-start mt-3"
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                fontSize: '0.8rem',
                lineHeight: 1.6
              }}
            >
              <div className="d-flex justify-content-between mb-1">
                <span style={{ color: '#64748B' }}>Security Clearance:</span>
                <span style={{ fontWeight: 700, color: '#0D9488' }}>Level 0 (Root Authority)</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span style={{ color: '#64748B' }}>Authority Scope:</span>
                <span style={{ fontWeight: 600, color: '#1E293B' }}>Admin Management Only</span>
              </div>
              <div className="d-flex justify-content-between">
                <span style={{ color: '#64748B' }}>Panel Access:</span>
                <span style={{ fontWeight: 600, color: '#16A34A' }}>Super Admin Console</span>
              </div>
            </div>
          </GlassCard>

          <GlassCard style={{ borderLeft: '4px solid #0D9488' }}>
            <div className="d-flex align-items-start gap-2">
              <MdInfoOutline size={20} style={{ color: '#0D9488', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
                <strong>Executive Notice:</strong> As Super Administrator, you hold the highest privilege level for provisioning Hospital Administrators. Please keep your master credentials secure and up to date.
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Columns: Forms for Profile & Password */}
        <div className="col-12 col-lg-8">
          {/* PROFILE FORM */}
          <GlassCard className="mb-4">
            <h6 style={{ fontWeight: 800, color: '#0F172A', marginBottom: '0.3rem', fontSize: '1rem' }}>
              Profile Information
            </h6>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '1.25rem' }}>
              Edit master name, email, and phone contact details
            </p>

            <form onSubmit={handleProfileSubmit}>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Full Legal Name <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdPerson size={18} />
                    </span>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Master Administrator"
                      required
                    />
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Account Email Address <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdEmail size={18} />
                    </span>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="superadmin@hospital.com"
                      required
                    />
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#DC2626', marginTop: '0.3rem' }}>
                    * Changing email will log you out immediately to re-authenticate.
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Contact Phone Number (Optional)
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdPhone size={18} />
                    </span>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handlePhoneInput(e, (val) => setFormData(prev => ({ ...prev, phone: val })))}
                      placeholder={PHONE_PLACEHOLDER}
                      pattern={PHONE_PATTERN}
                      title={PHONE_TITLE}
                      maxLength={10}
                    />
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Assigned Role
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-custom"
                    value="Executive Super Administrator (Root)"
                    disabled
                    style={{ fontSize: '0.84rem', color: '#64748B', backgroundColor: '#F8FAFC' }}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary-custom"
                >
                  {savingProfile ? (
                    <>
                      <div className="spinner-border spinner-border-sm" role="status" /> Saving Changes...
                    </>
                  ) : (
                    <>
                      <MdSave size={18} /> Save Profile Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </GlassCard>

          {/* PASSWORD CHANGE FORM */}
          <GlassCard>
            <h6 style={{ fontWeight: 800, color: '#0F172A', marginBottom: '0.3rem', fontSize: '1rem' }}>
              Security & Password
            </h6>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '1.25rem' }}>
              Verify your current password to update your Super Administrator login credentials
            </p>

            <form onSubmit={handlePasswordSubmit}>
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Current Password <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdLock size={18} />
                    </span>
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      value={passwords.currentPassword}
                      onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                      placeholder="Current password"
                      required
                    />
                    <button
                      type="button"
                      className="input-btn-right"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      title={showCurrentPass ? 'Hide password' : 'Show password'}
                    >
                      {showCurrentPass ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                    </button>
                  </div>
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    New Password <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdLock size={18} />
                    </span>
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={passwords.newPassword}
                      onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                      placeholder="Min 6 characters"
                      required
                    />
                    <button
                      type="button"
                      className="input-btn-right"
                      onClick={() => setShowNewPass(!showNewPass)}
                      title={showNewPass ? 'Hide password' : 'Show password'}
                    >
                      {showNewPass ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                    </button>
                  </div>
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label-custom" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem', display: 'block' }}>
                    Confirm New Password <span style={{ color: '#E11D48' }}>*</span>
                  </label>
                  <div className="unified-input-wrapper">
                    <span className="input-icon-left">
                      <MdLock size={18} />
                    </span>
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={passwords.confirmPassword}
                      onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                      placeholder="Repeat password"
                      required
                    />
                    <button
                      type="button"
                      className="input-btn-right"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      title={showConfirmPass ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPass ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="btn-primary-custom"
                >
                  {savingPassword ? (
                    <>
                      <div className="spinner-border spinner-border-sm" role="status" /> Updating...
                    </>
                  ) : (
                    <>
                      <MdLock size={18} /> Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminProfilePage;
