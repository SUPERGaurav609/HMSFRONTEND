import React, { useState, useEffect } from 'react';
import { radiologyService } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/common/PageHeader';
import GlassCard from '../../components/common/GlassCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

const RadiologyCatalog = () => {
  const { toast } = useToast();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    radiologyService
      .getTests({ activeOnly: 'true' })
      .then((res) => setTests(res.data?.tests || []))
      .catch(() => toast.error('Failed to load radiology scan catalog.'))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { header: 'Scan Code', render: (t) => <strong style={{ fontFamily: 'monospace' }}>{t.scanCode}</strong> },
    { header: 'Scan Name', render: (t) => <strong>{t.scanName}</strong> },
    { header: 'Modality', render: (t) => <span className="badge bg-info text-dark">{t.modality}</span> },
    { header: 'Body Part', render: (t) => <span>{t.bodyPart || '—'}</span> },
    { header: 'Fixed Fee', render: (t) => <strong style={{ color: '#0F766E' }}>₹{Number(t.price || 0).toLocaleString('en-IN')}</strong> },
    { header: 'TAT', render: (t) => <span>{t.turnaroundHours || 6}h</span> },
    { header: 'Status', render: (t) => <StatusBadge status={t.isActive !== false ? 'active' : 'inactive'} /> }
  ];

  return (
    <div>
      <PageHeader
        title="Hospital Scan Price Catalog"
        subtitle="Standard radiology studies, modalities, turnaround hours, and fixed fees configured by hospital admin"
      />
      <GlassCard>
        <DataTable columns={columns} data={tests} loading={loading} emptyMessage="No active radiology scans configured yet." />
      </GlassCard>
    </div>
  );
};

export default RadiologyCatalog;
