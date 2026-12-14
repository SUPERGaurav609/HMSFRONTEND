import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService, userService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';

const StaffProfilePage = () => {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', avatar: '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    authService
      .getMe()
      .then((res) => {
        const user = res.data?.user;
        setForm({
          name: user?.name || '',
          email: user?.email || '',
          phone: user?.phone || '',
          avatar: user?.avatar || ''
        });
      })
      .catch(() => toast.error('Failed to load staff profile.'));
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      await userService.updateMyProfile(form);
      toast.success('Profile updated.');
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Profile update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    if (savingPassword) return;
    if (password.newPassword !== password.confirmPassword) {
      return toast.error('New passwords do not match.');
    }
    setSavingPassword(true);
    try {
      await authService.updatePassword(password);
      toast.success('Password updated.');
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader title="Counter Staff Profile" subtitle="Manage your hospital front-desk account and password" />
      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <GlassCard>
            <h5 style={{ fontWeight: 800 }}>Personal Information</h5>
            <form onSubmit={saveProfile}>
              <div className="row g-3 mt-1">
                <div className="col-md-6">
                  <label className="form-label-custom">Full Name</label>
                  <input
                    className="form-control-custom"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Email</label>
                  <input
                    type="email"
                    className="form-control-custom"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label-custom">Phone</label>
                  <input
                    className="form-control-custom"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  />
                </div>
              </div>
              <button type="submit" disabled={savingProfile} className="btn-primary-custom mt-3">
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </GlassCard>
        </div>

        <div className="col-12 col-lg-5">
          <GlassCard>
            <h5 style={{ fontWeight: 800 }}>Change Password</h5>
            <form onSubmit={updatePassword}>
              <div className="d-grid gap-3 mt-2">
                <input
                  type="password"
                  required
                  placeholder="Current password"
                  className="form-control-custom"
                  value={password.currentPassword}
                  onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })}
                />
                <input
                  type="password"
                  required
                  placeholder="New password"
                  className="form-control-custom"
                  value={password.newPassword}
                  onChange={(event) => setPassword({ ...password, newPassword: event.target.value })}
                />
                <input
                  type="password"
                  required
                  placeholder="Confirm new password"
                  className="form-control-custom"
                  value={password.confirmPassword}
                  onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })}
                />
              </div>
              <button type="submit" disabled={savingPassword} className="btn-secondary-custom mt-3">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default StaffProfilePage;
