import React, { useEffect, useState } from 'react';
import { labService } from '../../services/api';

const LAB_CATEGORIES = [
  'Biochemistry',
  'Hematology',
  'Microbiology',
  'Immunology',
  'Endocrinology',
  'Pathology'
];

const LabScopeSelector = ({
  selectedCategories = [],
  selectedTestIds = [],
  onChangeCategories,
  onChangeTestIds,
  testsList = null
}) => {
  const [tests, setTests] = useState(Array.isArray(testsList) ? testsList : []);
  const [loadingTests, setLoadingTests] = useState(false);

  useEffect(() => {
    if (Array.isArray(testsList)) {
      setTests(testsList);
      return;
    }
    let mounted = true;
    setLoadingTests(true);
    labService
      .getTests({ activeOnly: 'false' })
      .then((res) => {
        if (mounted) setTests(res.data?.tests || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingTests(false);
      });
    return () => {
      mounted = false;
    };
  }, [testsList]);

  const normalizedTestIds = (selectedTestIds || []).map((t) => (typeof t === 'object' ? t._id : t));

  const toggleCategory = (cat) => {
    const exists = selectedCategories.includes(cat);
    const updated = exists
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    onChangeCategories?.(updated);
  };

  const toggleAllCategories = () => {
    if (selectedCategories.length === LAB_CATEGORIES.length) {
      onChangeCategories?.([]);
    } else {
      onChangeCategories?.([...LAB_CATEGORIES]);
    }
  };

  const toggleTest = (testId) => {
    const exists = normalizedTestIds.includes(testId);
    const updated = exists
      ? normalizedTestIds.filter((id) => id !== testId)
      : [...normalizedTestIds, testId];
    onChangeTestIds?.(updated);
  };

  const totalSelected = selectedCategories.length + normalizedTestIds.length;

  return (
    <div
      className="p-3 rounded"
      style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A' }}
    >
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div>
          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#92400E' }}>
            Assigned Lab Categories & Diagnostic Tests <span style={{ color: '#EF4444' }}>*</span>
          </div>
          <div style={{ fontSize: '0.74rem', color: '#78350F' }}>
            Doctors ordering these categories or tests will be able to route requests directly to this specialist.
          </div>
        </div>
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '0.2rem 0.55rem',
            borderRadius: '999px',
            backgroundColor: totalSelected > 0 ? '#DCFCE7' : '#FEE2E2',
            color: totalSelected > 0 ? '#15803D' : '#B91C1C',
            whiteSpace: 'nowrap'
          }}
        >
          {selectedCategories.length} Categories • {normalizedTestIds.length} Tests
        </span>
      </div>

      {/* Categories multi-select pills */}
      <div className="mb-3">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>
            1. Diagnostic Categories (Optional if specific tests selected)
          </span>
          <button
            type="button"
            onClick={toggleAllCategories}
            className="btn btn-sm btn-link p-0 text-decoration-none"
            style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0284C7' }}
          >
            {selectedCategories.length === LAB_CATEGORIES.length ? 'Clear All' : 'Select All Categories'}
          </button>
        </div>
        <div className="d-flex flex-wrap gap-1.5">
          {LAB_CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                className="btn btn-sm"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 650,
                  borderRadius: '8px',
                  padding: '0.24rem 0.65rem',
                  backgroundColor: active ? '#D97706' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#334155',
                  border: active ? '1px solid #B45309' : '1px solid #CBD5E1'
                }}
              >
                {active ? '✓ ' : '+ '}
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Specific catalog tests */}
      <div>
        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
          2. Specific Tests from Hospital Catalog ({tests.length})
        </div>
        {loadingTests ? (
          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Loading hospital lab test catalog...</div>
        ) : tests.length === 0 ? (
          <div
            className="p-2 rounded"
            style={{ fontSize: '0.76rem', backgroundColor: '#FFFFFF', border: '1px dashed #CBD5E1', color: '#64748B' }}
          >
            No tests in catalog yet. You can select categories above or add tests in Laboratory Suite.
          </div>
        ) : (
          <div
            className="p-2 rounded"
            style={{
              maxHeight: '150px',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '0.35rem'
            }}
          >
            {tests.map((test) => {
              const checked = normalizedTestIds.includes(test._id);
              return (
                <label
                  key={test._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontSize: '0.78rem',
                    padding: '0.3rem 0.45rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    backgroundColor: checked ? '#F0FDF4' : '#F8FAFC',
                    border: checked ? '1px solid #86EFAC' : '1px solid #E2E8F0'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTest(test._id)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {test.testName}{' '}
                    <span style={{ color: '#64748B', fontWeight: 500 }}>
                      ({test.testCode} • {test.category})
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LabScopeSelector;
