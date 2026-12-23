import React, { useState, useEffect } from 'react';
import { reportService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';
import { AreaChartCard, DonutChartCard, BarChartCard } from '../../components/common/DashboardCharts';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  MdBarChart,
  MdPeople,
  MdShield,
  MdLocalHospital,
  MdHotel,
  MdDomain,
  MdBiotech,
  MdEventNote,
  MdCheckCircle,
  MdCancel,
  MdDownload,
  MdRefresh
} from 'react-icons/md';
import {
  IoStatsChartOutline,
  IoPieChartOutline,
  IoPulseOutline,
  IoTimeOutline,
  IoLayersOutline
} from 'react-icons/io5';

const SuperAdminReportsPage = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [filterRange, setFilterRange] = useState('7d');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await reportService.getSuperAdminAnalytics();
      setAnalytics(res.data);
    } catch (err) {
      toast.error('Failed to load global platform analytics data');
    } finally {
      setLoading(false);
    }
  };

  const stats = analytics?.stats || {};
  const charts = analytics?.charts || {};
  const trend = charts.platformTrend || [];
  const adminCapacity = charts.adminCapacityBreakdown || [];

  // Export Analytics Summary CSV
  const handleExportCSV = () => {
    if (!adminCapacity || adminCapacity.length === 0) {
      return toast.warning('No analytics data available to export.');
    }

    const headers = [
      'Admin Name',
      'Admin Email',
      'Account Status',
      'Doctors (Used / Max)',
      'Staff (Used / Max)',
      'Beds (Used / Max)',
      'Departments (Used / Max)',
      'Labs (Used / Max)',
      'Drivers (Used / Max)',
      'Ambulances (Used / Max)'
    ];

    const rows = adminCapacity.map((adm) => [
      `"${adm.name}"`,
      `"${adm.email}"`,
      adm.status,
      `${adm.consumed?.doctors || 0} / ${adm.quotas?.maxDoctors || 0}`,
      `${adm.consumed?.staffs || 0} / ${adm.quotas?.maxStaffs || 0}`,
      `${adm.consumed?.beds || 0} / ${adm.quotas?.maxBeds || 0}`,
      `${adm.consumed?.departments || 0} / ${adm.quotas?.maxDepartments || 0}`,
      `${adm.consumed?.labs || 0} / ${adm.quotas?.maxLabs || 0}`,
      `${adm.consumed?.drivers || 0} / ${adm.quotas?.maxDrivers ?? 5}`,
      `${adm.consumed?.ambulances || 0} / ${adm.quotas?.maxAmbulances ?? 5}`
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SuperAdmin_Platform_Analytics_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Platform analytics report exported to CSV successfully.');
  };

  if (loading && !analytics) {
    return <LoadingSpinner text="Compiling Platform Telemetry & Visual Analytics..." />;
  }

  return (
    <div>
      <PageHeader
        title="Platform Analytics & Executive Reports"
        subtitle="Global cross-institutional telemetry, administrator capacity distribution, and system-wide utilization graphs."
        actionButton={
          <div className="d-flex align-items-center gap-2">
            <button
              onClick={fetchAnalytics}
              className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
              style={{ fontWeight: 600, padding: '0.45rem 0.8rem', borderRadius: '8px' }}
            >
              <MdRefresh size={16} /> Refresh
            </button>
            <button
              onClick={handleExportCSV}
              className="btn-primary-custom d-flex align-items-center gap-1.5"
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
            >
              <MdDownload size={16} /> Export Executive CSV
            </button>
          </div>
        }
      />

      {/* 1. Global High-Level Key Performance Indicator Cards (3 per row for full clean readability) */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Total Administrators"
            value={stats.totalAdmins || 0}
            icon={MdShield}
            variant="primary"
            subtext={`${stats.activeAdmins || 0} Active | ${stats.blockedAdmins || 0} Blocked`}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Active Physicians & Doctors"
            value={stats.totalDoctors || 0}
            icon={MdLocalHospital}
            variant="success"
            subtext="Specialists across all departments"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Clinical Support Staff"
            value={stats.totalStaff || 0}
            icon={MdPeople}
            variant="info"
            subtext="Nurses, receptionists & technicians"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Total Registered Patients"
            value={stats.totalPatients || 0}
            icon={MdPeople}
            variant="warning"
            subtext="Complete patient record directory"
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Total Bed Capacity"
            value={stats.totalBeds || 0}
            icon={MdHotel}
            variant="info"
            subtext={`${stats.occupiedBeds || 0} occupied (${Math.round(((stats.occupiedBeds || 0) / (stats.totalBeds || 1)) * 100)}% utilization)`}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-4">
          <StatCard
            title="Appointments Scheduled"
            value={stats.totalAppointments || 0}
            icon={MdEventNote}
            variant="success"
            subtext={`${stats.completedAppointments || 0} consultations completed`}
          />
        </div>
      </div>

      {/* 2. Interactive Charts & Analytics Section */}
      <div className="row g-4 mb-4 align-items-stretch">
        {/* 7-Day Platform Multi-Area Trend Graph */}
        <div className="col-12 col-lg-8 d-flex flex-column">
          <AreaChartCard
            title="System-Wide Operational Volume Trend"
            subtitle="Appointments booked & registered patients over the past 7 days"
            data={trend.map((t) => t.appointments || 0)}
            labels={trend.map((t) => t.day || '')}
            unit="Transactions"
            color="#0D9488"
            gradientId="superAdminGradient"
            badgeText="Global Activity Trend"
            badgePositive={true}
          />
        </div>

        {/* User Identity Breakdown Donut */}
        <div className="col-12 col-lg-4 d-flex flex-column">
          <DonutChartCard
            title="User Role Composition"
            subtitle="Global system identity distribution"
            totalLabel="Users"
            segments={
              charts.roleDistribution || [
                { label: 'Administrators', value: stats.totalAdmins || 0, color: '#0D9488' },
                { label: 'Doctors', value: stats.totalDoctors || 0, color: '#10B981' },
                { label: 'Staff', value: stats.totalStaff || 0, color: '#F59E0B' },
                { label: 'Patients', value: stats.totalPatients || 0, color: '#6366F1' }
              ]
            }
          />
        </div>
      </div>

      {/* 3. Bed Capacity & Hospital Department Utilization */}
      <div className="row g-4 mb-4 align-items-stretch">
        {/* Inpatient Bed Status Gauge */}
        <div className="col-12 col-lg-4 d-flex flex-column">
          <DonutChartCard
            title="Bed Occupancy Distribution"
            subtitle="Real-time inpatient capacity utilization"
            totalLabel="Total Beds"
            segments={
              charts.bedUtilization || [
                { label: 'Occupied', value: stats.occupiedBeds || 0, color: '#E11D48' },
                { label: 'Available Clean', value: stats.availableBeds || 0, color: '#10B981' }
              ]
            }
          />
        </div>

        {/* Admin Capacity Quota Consumption Multi-Bar Chart */}
        <div className="col-12 col-lg-8 d-flex flex-column">
          <BarChartCard
            title="Admin Capacity Quota Consumption"
            subtitle="Consumed vs Allocated doctors and bed limits across administrators"
            bars={
              adminCapacity.length > 0
                ? adminCapacity.map((adm) => ({
                    label: adm.name?.split(' ')[0] || 'Admin',
                    val1: adm.consumed?.doctors || 0,
                    val2: adm.consumed?.beds || 0
                  }))
                : [
                    { label: 'Admin 1', val1: 10, val2: 25 },
                    { label: 'Admin 2', val1: 15, val2: 30 }
                  ]
            }
            series={[
              { name: 'Doctors Provisioned', color: '#0D9488' },
              { name: 'Beds Added', color: '#6366F1' }
            ]}
          />
        </div>
      </div>

      {/* 4. Detailed Administrator Resource Utilization Table */}
      <GlassCard className="p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h5 className="mb-0 fw-bold text-slate-800" style={{ fontSize: '1.05rem' }}>
              Administrator Resource Consumption Matrix
            </h5>
            <small className="text-muted">
              Live audit of individual administrator quota allocations and currently deployed assets.
            </small>
          </div>
          <span
            className="badge px-3 py-2"
            style={{ backgroundColor: '#F1F5F9', color: '#475569', fontWeight: 600, fontSize: '0.8rem' }}
          >
            {adminCapacity.length} Monitored Administrators
          </span>
        </div>

        <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="table table-hover align-middle mb-0" style={{ whiteSpace: 'nowrap' }}>
            <thead style={{ backgroundColor: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0' }}>
              <tr>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Administrator</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Status</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Doctors (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Staff (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Beds (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Departments (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Labs (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Drivers (Used / Max)</th>
                <th style={{ color: '#475569', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase' }}>Ambulances (Used / Max)</th>
              </tr>
            </thead>
            <tbody>
              {adminCapacity.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-muted">
                    No administrator records found.
                  </td>
                </tr>
              ) : (
                adminCapacity.map((adm) => {
                  const docPct = Math.round(((adm.consumed?.doctors || 0) / (adm.quotas?.maxDoctors || 1)) * 100);
                  const bedPct = Math.round(((adm.consumed?.beds || 0) / (adm.quotas?.maxBeds || 1)) * 100);

                  return (
                    <tr key={adm.adminId}>
                      <td>
                        <div className="fw-bold text-slate-800" style={{ fontSize: '0.9rem' }}>{adm.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{adm.email}</div>
                      </td>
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
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                            {adm.consumed?.doctors || 0} / {adm.quotas?.maxDoctors || 0}
                          </span>
                          <span className="badge bg-light text-dark" style={{ fontSize: '0.72rem' }}>
                            {docPct}%
                          </span>
                        </div>
                        <div className="progress mt-1" style={{ height: '4px', width: '90px' }}>
                          <div
                            className={`progress-bar ${docPct > 90 ? 'bg-danger' : docPct > 70 ? 'bg-warning' : 'bg-primary'}`}
                            role="progressbar"
                            style={{ width: `${Math.min(100, docPct)}%` }}
                          />
                        </div>
                      </td>
                      <td>
                        <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                          {adm.consumed?.staffs || 0} / {adm.quotas?.maxStaffs || 0}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                            {adm.consumed?.beds || 0} / {adm.quotas?.maxBeds || 0}
                          </span>
                          <span className="badge bg-light text-dark" style={{ fontSize: '0.72rem' }}>
                            {bedPct}%
                          </span>
                        </div>
                        <div className="progress mt-1" style={{ height: '4px', width: '90px' }}>
                          <div
                            className={`progress-bar ${bedPct > 90 ? 'bg-danger' : bedPct > 70 ? 'bg-warning' : 'bg-info'}`}
                            role="progressbar"
                            style={{ width: `${Math.min(100, bedPct)}%` }}
                          />
                        </div>
                      </td>
                      <td>
                        <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                          {adm.consumed?.departments || 0} / {adm.quotas?.maxDepartments || 0}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                          {adm.consumed?.labs || 0} / {adm.quotas?.maxLabs || 0}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                          {adm.consumed?.drivers || 0} / {adm.quotas?.maxDrivers ?? 5}
                        </span>
                      </td>
                      <td>
                        <span className="fw-semibold text-slate-700" style={{ fontSize: '0.82rem' }}>
                          {adm.consumed?.ambulances || 0} / {adm.quotas?.maxAmbulances ?? 5}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};

export default SuperAdminReportsPage;
