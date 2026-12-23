import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  patientService,
  appointmentService,
  bedService,
  certificateService,
  billingService
} from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import StatCard from '../../components/common/StatCard';

const StaffDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({
    patients: 0,
    appointments: 0,
    occupiedBeds: 0,
    certificates: 0,
    pendingInvoices: 0
  });

  useEffect(() => {
    const loadSummary = async () => {
      try {
        setLoading(true);
        const [patRes, apptRes, bedRes, certRes, billRes] = await Promise.all([
          patientService.getPatients({ limit: 1 }).catch(() => ({ data: { total: 0 } })),
          appointmentService.getAppointments({ limit: 1 }).catch(() => ({ data: { total: 0 } })),
          bedService.getBeds({ limit: 1 }).catch(() => ({ data: { stats: { occupied: 0 } } })),
          certificateService.getCertificates({ limit: 1 }).catch(() => ({ data: { total: 0 } })),
          billingService.getInvoices({ status: 'Pending', limit: 1 }).catch(() => ({ data: { count: 0 } }))
        ]);

        setCounts({
          patients: patRes.data?.total || patRes.data?.patients?.length || 0,
          appointments: apptRes.data?.total || apptRes.data?.appointments?.length || 0,
          occupiedBeds: bedRes.data?.stats?.occupied || 0,
          certificates: certRes.data?.total || certRes.data?.certificates?.length || 0,
          pendingInvoices: billRes.data?.count || billRes.data?.invoices?.length || 0
        });
      } finally {
        setLoading(false);
      }
    };

    loadSummary();
  }, []);

  const quickActions = [
    {
      title: 'Counter Registration',
      desc: 'Register new patients & update hospital directory',
      path: '/staff/patients',
      color: '#0284C7',
      bg: '#E0F2FE'
    },
    {
      title: 'OPD & Token Parcha',
      desc: 'Book walk-in OPD appointments & print token slips',
      path: '/staff/opd',
      color: '#059669',
      bg: '#DCFCE7'
    },
    {
      title: 'IPD Admit & Discharge',
      desc: 'Admit patients to beds, transfer & issue Discharge Letter',
      path: '/staff/ipd',
      color: '#0F766E',
      bg: '#CCFBF1'
    },
    {
      title: 'Certificates & Docs',
      desc: 'Issue Refer/Birth/Death/Discharge Letters & upload files',
      path: '/staff/certificates',
      color: '#7C3AED',
      bg: '#EDE9FE'
    },
    {
      title: 'Patient Billing Desk',
      desc: 'Create OPD/IPD/Lab invoices & record counter payments',
      path: '/staff/billing',
      color: '#B45309',
      bg: '#FEF3C7'
    },
    {
      title: 'Blood Bank Stock',
      desc: 'View live hospital blood group inventory & bag availability',
      path: '/staff/blood-bank',
      color: '#DC2626',
      bg: '#FEE2E2'
    }
  ];

  return (
    <div>
      <PageHeader
        title={`Hospital Front-Desk • Welcome, ${user?.name || 'Staff'}`}
        subtitle="Manage patient registration, OPD parcha printing, IPD bed admissions, official letters/certificates, and billing"
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard title="Registered Patients" value={loading ? '...' : counts.patients} subtitle="Hospital Directory" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="OPD Appointments" value={loading ? '...' : counts.appointments} subtitle="OPD Queue" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Occupied IPD Beds" value={loading ? '...' : counts.occupiedBeds} subtitle="Currently Admitted" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard title="Issued Certificates" value={loading ? '...' : counts.certificates} subtitle="Letters & Records" />
        </div>
      </div>

      <GlassCard>
        <h5 style={{ fontWeight: 800, color: '#0F172A', marginBottom: '0.3rem' }}>Front-Desk Counter Workflows</h5>
        <p style={{ fontSize: '0.84rem', color: '#64748B', marginBottom: '1rem' }}>
          Select any hospital counter workflow below to start serving patients:
        </p>

        <div className="row g-3">
          {quickActions.map((item) => (
            <div className="col-12 col-md-6 col-lg-4" key={item.path}>
              <div
                onClick={() => navigate(item.path)}
                style={{
                  cursor: 'pointer',
                  padding: '1.1rem',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  height: '100%'
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.22rem 0.6rem',
                    borderRadius: '6px',
                    backgroundColor: item.bg,
                    color: item.color,
                    marginBottom: '0.55rem'
                  }}
                >
                  Open Module →
                </span>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A', marginBottom: '0.25rem' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#64748B' }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

export default StaffDashboard;
