import React from 'react';

/**
 * Reusable shimmer skeleton building block.
 */
export const Skeleton = ({
  width = '100%',
  height = 16,
  borderRadius = '5px',
  className = '',
  style = {}
}) => (
  <span
    aria-hidden="true"
    className={`skeleton-shimmer ${className}`}
    style={{
      width,
      height: typeof height === 'number' ? `${height}px` : height,
      borderRadius,
      ...style
    }}
  />
);

/**
 * Full-page / Dashboard skeleton layout (Header + KPI cards + Charts + Table block).
 */
export const PageSkeleton = ({ label }) => (
  <div className="p-2 p-sm-3 w-100" aria-busy="true" aria-label={label || 'Loading'}>
    {/* Header skeleton */}
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div style={{ flex: '1 1 260px', maxWidth: 420 }}>
        <Skeleton width="68%" height={26} className="mb-2" />
        <Skeleton width="92%" height={14} />
      </div>
      <div className="d-flex gap-2">
        <Skeleton width={130} height={38} />
        <Skeleton width={130} height={38} />
      </div>
    </div>

    {/* Stat cards skeleton */}
    <div className="row g-3 mb-4">
      {[0, 1, 2, 3].map((idx) => (
        <div className="col-12 col-sm-6 col-xl-3" key={idx}>
          <div className="bg-white border border-slate-200 p-3 p-sm-4" style={{ borderRadius: '5px' }}>
            <div className="d-flex justify-content-between align-items-start mb-3">
              <Skeleton width="52%" height={14} />
              <Skeleton width={36} height={36} />
            </div>
            <Skeleton width="42%" height={28} className="mb-2" />
            <Skeleton width="68%" height={12} />
          </div>
        </div>
      ))}
    </div>

    {/* Content / Chart panels skeleton */}
    <div className="row g-3 mb-4">
      <div className="col-12 col-lg-8">
        <div className="bg-white border border-slate-200 p-4" style={{ borderRadius: '5px' }}>
          <Skeleton width="35%" height={18} className="mb-3" />
          <Skeleton width="100%" height={210} />
        </div>
      </div>
      <div className="col-12 col-lg-4">
        <div className="bg-white border border-slate-200 p-4" style={{ borderRadius: '5px' }}>
          <Skeleton width="48%" height={18} className="mb-3" />
          <Skeleton width="100%" height={210} />
        </div>
      </div>
    </div>

    {/* Table block skeleton */}
    <div className="bg-white border border-slate-200 p-4" style={{ borderRadius: '5px' }}>
      <Skeleton width="28%" height={18} className="mb-3" />
      {[0, 1, 2, 3].map((row) => (
        <div className="d-flex align-items-center gap-3 py-2" key={row}>
          <Skeleton width={34} height={34} borderRadius="50%" />
          <Skeleton width="24%" height={14} />
          <Skeleton width="22%" height={14} />
          <Skeleton width="18%" height={14} />
          <Skeleton width="14%" height={24} className="ms-auto" />
        </div>
      ))}
    </div>
  </div>
);

/**
 * Profile settings skeleton layout (Avatar card + Info & Password cards).
 */
export const ProfileSkeleton = () => (
  <div className="w-100" aria-busy="true" aria-label="Loading profile">
    <div className="mb-4">
      <Skeleton width={280} height={26} className="mb-2" />
      <Skeleton width={420} height={14} style={{ maxWidth: '100%' }} />
    </div>
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="bg-white border border-slate-200 p-4 text-center" style={{ borderRadius: '5px' }}>
          <Skeleton width={104} height={104} borderRadius="50%" className="mx-auto mb-3" />
          <Skeleton width="55%" height={20} className="mx-auto mb-2" />
          <Skeleton width="70%" height={14} className="mx-auto mb-3" />
          <Skeleton width="100%" height={90} />
        </div>
      </div>
      <div className="col-12 col-lg-8">
        <div className="bg-white border border-slate-200 p-4 mb-4" style={{ borderRadius: '5px' }}>
          <Skeleton width="38%" height={20} className="mb-3" />
          <div className="row g-3">
            {[0, 1, 2, 3].map((i) => (
              <div className="col-12 col-md-6" key={i}>
                <Skeleton width="40%" height={13} className="mb-2" />
                <Skeleton width="100%" height={40} />
              </div>
            ))}
          </div>
          <div className="d-flex justify-content-end mt-3">
            <Skeleton width={165} height={38} />
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4" style={{ borderRadius: '5px' }}>
          <Skeleton width="34%" height={20} className="mb-3" />
          <div className="row g-3">
            {[0, 1, 2].map((i) => (
              <div className="col-12 col-md-4" key={i}>
                <Skeleton width="55%" height={13} className="mb-2" />
                <Skeleton width="100%" height={40} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

/**
 * Table row skeleton for DataTable tbody loading states.
 */
export const TableRowsSkeleton = ({ columnsCount = 5, rows = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <tr key={rIdx} style={{ borderBottom: '1px solid #EDF2F7', backgroundColor: '#FFFFFF' }}>
        {Array.from({ length: Math.max(1, columnsCount) }).map((__, cIdx) => (
          <td key={cIdx} style={{ padding: '0.95rem 1.15rem' }}>
            {cIdx === 0 ? (
              <div className="d-flex align-items-center gap-2">
                <Skeleton width={34} height={34} borderRadius="50%" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 90 }}>
                  <Skeleton width="78%" height={14} className="mb-1" />
                  <Skeleton width="55%" height={11} />
                </div>
              </div>
            ) : cIdx === columnsCount - 1 ? (
              <div className="d-flex justify-content-end gap-1">
                <Skeleton width={68} height={26} />
                <Skeleton width={30} height={26} />
              </div>
            ) : (
              <Skeleton width={`${65 + ((rIdx + cIdx) % 3) * 12}%`} height={14} />
            )}
          </td>
        ))}
      </tr>
    ))}
  </>
);

/**
 * Grid cards skeleton for Doctor / Patient / Staff card directories.
 */
export const CardsGridSkeleton = ({ count = 6, colClass = 'col-12 col-md-6 col-xl-4' }) => (
  <div className="row g-3 w-100" aria-busy="true" aria-label="Loading items">
    {Array.from({ length: count }).map((_, idx) => (
      <div className={colClass} key={idx}>
        <div className="bg-white border border-slate-200 p-4" style={{ borderRadius: '5px' }}>
          <div className="d-flex align-items-center gap-3 mb-3">
            <Skeleton width={48} height={48} borderRadius="50%" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <Skeleton width="70%" height={16} className="mb-2" />
              <Skeleton width="48%" height={12} />
            </div>
          </div>
          <Skeleton width="90%" height={13} className="mb-2" />
          <Skeleton width="65%" height={13} className="mb-3" />
          <div className="d-flex gap-2">
            <Skeleton width="50%" height={34} />
            <Skeleton width="50%" height={34} />
          </div>
        </div>
      </div>
    ))}
  </div>
);

/**
 * Compact inline list/modal skeleton loader.
 */
export const InlineListSkeleton = ({ rows = 4 }) => (
  <div className="py-2 w-100" aria-busy="true" aria-label="Loading content">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="d-flex align-items-center gap-3 py-2.5 px-2"
        style={{ borderBottom: idx < rows - 1 ? '1px solid #F1F5F9' : 'none' }}
      >
        <Skeleton width={32} height={32} borderRadius="50%" style={{ flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <Skeleton width={`${55 + (idx % 3) * 14}%`} height={14} className="mb-1" />
          <Skeleton width="40%" height={11} />
        </div>
        <Skeleton width={72} height={24} />
      </div>
    ))}
  </div>
);

export default Skeleton;
