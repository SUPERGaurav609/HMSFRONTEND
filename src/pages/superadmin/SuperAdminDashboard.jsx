import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userService, reportService } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import { AreaChartCard, DonutChartCard, BarChartCard } from '../../components/common/DashboardCharts';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  MdShield,
  MdPeople,
  MdCheckCircle,
  MdCancel,
  MdArrowForward,
  MdAdd,
  MdLocalHospital,
  MdHotel,
  MdEventNote,
  MdBiotech,
  MdBarChart,
  MdHistory,
  MdTrendingUp
} from 'react-icons/md';
import {
  IoStatsChartOutline,
  IoShieldCheckmarkOutline,
  IoPulseOutline,
  IoLayersOutline
} from 'react-icons/io5';

const SuperAdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [adminStats, setAdminStats] = useState({
    totalAdmins: 0,
    activeAdmins: 0,
    blockedAdmins: 0,
    recentAdmins: []
  });
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [usersRes, analyticsRes] = await Promise.all([
        userService.getUsers({ role: 'admin', limit: 6 }),
        reportService.getSuperAdminAnalytics().catch(() => ({ data: null }))
      ]);

      const users = usersRes.data.users || [];
      const total = usersRes.data.total || 0;
      const activeCount = users.filter((u) => u.status === 'active').length;
      const blockedCount = users.filter((u) => u.status === 'blocked').length;

      setAdminStats({
        totalAdmins: total,
        activeAdmins: activeCount,
        blockedAdmins: blockedCount,
        recentAdmins: users
      });

      if (analyticsRes?.data) {
        setAnalytics(analyticsRes.data);
      }
    } catch (err) {
      console.error('Failed to load SuperAdmin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const stats = analytics?.stats || {};
  const charts = analytics?.charts || {};
  const trend = charts.platformTrend || [];
  const adminCapacity = charts.adminCapacityBreakdown || [];

  return (
    <div>
      <PageHeader
        title="Super Admin Control Center"
        subtitle={`Welcome back, ${user?.name || 'Super Administrator'}. Oversee administrators, manage system quotas, and inspect platform analytics.`}
        actionButton={
          <div className="d-flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/superadmin/admins/create')}
              className="btn-primary-custom d-flex align-items-center gap-1.5"
            >
              <MdAdd size={18} /> Provision Admin
            </button>
            <button
              onClick={() => navigate('/superadmin/reports')}
              className="btn btn-outline-secondary d-flex align-items-center gap-1.5"
              style={{ fontWeight: 600, padding: '0.45rem 0.9rem', borderRadius: '8px' }}
            >
              <MdBarChart size={18} /> Platform Analytics
            </button>
          </div>
        }
      />

      {/* Top Banner Card */}
      <div
        className="mb-4 p-4 p-md-5 rounded-4 text-white"
        style={{
          background: 'linear-gradient(135deg, #0D9488 0%, #10B981 100%)',
          boxShadow: '0 4px 18px rgba(13, 148, 136, 0.25)'
        }}
      >
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
          <div>
            <div
              className="d-inline-flex align-items-center gap-2 mb-2"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                backdropFilter: 'blur(6px)',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 700,
                padding: '0.35rem 0.8rem',
                borderRadius: '8px',
                whiteSpace: 'nowrap'
              }}
            >
              <MdShield size={16} style={{ flexShrink: 0 }} />
              <span>Root Super Administrator Authority</span>
            </div>
            <h3
              style={{
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '1.65rem',
                margin: '0.35rem 0 0.5rem 0',
                letterSpacing: '-0.02em',
                textShadow: '0 2px 4px rgba(0, 0, 0, 0.12)'
              }}
            >
              Hospital Governance & Master Telemetry
            </h3>
            <p
              style={{
                color: '#F0FDF4',
                fontSize: '0.92rem',
                margin: 0,
                maxWidth: 680,
                lineHeight: 1.6,
                fontWeight: 500,
                opacity: 0.95
              }}
            >
              Provision hospital administrators, configure capacity ceilings (Doctors, Beds, Staff, Labs), monitor live resource consumption, and enforce system security.
            </p>
          </div>

          <button
            onClick={() => navigate('/superadmin/admins')}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#065F46',
              fontWeight: 700,
              fontSize: '0.85rem',
              border: 'none',
              borderRadius: '10px',
              padding: '0.65rem 1.25rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              whiteSpace: 'nowrap'
            }}
          >
            <MdPeople size={18} /> View All Admins
          </button>
        </div>
      </div>

      {/* Metrics Row - 3 per row on desktop so full title and subtext fit cleanly without three dots (...) */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Total Administrators"
            value={adminStats.totalAdmins || stats.totalAdmins || 0}
            icon={MdShield}
            variant="primary"
            subtext="Registered system administrators"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Active Administrators"
            value={adminStats.activeAdmins || stats.activeAdmins || 0}
            icon={MdCheckCircle}
            variant="success"
            subtext="Authorized operational permissions"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Suspended / Blocked"
            value={adminStats.blockedAdmins || stats.blockedAdmins || 0}
            icon={MdCancel}
            variant="danger"
            subtext="Access revoked by SuperAdmin"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Total Physicians & Doctors"
            value={stats.totalDoctors || 0}
            icon={MdLocalHospital}
            variant="info"
            subtext="Active doctors across departments"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Inpatient Bed Capacity"
            value={stats.totalBeds || 0}
            icon={MdHotel}
            variant="warning"
            subtext={`${stats.occupiedBeds || 0} beds currently occupied`}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Patient Appointments"
            value={stats.totalAppointments || 0}
            icon={MdEventNote}
            variant="success"
            subtext={`${stats.completedAppointments || 0} successfully completed`}
          />
        </div>
      </div>

      {/* HighCharts & Interactive Visual Graphs Row */}
      <div className="row g-4 mb-4 align-items-stretch">
        {/* 1. 7-Day Operational Volume Trend Area Graph */}
        <div className="col-12 col-lg-8 d-flex flex-column">
          <AreaChartCard
            title="Platform Operational Volume Trend"
            subtitle="7-day live telemetry of booked appointments and transactions"
            data={trend.map((t) => t.appointments || 0)}
            labels={trend.map((t) => t.day || '')}
            unit="Transactions"
            color="#0D9488"
            gradientId="superAdminDashGradient"
            badgeText="System Live Activity"
            badgePositive={true}
          />
        </div>

        {/* 2. Identity & Access Composition Donut */}
        <div className="col-12 col-lg-4 d-flex flex-column">
          <DonutChartCard
            title="Platform Identity Composition"
            subtitle="Global users breakdown by role"
            totalLabel="Users"
            segments={
              charts.roleDistribution || [
                { label: 'Administrators', value: stats.totalAdmins || 1, color: '#0D9488' },
                { label: 'Physicians', value: stats.totalDoctors || 0, color: '#10B981' },
                { label: 'Support Staff', value: stats.totalStaff || 0, color: '#F59E0B' },
                { label: 'Patients', value: stats.totalPatients || 0, color: '#6366F1' }
              ]
            }
          />
        </div>
      </div>

      {/* Multi-Bar Capacity Comparison & Bed Distribution Row */}
      <div className="row g-4 mb-4 align-items-stretch">
        {/* Multi-Bar Quota Utilization Chart */}
        <div className="col-12 col-lg-8 d-flex flex-column">
          <BarChartCard
            title="Admin Capacity Quotas vs Consumed Resources"
            subtitle="Live comparative audit of doctors provisioned and beds assigned by administrators"
            bars={
              adminCapacity.length > 0
                ? adminCapacity.slice(0, 6).map((adm) => ({
                    label: adm.name?.split(' ')[0] || 'Admin',
                    val1: adm.consumed?.doctors || 0,
                    val2: adm.consumed?.beds || 0
                  }))
                : [
                    { label: 'Admin 1', val1: 4, val2: 12 },
                    { label: 'Admin 2', val1: 8, val2: 20 }
                  ]
            }
            series={[
              { name: 'Doctors Added', color: '#0D9488' },
              { name: 'Beds Added', color: '#6366F1' }
            ]}
          />
        </div>

        {/* Bed Utilization Donut */}
        <div className="col-12 col-lg-4 d-flex flex-column">
          <DonutChartCard
            title="Bed Occupancy & Ward Load"
            subtitle="Real-time inpatient bed allocation"
            totalLabel="Total Beds"
            segments={
              charts.bedUtilization || [
                { label: 'Occupied', value: stats.occupiedBeds || 0, color: '#E11D48' },
                { label: 'Available Clean', value: stats.availableBeds || 0, color: '#10B981' }
              ]
            }
          />
        </div>
      </div>

      {/* Recent Administrators Table Card */}
      <GlassCard className="p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h5 className="mb-0 fw-bold text-slate-800" style={{ fontSize: '1.05rem' }}>
              Recently Provisioned Administrators
            </h5>
            <small className="text-muted">
              Live supervision of newly authorized hospital administrator accounts.
            </small>
          </div>
          <button
            onClick={() => navigate('/superadmin/admins')}
            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
            style={{ fontWeight: 600, fontSize: '0.8rem', padding: '0.35rem 0.75rem', borderRadius: '6px' }}
          >
            Manage All <MdArrowForward size={14} />
          </button>
        </div>

        {loading ? (
          <div className="py-5 text-center text-secondary" style={{ fontSize: '0.85rem' }}>
            <LoadingSpinner text="Loading administrators..." />
          </div>
        ) : adminStats.recentAdmins.length === 0 ? (
          <div className="py-5 text-center text-secondary" style={{ fontSize: '0.88rem' }}>
            No administrators created yet. Click "Provision Admin" to get started.
          </div>
        ) : (
          <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table className="table align-middle mb-0" style={{ fontSize: '0.86rem', whiteSpace: 'nowrap' }}>
              <thead style={{ backgroundColor: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0' }}>
                <tr style={{ color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th>Administrator</th>
                  <th>Hospital Email</th>
                  <th>Phone Contact</th>
                  <th>Account Status</th>
                  <th className="text-end">Telemetry</th>
                </tr>
              </thead>
              <tbody>
                {adminStats.recentAdmins.map((adm) => (
                  <tr key={adm._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: adm.status === 'blocked' ? '#FFE4E6' : '#ECFDF5',
                            color: adm.status === 'blocked' ? '#E11D48' : '#065F46',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.85rem',
                            border: `1.5px solid ${adm.status === 'blocked' ? '#FECDD3' : '#A7F3D0'}`
                          }}
                        >
                          {adm.name?.charAt(0) || 'A'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{adm.name}</div>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '0.12rem 0.45rem',
                              borderRadius: '4px',
                              backgroundColor: '#EFF6FF',
                              color: '#1D4ED8'
                            }}
                          >
                            Hospital Admin
                          </span>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: '#475569' }}>{adm.email}</td>
                    <td style={{ color: '#475569' }}>{adm.phone || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          adm.status === 'blocked'
                            ? 'bg-danger'
                            : adm.status === 'active'
                            ? 'bg-success'
                            : 'bg-secondary'
                        }`}
                        style={{ textTransform: 'capitalize', fontWeight: 600, fontSize: '0.75rem' }}
                      >
                        {adm.status}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        onClick={() => navigate(`/superadmin/admins/${adm._id}/tracking`)}
                        className="btn btn-sm d-inline-flex align-items-center gap-1"
                        style={{
                          padding: '0.22rem 0.55rem',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          borderRadius: '6px',
                          backgroundColor: '#0D9488',
                          color: '#FFFFFF',
                          border: 'none'
                        }}
                      >
                        <IoStatsChartOutline size={13} /> Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default SuperAdminDashboard;
