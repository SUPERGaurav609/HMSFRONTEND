import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { userService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import BlockAdminModal from '../../components/common/BlockAdminModal';
import { PageSkeleton } from '../../components/common/SkeletonLoader';
import {
  IoArrowBackOutline,
  IoStatsChartOutline,
  IoShieldCheckmarkOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoPersonOutline,
  IoPeopleOutline,
  IoBedOutline,
  IoBusinessOutline,
  IoFlaskOutline,
  IoMailOutline,
  IoCallOutline,
  IoTimeOutline,
  IoCheckmarkCircle,
  IoRefreshOutline
} from 'react-icons/io5';

const SuperAdminAdminTrackingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [showBlockModal, setShowBlockModal] = useState(false);

  useEffect(() => {
    if (id) {
      fetchAdminStats();
    }
  }, [id]);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      const res = await userService.getAdminStats(id);
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load administrator tracking details');
    } finally {
      setLoading(false);
    }
  };

  const admin = data?.admin || {};
  const usage = data?.usage || {};
  const quotas = data?.quotas || {};
  const permissions = data?.permissions || {};
  const recentLogs = data?.recentLogs || [];

  const getPercent = (curr = 0, max = 1) => {
    if (!max || max <= 0) return 0;
    return Math.min(100, Math.round((curr / max) * 100));
  };

  return (
    <div>
      <PageHeader
        title={`Admin Governance & Live Tracking: ${admin?.name || 'Administrator'}`}
        subtitle="Comprehensive resource quota supervision, functional module access, and audit log analysis."
        actionButton={
          <div className="d-flex gap-2">
            <button
              onClick={() => navigate('/superadmin/admins')}
              className="btn-secondary-custom d-flex align-items-center gap-1.5"
            >
              <IoArrowBackOutline size={16} /> Back to Admins
            </button>
            <button
              onClick={fetchAdminStats}
              className="btn btn-sm d-flex align-items-center gap-1.5"
              style={{
                backgroundColor: '#EFF6FF',
                color: '#1D4ED8',
                border: '1px solid #BFDBFE',
                borderRadius: '8px',
                fontWeight: 600,
                padding: '0.45rem 0.85rem'
              }}
              title="Refresh Live Data"
            >
              <IoRefreshOutline size={16} /> Refresh
            </button>
            <button
              onClick={() => setShowBlockModal(true)}
              className="btn-primary-custom d-flex align-items-center gap-1.5"
              style={{
                backgroundColor: admin?.status === 'blocked' ? '#16A34A' : '#E11D48',
                borderColor: admin?.status === 'blocked' ? '#16A34A' : '#E11D48'
              }}
            >
              {admin?.status === 'blocked' ? (
                <>
                  <IoLockOpenOutline size={16} /> Unblock Administrator
                </>
              ) : (
                <>
                  <IoLockClosedOutline size={16} /> Block Administrator
                </>
              )}
            </button>
          </div>
        }
      />

      {loading ? (
        <PageSkeleton label="Loading administrative telemetry" />
      ) : (
        <div>
          {/* Top Admin Identity & Status Card */}
          <div
            className="p-4 mb-4 rounded-4"
            style={{
              backgroundColor: admin?.status === 'blocked' ? '#FFF1F2' : '#F0FDF4',
              border: `1.5px solid ${admin?.status === 'blocked' ? '#FECDD3' : '#BBF7D0'}`,
              boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
            }}
          >
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '20px',
                      backgroundColor: admin?.status === 'blocked' ? '#E11D48' : '#16A34A',
                      color: '#FFFFFF',
                      letterSpacing: '0.04em'
                    }}
                  >
                    ● Status: {admin?.status?.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    Registered On: {new Date(admin?.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <h3 style={{ margin: '0.3rem 0 0.2rem 0', fontWeight: 900, color: '#0F172A' }}>
                  {admin?.name}
                </h3>

                <div className="d-flex flex-wrap align-items-center gap-3 mt-1" style={{ fontSize: '0.86rem', color: '#475569' }}>
                  <span className="d-flex align-items-center gap-1">
                    <IoMailOutline size={15} color="#0D9488" /> {admin?.email}
                  </span>
                  {admin?.phone && (
                    <span className="d-flex align-items-center gap-1">
                      <IoCallOutline size={15} color="#0D9488" /> {admin?.phone}
                    </span>
                  )}
                  {admin?.lastLogin && (
                    <span className="d-flex align-items-center gap-1">
                      <IoTimeOutline size={15} color="#64748B" /> Last Login: {new Date(admin.lastLogin).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>

              {admin?.status === 'blocked' && (
                <div
                  className="p-3 rounded-3"
                  style={{ backgroundColor: '#FFE4E6', border: '1px solid #FECDD3', maxWidth: 360 }}
                >
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#9F1239', textTransform: 'uppercase' }}>
                    Access Suspended
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#BE123C', fontWeight: 600, marginTop: '2px' }}>
                    Reason: {admin?.blockReason || 'Blocked by Super Administrator policy.'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* QUOTA UTILIZATION GAUGES */}
          <div className="mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h5 style={{ fontWeight: 800, margin: 0, color: '#0F172A' }}>
                  Resource Quota Consumption & Limits
                </h5>
                <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  Real-time monitoring of clinical entities added under this admin's scope
                </span>
              </div>
            </div>

            <div className="row g-3">
              {/* Doctors Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#EFF6FF', color: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoPeopleOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Attending Doctors</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.doctors?.current || 0} / {quotas.maxDoctors || 50}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.doctors?.current, quotas.maxDoctors) > 85 ? 'bg-danger' : 'bg-primary'}`}
                      style={{ width: `${getPercent(usage.doctors?.current, quotas.maxDoctors)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.doctors?.current, quotas.maxDoctors)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageDoctors ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageDoctors ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Hospital Beds Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ECFDF5', color: '#0D9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoBedOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Hospital Beds</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.beds?.current || 0} / {quotas.maxBeds || 100}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.beds?.current, quotas.maxBeds) > 85 ? 'bg-danger' : 'bg-success'}`}
                      style={{ width: `${getPercent(usage.beds?.current, quotas.maxBeds)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.beds?.current, quotas.maxBeds)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageBeds ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageBeds ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Staff / Lab Team Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#F0FDF4', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoPersonOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Staff & Lab Accounts</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.staffs?.current || 0} / {quotas.maxStaffs || 50}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.staffs?.current, quotas.maxStaffs) > 85 ? 'bg-danger' : 'bg-info'}`}
                      style={{ width: `${getPercent(usage.staffs?.current, quotas.maxStaffs)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.staffs?.current, quotas.maxStaffs)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageStaffs ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageStaffs ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Departments Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoBusinessOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Clinical Departments</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.departments?.current || 0} / {quotas.maxDepartments || 20}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.departments?.current, quotas.maxDepartments) > 85 ? 'bg-danger' : 'bg-warning'}`}
                      style={{ width: `${getPercent(usage.departments?.current, quotas.maxDepartments)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.departments?.current, quotas.maxDepartments)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageDepartments ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageDepartments ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Diagnostic Labs Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#F3E8FF', color: '#7E22CE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoFlaskOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Lab Test Catalog</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.labs?.current || 0} / {quotas.maxLabs || 50}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.labs?.current, quotas.maxLabs) > 85 ? 'bg-danger' : 'bg-primary'}`}
                      style={{ width: `${getPercent(usage.labs?.current, quotas.maxLabs)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.labs?.current, quotas.maxLabs)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageLabs ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageLabs ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Drivers Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#E0F2FE', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoPersonOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Registered Drivers</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.drivers?.current || 0} / {quotas.maxDrivers ?? 5}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5) > 85 ? 'bg-danger' : 'bg-info'}`}
                      style={{ width: `${getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.drivers?.current, quotas.maxDrivers ?? 5)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageDrivers !== false ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageDrivers !== false ? '✓ Add Permitted' : '✗ Add Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Ambulances Card */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#FEF2F2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoPersonOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Ambulance Fleet</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.ambulances?.current || 0} / {quotas.maxAmbulances ?? 5}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div
                      className={`progress-bar ${getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5) > 85 ? 'bg-danger' : 'bg-danger'}`}
                      style={{ width: `${getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5)}%` }}
                    />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>{getPercent(usage.ambulances?.current, quotas.maxAmbulances ?? 5)}% consumed</span>
                    <span style={{ fontWeight: 600, color: permissions.canManageAmbulances !== false ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManageAmbulances !== false ? '✓ Fleet Permitted' : '✗ Fleet Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>

              {/* Total Registered Patients */}
              <div className="col-12 col-md-6 col-xl-4">
                <GlassCard className="p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#F0FDF4', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IoPersonOutline size={18} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>Registered Patients</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
                      {usage.patients?.current || 0}
                    </span>
                  </div>
                  <div className="progress mb-2" style={{ height: '8px', borderRadius: '4px' }}>
                    <div className="progress-bar bg-success" style={{ width: '100%' }} />
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    <span>Hospital Inpatient & Outpatient volume</span>
                    <span style={{ fontWeight: 600, color: permissions.canManagePatients ? '#16A34A' : '#E11D48' }}>
                      {permissions.canManagePatients ? '✓ Enabled' : '✗ Restricted'}
                    </span>
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>

          {/* AUDIT LOG TIMELINE */}
          <GlassCard className="mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 style={{ fontWeight: 800, margin: 0, color: '#0F172A' }}>
                Recent Operational Audit Trail
              </h5>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Actions performed directly by this administrator
              </span>
            </div>

            {recentLogs.length === 0 ? (
              <div className="p-4 text-center text-muted" style={{ fontSize: '0.86rem' }}>
                No recorded administrative actions found for this account.
              </div>
            ) : (
              <div className="custom-table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th style={{ whiteSpace: 'nowrap' }}>Action Performed</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Target Module</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Target Entity ID</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLogs.map((log) => (
                      <tr key={log._id}>
                        <td style={{ whiteSpace: 'nowrap', fontWeight: 700, color: '#0F172A' }}>
                          {log.action}
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.84rem', color: '#334155' }}>
                          <span
                            style={{
                              padding: '0.18rem 0.55rem',
                              borderRadius: '4px',
                              backgroundColor: '#EFF6FF',
                              color: '#1D4ED8',
                              fontWeight: 600,
                              fontSize: '0.74rem'
                            }}
                          >
                            {log.targetEntity || 'System'}
                          </span>
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#64748B', fontFamily: 'monospace' }}>
                          {log.targetId || '—'}
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: '#475569' }}>
                          {new Date(log.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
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
          </GlassCard>
        </div>
      )}

      {/* BLOCK / UNBLOCK MODAL */}
      <BlockAdminModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        admin={admin}
        onSuccess={fetchAdminStats}
      />
    </div>
  );
};

export default SuperAdminAdminTrackingPage;
