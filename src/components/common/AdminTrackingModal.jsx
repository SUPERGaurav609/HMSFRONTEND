import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { InlineListSkeleton } from './SkeletonLoader';
import { userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  IoShieldCheckmarkOutline,
  IoStatsChartOutline,
  IoCheckmarkCircle,
  IoAlertCircleOutline,
  IoTimeOutline,
  IoPersonOutline,
  IoPeopleOutline,
  IoBedOutline,
  IoBusinessOutline,
  IoFlaskOutline
} from 'react-icons/io5';

const AdminTrackingModal = ({ isOpen, onClose, admin }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (isOpen && admin?._id) {
      fetchAdminStats();
    }
  }, [isOpen, admin?._id]);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      const res = await userService.getAdminStats(admin._id);
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load administrator tracking stats');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const usage = data?.usage || {};
  const quotas = data?.quotas || {};
  const permissions = data?.permissions || {};
  const recentLogs = data?.recentLogs || [];

  const getPercent = (curr = 0, max = 1) => {
    if (!max || max <= 0) return 0;
    return Math.min(100, Math.round((curr / max) * 100));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Live Tracking & Quotas: ${admin?.name || 'Administrator'}`}
    >
      {loading ? (
        <InlineListSkeleton rows={5} />
      ) : (
        <div>
          {/* Header Summary Card */}
          <div
            className="p-3 mb-4 rounded-3"
            style={{
              backgroundColor: admin?.status === 'blocked' ? '#FFF1F2' : '#F0FDF4',
              border: `1.5px solid ${admin?.status === 'blocked' ? '#FECDD3' : '#BBF7D0'}`
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: admin?.status === 'blocked' ? '#BE123C' : '#15803D'
                  }}
                >
                  Admin Status: {admin?.status?.toUpperCase()}
                </span>
                <h5 style={{ margin: '0.2rem 0', fontWeight: 800, color: '#0F172A' }}>
                  {admin?.name} ({admin?.email})
                </h5>
              </div>
              <span
                style={{
                  fontSize: '0.78rem',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '20px',
                  fontWeight: 700,
                  backgroundColor: admin?.status === 'blocked' ? '#E11D48' : '#16A34A',
                  color: '#FFFFFF'
                }}
              >
                {admin?.status === 'blocked' ? 'Account Blocked' : 'Active Authorized'}
              </span>
            </div>

            {admin?.status === 'blocked' && admin?.blockReason && (
              <div
                style={{
                  fontSize: '0.8rem',
                  color: '#9F1239',
                  backgroundColor: '#FFE4E6',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '6px',
                  marginTop: '0.4rem'
                }}
              >
                <b>Suspension Reason:</b> {admin.blockReason}
              </div>
            )}
          </div>

          {/* Resource Quota Progress Grid */}
          <h6 style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.75rem' }}>
            Resource Allocation & Usage Limits
          </h6>

          <div className="row g-3 mb-4">
            {/* Doctors Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    👨‍⚕️ Attending Doctors
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.doctors?.current || 0} / {quotas.maxDoctors || '50'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.doctors?.current, quotas.maxDoctors) > 85 ? 'bg-danger' : 'bg-primary'}`}
                    style={{ width: `${getPercent(usage.doctors?.current, quotas.maxDoctors)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.doctors?.current, quotas.maxDoctors)}% consumed</span>
                  <span>Permission: {permissions.canManageDoctors ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Staffs / Lab Staff Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    👥 Staff & Lab Members
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.staffs?.current || 0} / {quotas.maxStaffs || '50'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.staffs?.current, quotas.maxStaffs) > 85 ? 'bg-danger' : 'bg-info'}`}
                    style={{ width: `${getPercent(usage.staffs?.current, quotas.maxStaffs)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.staffs?.current, quotas.maxStaffs)}% consumed</span>
                  <span>Permission: {permissions.canManageStaffs ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Beds Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🛏️ Hospital Beds
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.beds?.current || 0} / {quotas.maxBeds || '100'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.beds?.current, quotas.maxBeds) > 85 ? 'bg-danger' : 'bg-success'}`}
                    style={{ width: `${getPercent(usage.beds?.current, quotas.maxBeds)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.beds?.current, quotas.maxBeds)}% consumed</span>
                  <span>Permission: {permissions.canManageBeds ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Clinical Departments Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🏥 Departments
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.departments?.current || 0} / {quotas.maxDepartments || '20'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.departments?.current, quotas.maxDepartments) > 85 ? 'bg-danger' : 'bg-warning'}`}
                    style={{ width: `${getPercent(usage.departments?.current, quotas.maxDepartments)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.departments?.current, quotas.maxDepartments)}% consumed</span>
                  <span>Permission: {permissions.canManageDepartments ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Diagnostic Labs Catalog Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🔬 Lab Tests Catalog
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.labs?.current || 0} / {quotas.maxLabs || '50'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.labs?.current, quotas.maxLabs) > 85 ? 'bg-danger' : 'bg-primary'}`}
                    style={{ width: `${getPercent(usage.labs?.current, quotas.maxLabs)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.labs?.current, quotas.maxLabs)}% consumed</span>
                  <span>Permission: {permissions.canManageLabs ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Drivers Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🚑 Registered Drivers
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.drivers?.current || 0} / {quotas.maxDrivers ?? '5'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5) > 85 ? 'bg-danger' : 'bg-info'}`}
                    style={{ width: `${getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5)}% consumed</span>
                  <span>Permission: {permissions.canManageDrivers !== false ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Ambulances Quota */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🚨 Ambulance Fleet
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.ambulances?.current || 0} / {quotas.maxAmbulances ?? '5'}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div
                    className={`progress-bar ${getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5) > 85 ? 'bg-danger' : 'bg-info'}`}
                    style={{ width: `${getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5)}%` }}
                  />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>{getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5)}% consumed</span>
                  <span>Permission: {permissions.canManageAmbulances !== false ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>

            {/* Registered Patients */}
            <div className="col-12 col-md-6">
              <div className="p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    🧑‍🦼 Registered Patients
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    {usage.patients?.current || 0}
                  </span>
                </div>
                <div className="progress" style={{ height: '7px' }}>
                  <div className="progress-bar bg-success" style={{ width: '100%' }} />
                </div>
                <div className="d-flex justify-content-between mt-1" style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  <span>Active patient volume</span>
                  <span>Permission: {permissions.canManagePatients ? 'Enabled' : 'Restricted'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Governance Audit Log of this Admin */}
          <h6 style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.75rem' }}>
            Recent Administrative Activity Log
          </h6>

          {recentLogs.length === 0 ? (
            <div className="p-3 text-center text-muted" style={{ backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              No recent audit trail records recorded for this administrator.
            </div>
          ) : (
            <div className="custom-table-container mb-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Target Entity</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.82rem' }}>
                        {log.action}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                        {log.targetEntity || 'System'}
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#64748B' }}>
                        {new Date(log.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="d-flex justify-content-end pt-3" style={{ borderTop: '1px solid #E2E8F0' }}>
            <button type="button" onClick={onClose} className="btn-secondary-custom">
              Close Tracking Console
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AdminTrackingModal;
