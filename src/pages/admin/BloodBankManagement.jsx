import React, { useState, useEffect } from 'react';
import { bloodBankService, patientService, doctorService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ActionBtn from '../../components/common/ActionButtons';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableSelect from '../../components/common/SearchableSelect';
import { IoAddOutline, IoSearchOutline, IoWarningOutline, IoFlaskOutline, IoPeopleOutline } from 'react-icons/io5';
import {
  handlePhoneInput,
  PHONE_PLACEHOLDER,
  PHONE_PATTERN,
  PHONE_TITLE
} from '../../utils/phoneValidation';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENT_TYPES = [
  'Whole Blood',
  'Packed RBC (PRBC)',
  'Fresh Frozen Plasma (FFP)',
  'Platelets (RDP)',
  'Single Donor Platelets (SDP)'
];
const SCREENING_STATUSES = ['Screened Safe', 'Pending', 'Reactive / Discarded'];
const CROSS_MATCH_OPTIONS = ['Compatible', 'Not Done', 'Incompatible'];

const INITIAL_CREATE_FORM = {
  donorName: '',
  donorPhone: '',
  bloodGroup: 'O+',
  componentType: 'Whole Blood',
  volumeMl: 350,
  screeningStatus: 'Screened Safe',
  price: 1500,
  units: 1,
  expiryDate: ''
};

const BloodBankManagement = ({ mode = 'admin' }) => {
  const isLabMode = mode === 'lab';
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('stock');
  const [units, setUnits] = useState([]);
  const [donors, setDonors] = useState([]);
  const [donorSearch, setDonorSearch] = useState('');
  const [summary, setSummary] = useState({
    byGroup: {},
    totalAvailableUnits: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
    discardedCount: 0
  });
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [groupFilter, setGroupFilter] = useState('All');
  const [componentFilter, setComponentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_CREATE_FORM);
  const [donorCheck, setDonorCheck] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Lab screening & cross-match modal
  const [screeningTarget, setScreeningTarget] = useState(null);
  const [screeningForm, setScreeningForm] = useState({
    screeningStatus: 'Screened Safe',
    crossMatchStatus: 'Not Done',
    issueNotes: ''
  });

  // Issue / Reserve modal
  const [allocationTarget, setAllocationTarget] = useState(null); // { unit, targetStatus: 'Issued' | 'Reserved' }
  const [allocationForm, setAllocationForm] = useState({
    issuedToPatientId: '',
    requestedByDoctorId: '',
    crossMatchStatus: 'Compatible',
    price: 1500,
    issueNotes: ''
  });

  // View details modal & delete confirm
  const [viewingUnit, setViewingUnit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bloodRes, donorRes, patRes, docRes] = await Promise.all([
        bloodBankService.getUnits({
          bloodGroup: groupFilter,
          componentType: componentFilter,
          status: statusFilter,
          search: search.trim() || undefined
        }),
        bloodBankService.getDonors({ search: donorSearch.trim() || undefined }).catch(() => ({ data: { donors: [] } })),
        patientService.getPatients({ limit: 100 }).catch(() => ({ data: { patients: [] } })),
        doctorService.getDoctors().catch(() => ({ data: { doctors: [] } }))
      ]);
      setUnits(bloodRes.data?.units || []);
      if (bloodRes.data?.summary) {
        setSummary(bloodRes.data.summary);
      }
      setDonors(donorRes.data?.donors || []);
      setPatients(patRes.data?.patients || []);
      setDoctors(docRes.data?.doctors || []);
    } catch {
      toast.error('Failed to load blood bank inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [groupFilter, componentFilter, statusFilter]);

  useEffect(() => {
    if (!isAddOpen) {
      setDonorCheck(null);
      return undefined;
    }
    const cleanPhone = String(form.donorPhone || '').trim();
    const cleanName = String(form.donorName || '').trim();
    if (cleanPhone.length < 10 && cleanName.length < 2) {
      setDonorCheck(null);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await bloodBankService.getDonors({
          ...(cleanPhone.length === 10 ? { donorPhone: cleanPhone } : {}),
          ...(cleanName.length >= 2 ? { donorName: cleanName } : {})
        });
        setDonorCheck(res.data?.eligibility || null);
      } catch {
        setDonorCheck(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [isAddOpen, form.donorPhone, form.donorName]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.donorName.trim() || form.donorName.trim().length < 2) {
      toast.error('Enter a valid donor name.');
      return;
    }
    if (!Number.isInteger(Number(form.units)) || Number(form.units) < 1) {
      toast.error('Number of bags must be a positive whole number.');
      return;
    }
    if (!form.expiryDate || new Date(form.expiryDate) <= new Date()) {
      toast.error('Expiry date must be in the future.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await bloodBankService.createUnit(form);
      toast.success(res.data?.message || 'Blood bag(s) added to inventory.');
      setIsAddOpen(false);
      setForm(INITIAL_CREATE_FORM);
      setDonorCheck(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add blood unit.');
    } finally {
      setSubmitting(false);
    }
  };

  const openScreeningModal = (unit) => {
    setScreeningTarget(unit);
    setScreeningForm({
      screeningStatus: unit.screeningStatus || 'Screened Safe',
      crossMatchStatus: unit.crossMatchStatus || 'Not Done',
      issueNotes: unit.issueNotes || ''
    });
  };

  const handleSaveScreening = async (e, forceDiscard = false) => {
    if (e) e.preventDefault();
    if (!screeningTarget || submitting) return;
    setSubmitting(true);
    try {
      const payload = forceDiscard
        ? {
            status: 'Discarded',
            issueNotes: screeningForm.issueNotes || 'Manually discarded during quality inspection'
          }
        : {
            screeningStatus: screeningForm.screeningStatus,
            crossMatchStatus: screeningForm.crossMatchStatus,
            issueNotes: screeningForm.issueNotes
          };
      await bloodBankService.updateUnit(screeningTarget._id, payload);
      toast.success(
        forceDiscard || screeningForm.screeningStatus === 'Reactive / Discarded'
          ? `Bag ${screeningTarget.bagNumber} marked Discarded.`
          : `Screening & cross-match updated for ${screeningTarget.bagNumber}.`
      );
      setScreeningTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update screening details.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAllocationModal = (unit, targetStatus) => {
    setAllocationTarget({ unit, targetStatus });
    setAllocationForm({
      issuedToPatientId: unit.issuedToPatient?._id || '',
      requestedByDoctorId: unit.requestedByDoctor?._id || '',
      crossMatchStatus: unit.crossMatchStatus && unit.crossMatchStatus !== 'Not Done' ? unit.crossMatchStatus : 'Compatible',
      price: unit.price ?? 1500,
      issueNotes: unit.issueNotes || ''
    });
  };

  const handleConfirmAllocation = async (e) => {
    e.preventDefault();
    if (!allocationTarget || submitting) return;
    const { unit, targetStatus } = allocationTarget;

    if (targetStatus === 'Issued' && !allocationForm.issuedToPatientId) {
      toast.error('Please select the patient receiving this blood bag.');
      return;
    }

    setSubmitting(true);
    try {
      await bloodBankService.updateUnit(unit._id, {
        status: targetStatus,
        issuedToPatientId: allocationForm.issuedToPatientId || null,
        requestedByDoctorId: allocationForm.requestedByDoctorId || null,
        crossMatchStatus: allocationForm.crossMatchStatus,
        price: Number(allocationForm.price),
        issueNotes: allocationForm.issueNotes
      });
      toast.success(
        targetStatus === 'Issued'
          ? `Bag ${unit.bagNumber} issued to patient (charge synced to billing).`
          : `Bag ${unit.bagNumber} reserved.`
      );
      setAllocationTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update blood bag allocation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseReservation = async (unit) => {
    try {
      await bloodBankService.updateUnit(unit._id, { status: 'Available' });
      toast.success(`Bag ${unit.bagNumber} released back to Available stock.`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to release reservation.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await bloodBankService.deleteUnit(deleteTarget._id);
      toast.success('Blood unit removed from stock.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete blood unit.');
    } finally {
      setSubmitting(false);
    }
  };

  const getExpiryBadge = (expiryDate, status) => {
    if (!expiryDate) return <span>—</span>;
    const exp = new Date(expiryDate);
    const diffDays = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const dateLabel = exp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    if (status === 'Issued') {
      return <span style={{ color: '#64748B', fontSize: '0.82rem' }}>{dateLabel}</span>;
    }
    if (diffDays <= 0 || status === 'Expired') {
      return <span style={{ color: '#DC2626', fontWeight: 700, fontSize: '0.82rem' }}>{dateLabel} (Expired)</span>;
    }
    if (diffDays <= 7) {
      return <span style={{ color: '#D97706', fontWeight: 700, fontSize: '0.82rem' }}>{dateLabel} ({diffDays}d left)</span>;
    }
    return <span style={{ color: '#334155', fontSize: '0.82rem' }}>{dateLabel}</span>;
  };

  const columns = [
    { header: 'Bag #', render: (u) => <strong style={{ fontFamily: 'monospace' }}>{u.bagNumber}</strong> },
    {
      header: 'Blood Group & Component',
      render: (u) => (
        <div>
          <span className="badge bg-danger me-1">{u.bloodGroup}</span>
          <strong style={{ fontSize: '0.84rem', color: '#0F172A' }}>{u.componentType || 'Whole Blood'}</strong>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{u.volumeMl || 350} ml</div>
        </div>
      )
    },
    {
      header: 'Donor & Screening',
      render: (u) => (
        <div>
          <strong>{u.donorName}</strong>
          <div style={{ fontSize: '0.74rem', color: u.screeningStatus === 'Reactive / Discarded' ? '#DC2626' : '#059669', fontWeight: 600 }}>
            {u.screeningStatus || 'Screened Safe'}
          </div>
        </div>
      )
    },
    {
      header: 'Units & Fee',
      render: (u) => (
        <div>
          <strong>{u.units} unit(s)</strong>
          <div style={{ fontSize: '0.76rem', color: '#0F766E', fontWeight: 700 }}>
            ₹{Number(u.price ?? 1500).toLocaleString('en-IN')}/unit
          </div>
        </div>
      )
    },
    {
      header: 'Expiry',
      render: (u) => getExpiryBadge(u.expiryDate, u.status)
    },
    {
      header: 'Status & Allocation',
      render: (u) => (
        <div>
          <StatusBadge status={u.status} />
          {(u.issuedToPatientName || u.issuedToPatient?.name) && (
            <div style={{ fontSize: '0.74rem', color: '#334155', marginTop: '2px' }}>
              Patient: <strong>{u.issuedToPatientName || u.issuedToPatient?.name}</strong>
            </div>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="d-flex align-items-center justify-content-end gap-1" style={{ whiteSpace: 'nowrap' }}>
          <ActionBtn variant="view" label="View" size="sm" onClick={() => setViewingUnit(u)} />
          {(u.status === 'Available' || u.status === 'Reserved') && (
            <button className="btn btn-sm btn-outline-secondary" onClick={() => openScreeningModal(u)}>
              Screen
            </button>
          )}
          {u.status === 'Available' && u.screeningStatus !== 'Reactive / Discarded' && (
            <>
              <button className="btn btn-sm btn-light border" onClick={() => openAllocationModal(u, 'Reserved')}>
                Reserve
              </button>
              <button className="btn btn-sm btn-primary" onClick={() => openAllocationModal(u, 'Issued')}>
                Issue
              </button>
            </>
          )}
          {u.status === 'Reserved' && (
            <>
              <button className="btn btn-sm btn-light border" onClick={() => handleReleaseReservation(u)}>
                Release
              </button>
              {u.screeningStatus !== 'Reactive / Discarded' && (
                <button className="btn btn-sm btn-primary" onClick={() => openAllocationModal(u, 'Issued')}>
                  Issue
                </button>
              )}
            </>
          )}
          {!isLabMode && u.status !== 'Issued' && (
            <ActionBtn variant="delete" label="Delete" size="sm" onClick={() => setDeleteTarget(u)} />
          )}
        </div>
      )
    }
  ];

  const donorColumns = [
    {
      header: 'Donor',
      render: (d) => (
        <div>
          <strong>{d.donorName}</strong>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{d.donorPhone || 'No phone logged'}</div>
        </div>
      )
    },
    { header: 'Blood Group', render: (d) => <span className="badge bg-danger">{d.bloodGroup}</span> },
    { header: 'Bags Donated', render: (d) => <strong>{d.totalBags} bag(s)</strong> },
    {
      header: 'Last Donation',
      render: (d) => (
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            {d.lastDonationDate ? new Date(d.lastDonationDate).toLocaleDateString('en-IN') : '—'}
          </div>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{d.lastBagNumber} ({d.lastScreeningStatus})</div>
        </div>
      )
    },
    {
      header: '90-Day Cooling & Eligibility',
      render: (d) => (
        <div>
          <span
            style={{
              display: 'inline-block',
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              backgroundColor: d.isDeferred ? '#FFF1F2' : '#ECFDF5',
              color: d.isDeferred ? '#E11D48' : '#059669',
              border: d.isDeferred ? '1px solid #FECDD3' : '1px solid #A7F3D0'
            }}
          >
            {d.deferralStatus}
          </span>
          {!d.hasReactiveHistory && d.nextEligibleDate && d.isDeferred && (
            <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '2px' }}>
              Eligible after: {new Date(d.nextEligibleDate).toLocaleDateString('en-IN')}
            </div>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title={isLabMode ? 'Laboratory Blood Bank & Screening' : 'Blood Bank Management'}
        subtitle={
          isLabMode
            ? `Donor screening, cross-match verification, 1-bag tracking & 90-day deferral (${summary.totalAvailableUnits || 0} available units)`
            : `Live blood group inventory, donor screening, component tracking, and patient issuance (${summary.totalAvailableUnits || 0} available units)`
        }
        actionButton={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary-custom d-flex align-items-center gap-1">
            <IoAddOutline size={18} /> Add Blood Bag
          </button>
        }
      />

      {/* Expiry / Stock Warning Banner */}
      {(summary.expiringSoonCount > 0 || summary.expiredCount > 0 || summary.discardedCount > 0) && (
        <div
          className="p-2.5 px-3 mb-3 d-flex align-items-center justify-content-between gap-2 flex-wrap"
          style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '5px', fontSize: '0.84rem', color: '#92400E' }}
        >
          <div className="d-flex align-items-center gap-2">
            <IoWarningOutline size={18} color="#D97706" />
            <span>
              <strong>Stock Lifecycle Alert:</strong> {summary.expiringSoonCount} expiring within 7d • {summary.expiredCount} expired • {summary.discardedCount || 0} discarded (auto-synced).
            </span>
          </div>
        </div>
      )}

      {/* 8 Blood Group Stock Cards */}
      <div className="row g-2 mb-3">
        {BLOOD_GROUPS.map((grp) => {
          const count = summary.byGroup?.[grp] || 0;
          const active = groupFilter === grp;
          return (
            <div className="col-6 col-sm-3 col-xl" key={grp}>
              <button
                type="button"
                onClick={() => setGroupFilter(active ? 'All' : grp)}
                className="w-100 text-start p-2.5"
                style={{
                  backgroundColor: active ? '#FEF2F2' : '#FFFFFF',
                  border: active ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <span className="badge bg-danger">{grp}</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: count > 0 ? '#0F172A' : '#94A3B8' }}>
                    {count}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '4px' }}>
                  {count === 1 ? '1 Unit Ready' : `${count} Units Ready`}
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={activeTab === 'stock' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoFlaskOutline size={16} /> Blood Bags & Stock ({units.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('donors')}
          className={activeTab === 'donors' ? 'btn-primary-custom' : 'btn-secondary-custom'}
        >
          <IoPeopleOutline size={16} /> Donor History & 90-Day Deferral ({donors.length})
        </button>
      </div>

      {activeTab === 'stock' ? (
        <GlassCard>
          <div className="row g-2 align-items-center mb-3">
            <div className="col-12 col-md-4">
              <div className="d-flex gap-2">
                <input
                  type="text"
                  placeholder="Search bag #, donor, patient, doctor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-control-custom"
                />
                <button type="button" onClick={fetchData} className="btn-secondary-custom">
                  <IoSearchOutline size={16} />
                </button>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select value={componentFilter} onChange={(e) => setComponentFilter(e.target.value)} className="form-select-custom">
                <option value="All">Component: All</option>
                {COMPONENT_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="form-select-custom">
                <option value="All">Group: All</option>
                {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select-custom">
                <option value="All">Status: All</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Issued">Issued</option>
                <option value="Expired">Expired</option>
                <option value="Discarded">Discarded</option>
              </select>
            </div>
          </div>
          <DataTable columns={columns} data={units} loading={loading} emptyMessage="No blood bags in stock." />
        </GlassCard>
      ) : (
        <GlassCard>
          <div className="row g-2 align-items-center mb-3">
            <div className="col-12 col-md-6">
              <div className="d-flex gap-2">
                <input
                  type="text"
                  placeholder="Search donor by name, phone, or bag #..."
                  value={donorSearch}
                  onChange={(e) => setDonorSearch(e.target.value)}
                  className="form-control-custom"
                />
                <button type="button" onClick={fetchData} className="btn-secondary-custom">
                  <IoSearchOutline size={16} />
                </button>
              </div>
            </div>
            <div className="col-12 col-md-6 text-md-end" style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Standard blood bank safety: 90-day cooling period enforced between donations + permanent deferral on Reactive donors.
            </div>
          </div>
          <DataTable columns={donorColumns} data={donors} loading={loading} emptyMessage="No blood donors recorded yet." />
        </GlassCard>
      )}

      {/* Add Blood Unit Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Blood Bag (1 Bag = 1 Unit)" maxWidth="600px">
        <form onSubmit={handleCreate}>
          {donorCheck && !donorCheck.eligible && (
            <div
              className="p-2.5 mb-3 rounded-2"
              style={{ backgroundColor: '#FFF1F2', border: '1px solid #FECDD3', color: '#BE123C', fontSize: '0.82rem', fontWeight: 600 }}
            >
              {donorCheck.reason}
            </div>
          )}
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-custom">Donor Name *</label>
              <input type="text" required className="form-control-custom" value={form.donorName} onChange={(e) => setForm({ ...form, donorName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Donor Phone</label>
              <input
                type="tel"
                maxLength={10}
                pattern={PHONE_PATTERN}
                title={PHONE_TITLE}
                placeholder={PHONE_PLACEHOLDER}
                className="form-control-custom"
                value={form.donorPhone}
                onChange={(e) => setForm({ ...form, donorPhone: handlePhoneInput(e.target.value) })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Blood Group *</label>
              <select className="form-select-custom" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="col-md-8">
              <label className="form-label-custom">Component Type *</label>
              <select className="form-select-custom" value={form.componentType} onChange={(e) => setForm({ ...form, componentType: e.target.value })}>
                {COMPONENT_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">No. of Bags (1 unit each) *</label>
              <input type="number" required min="1" max="50" className="form-control-custom" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Volume (ml)</label>
              <input type="number" min="50" max="1000" className="form-control-custom" value={form.volumeMl} onChange={(e) => setForm({ ...form, volumeMl: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-custom">Processing Fee (₹/unit)</label>
              <input type="number" min="0" className="form-control-custom" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Donor Screening Status</label>
              <select className="form-select-custom" value={form.screeningStatus} onChange={(e) => setForm({ ...form, screeningStatus: e.target.value })}>
                {SCREENING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label-custom">Expiry Date *</label>
              <input type="date" required min={new Date().toISOString().split('T')[0]} className="form-control-custom" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" disabled={submitting} onClick={() => setIsAddOpen(false)} className="btn-secondary-custom">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary-custom">
              {submitting ? 'Saving...' : Number(form.units) > 1 ? `Create ${form.units} Bags` : 'Save Bag'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lab Screening, Cross-Match & Discard Modal */}
      <Modal
        isOpen={Boolean(screeningTarget)}
        onClose={() => setScreeningTarget(null)}
        title={`Screening & Cross-Match • ${screeningTarget?.bagNumber || ''}`}
        maxWidth="520px"
      >
        {screeningTarget && (
          <form onSubmit={(e) => handleSaveScreening(e, false)}>
            <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
              <strong>{screeningTarget.bagNumber}</strong> • <span className="badge bg-danger">{screeningTarget.bloodGroup}</span>{' '}
              {screeningTarget.componentType} • Donor: {screeningTarget.donorName}
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label-custom">Donor Screening Result</label>
                <select
                  className="form-select-custom"
                  value={screeningForm.screeningStatus}
                  onChange={(e) => setScreeningForm({ ...screeningForm, screeningStatus: e.target.value })}
                >
                  {SCREENING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label-custom">Cross-Match Verification</label>
                <select
                  className="form-select-custom"
                  value={screeningForm.crossMatchStatus}
                  onChange={(e) => setScreeningForm({ ...screeningForm, crossMatchStatus: e.target.value })}
                >
                  {CROSS_MATCH_OPTIONS.map((cm) => <option key={cm} value={cm}>{cm}</option>)}
                </select>
              </div>
              <div className="col-12">
                <label className="form-label-custom">Lab / Quality Remarks</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  placeholder="e.g. ELISA HIV/HBV/HCV negative, cross-matched safe"
                  className="form-control-custom"
                  value={screeningForm.issueNotes}
                  onChange={(e) => setScreeningForm({ ...screeningForm, issueNotes: e.target.value })}
                />
              </div>
            </div>
            {screeningForm.screeningStatus === 'Reactive / Discarded' && (
              <div className="mt-2 p-2 rounded-2" style={{ backgroundColor: '#FFF1F2', border: '1px solid #FECDD3', color: '#BE123C', fontSize: '0.78rem' }}>
                Saving as Reactive / Discarded will automatically mark this bag <strong>Discarded</strong> and block issuance.
              </div>
            )}
            <div className="d-flex justify-content-between align-items-center gap-2 mt-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveScreening(null, true)}
                className="btn btn-sm btn-outline-danger"
              >
                Discard Bag Now
              </button>
              <div className="d-flex gap-2">
                <button type="button" disabled={submitting} onClick={() => setScreeningTarget(null)} className="btn-secondary-custom">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary-custom">{submitting ? 'Saving...' : 'Save Results'}</button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Issue / Reserve Blood Bag Modal */}
      <Modal
        isOpen={Boolean(allocationTarget)}
        onClose={() => setAllocationTarget(null)}
        title={`${allocationTarget?.targetStatus === 'Issued' ? 'Issue Blood Bag to Patient' : 'Reserve Blood Bag'} • ${allocationTarget?.unit?.bagNumber || ''}`}
        maxWidth="560px"
      >
        {allocationTarget && (
          <form onSubmit={handleConfirmAllocation}>
            <div className="mb-3 p-2.5 rounded-2" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', fontSize: '0.82rem' }}>
              <div>
                <strong>Bag:</strong> {allocationTarget.unit.bagNumber} • <span className="badge bg-danger">{allocationTarget.unit.bloodGroup}</span>{' '}
                {allocationTarget.unit.componentType} ({allocationTarget.unit.units} unit)
              </div>
              <div>
                <strong>Donor:</strong> {allocationTarget.unit.donorName} ({allocationTarget.unit.screeningStatus})
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12">
                <label className="form-label-custom">
                  Patient {allocationTarget.targetStatus === 'Issued' ? '*' : '(Optional)'}
                </label>
                <SearchableSelect
                  required={allocationTarget.targetStatus === 'Issued'}
                  value={allocationForm.issuedToPatientId}
                  onChange={(e) => setAllocationForm({ ...allocationForm, issuedToPatientId: e.target.value })}
                  placeholder="Select patient"
                  options={patients.map((p) => ({ value: p.user?._id, label: `${p.user?.name}${p.user?.phone ? ` (${p.user.phone})` : ''}` })).filter((o) => o.value)}
                  getOptionValue={(o) => o.value}
                  getOptionLabel={(o) => o.label}
                  emptyText="No active patient found"
                />
              </div>

              <div className="col-12">
                <label className="form-label-custom">Requesting / Attending Doctor</label>
                <SearchableSelect
                  value={allocationForm.requestedByDoctorId}
                  onChange={(e) => setAllocationForm({ ...allocationForm, requestedByDoctorId: e.target.value })}
                  placeholder="Select doctor (optional)"
                  options={doctors.map((d) => ({ value: d.user?._id, label: d.user?.name || d.name })).filter((o) => o.value)}
                  getOptionValue={(o) => o.value}
                  getOptionLabel={(o) => o.label}
                  emptyText="No doctor found"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label-custom">Cross-Match Verification</label>
                <select
                  className="form-select-custom"
                  value={allocationForm.crossMatchStatus}
                  onChange={(e) => setAllocationForm({ ...allocationForm, crossMatchStatus: e.target.value })}
                >
                  {CROSS_MATCH_OPTIONS.map((cm) => <option key={cm} value={cm}>{cm}</option>)}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label-custom">Processing Fee (₹/unit)</label>
                <input
                  type="number"
                  min="0"
                  className="form-control-custom"
                  value={allocationForm.price}
                  onChange={(e) => setAllocationForm({ ...allocationForm, price: e.target.value })}
                />
              </div>

              <div className="col-12">
                <label className="form-label-custom">Ward / OT / Clinical Notes</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  placeholder="e.g. Issued for OT-1 surgery / IPD Bed CARD-A-ICU-01"
                  className="form-control-custom"
                  value={allocationForm.issueNotes}
                  onChange={(e) => setAllocationForm({ ...allocationForm, issueNotes: e.target.value })}
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" disabled={submitting} onClick={() => setAllocationTarget(null)} className="btn-secondary-custom">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary-custom">
                {submitting ? 'Saving...' : allocationTarget.targetStatus === 'Issued' ? 'Confirm Issue & Bill' : 'Confirm Reserve'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Blood Bag Details Modal */}
      <Modal
        isOpen={Boolean(viewingUnit)}
        onClose={() => setViewingUnit(null)}
        title={`Blood Bag Details: ${viewingUnit?.bagNumber || ''}`}
        maxWidth="540px"
      >
        {viewingUnit && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 p-3 rounded-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Blood Group & Component</div>
                <div><span className="badge bg-danger me-1">{viewingUnit.bloodGroup}</span><strong>{viewingUnit.componentType}</strong></div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <StatusBadge status={viewingUnit.status} />
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Donor</div>
                <div style={{ fontWeight: 700 }}>{viewingUnit.donorName}</div>
                {viewingUnit.donorPhone && <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{viewingUnit.donorPhone}</div>}
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Screening & Volume</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.screeningStatus} • {viewingUnit.volumeMl || 350} ml</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Recipient Patient</div>
                <div style={{ fontWeight: 700 }}>{viewingUnit.issuedToPatientName || viewingUnit.issuedToPatient?.name || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Requesting Doctor</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.requestedByDoctorName || viewingUnit.requestedByDoctor?.name || '—'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Cross-Match</div>
                <div style={{ fontWeight: 600 }}>{viewingUnit.crossMatchStatus || 'Not Done'}</div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Processing Fee</div>
                <div style={{ fontWeight: 800, color: '#0F766E' }}>₹{Number(viewingUnit.price ?? 1500).toLocaleString('en-IN')}/unit</div>
              </div>
            </div>
            {viewingUnit.issueNotes && (
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Allocation / Issue Notes</div>
                <div className="p-2 rounded-2 mt-1" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>{viewingUnit.issueNotes}</div>
              </div>
            )}
            <div className="d-flex justify-content-end">
              <button type="button" className="btn-secondary-custom" onClick={() => setViewingUnit(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Blood Bag"
        message={`Remove blood bag ${deleteTarget?.bagNumber || ''} (${deleteTarget?.bloodGroup || ''}) from stock?`}
        confirmText="Remove"
        type="danger"
        loading={submitting}
      />
    </div>
  );
};

export default BloodBankManagement;
