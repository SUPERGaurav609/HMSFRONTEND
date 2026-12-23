import React from 'react';
import {
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoPlaySkipBackOutline,
  IoPlaySkipForwardOutline
} from 'react-icons/io5';
import { TableRowsSkeleton } from './SkeletonLoader';

/**
 * Chakra UI themed high-performance DataTable with responsive horizontal scroll,
 * single-line whitespace preservation, column alignment, and integrated pagination controls.
 */
const DataTable = ({
  columns = [],
  data = [],
  keyField = '_id',
  emptyMessage = 'No records found matching criteria.',
  loading = false,
  page = 1,
  limit = 10,
  total = 0,
  onPageChange = null,
  variant = 'simple', // 'simple' | 'striped'
  size = 'md'
}) => {
  const totalPages = Math.max(1, Math.ceil((total || (data ? data.length : 0)) / (limit || 10)));
  const currentCount = data ? data.length : 0;
  const startItem = total > 0 ? (page - 1) * limit + 1 : currentCount > 0 ? 1 : 0;
  const endItem = total > 0 ? Math.min(page * limit, total) : currentCount;

  // Pagination buttons generation (max 5 visible pages)
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div
      className="chakra-table-wrapper"
      style={{
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        overflow: 'hidden'
      }}
    >
      {/* Table Container with Horizontal Scroll */}
      <div
        className="chakra-table-container"
        style={{
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <table
          className="chakra-table"
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left',
            fontSize: size === 'sm' ? '0.8rem' : '0.86rem',
            whiteSpace: 'nowrap'
          }}
        >
          {/* Chakra UI Thead */}
          <thead
            style={{
              backgroundColor: '#F8FAFC',
              borderBottom: '2px solid #E2E8F0'
            }}
          >
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '0.85rem 1.15rem',
                    color: '#475569',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    textAlign: col.align || 'left',
                    ...col.style
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          {/* Chakra UI Tbody */}
          <tbody>
            {loading ? (
              <TableRowsSkeleton columnsCount={columns.length || 5} rows={6} />
            ) : !data || data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '3.5rem 1rem', textAlign: 'center' }}>
                  <div style={{ color: '#64748B', fontSize: '0.88rem', fontWeight: 500 }}>
                    {emptyMessage}
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => {
                const isStriped = variant === 'striped' && rowIdx % 2 === 1;
                return (
                  <tr
                    key={row[keyField] || rowIdx}
                    style={{
                      borderBottom: '1px solid #EDF2F7',
                      backgroundColor: isStriped ? '#F8FAFC' : '#FFFFFF',
                      transition: 'background-color 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#F1F5F9';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = isStriped ? '#F8FAFC' : '#FFFFFF';
                    }}
                  >
                    {columns.map((col, colIdx) => (
                      <td
                        key={colIdx}
                        style={{
                          padding: '0.9rem 1.15rem',
                          color: '#1E293B',
                          textAlign: col.align || 'left',
                          verticalAlign: 'middle',
                          ...col.cellStyle
                        }}
                      >
                        {col.render ? col.render(row) : row[col.accessor]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Chakra UI Style Pagination Footer */}
      {(total > 0 || onPageChange) && (
        <div
          className="chakra-pagination-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.85rem 1.25rem',
            backgroundColor: '#FAFAFA',
            borderTop: '1px solid #E2E8F0',
            fontSize: '0.82rem',
            color: '#64748B'
          }}
        >
          {/* Counter info */}
          <div style={{ fontWeight: 500 }}>
            Showing{' '}
            <strong style={{ color: '#0F172A', fontWeight: 700 }}>{startItem}</strong> to{' '}
            <strong style={{ color: '#0F172A', fontWeight: 700 }}>{endItem}</strong> of{' '}
            <strong style={{ color: '#0F172A', fontWeight: 700 }}>{total || currentCount}</strong> entries
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && onPageChange && (
            <div className="d-flex align-items-center gap-1">
              {/* First Page */}
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(1)}
                className="chakra-page-btn"
                style={{
                  minWidth: '32px',
                  height: '32px',
                  padding: '0 6px',
                  borderRadius: '6px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: page <= 1 ? '#F8FAFC' : '#FFFFFF',
                  color: page <= 1 ? '#94A3B8' : '#334155',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  transition: 'all 0.15s ease'
                }}
                title="First Page"
              >
                <IoPlaySkipBackOutline size={13} />
              </button>

              {/* Previous Page */}
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="chakra-page-btn"
                style={{
                  minWidth: '32px',
                  height: '32px',
                  padding: '0 6px',
                  borderRadius: '6px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: page <= 1 ? '#F8FAFC' : '#FFFFFF',
                  color: page <= 1 ? '#94A3B8' : '#334155',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  transition: 'all 0.15s ease'
                }}
                title="Previous Page"
              >
                <IoChevronBackOutline size={14} />
              </button>

              {/* Numbered Page Buttons */}
              {getPageNumbers().map((p) => {
                const isActive = p === page;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onPageChange(p)}
                    className="chakra-page-btn"
                    style={{
                      minWidth: '32px',
                      height: '32px',
                      padding: '0 8px',
                      borderRadius: '6px',
                      border: isActive ? '1px solid #0D9488' : '1px solid #E2E8F0',
                      backgroundColor: isActive ? '#0D9488' : '#FFFFFF',
                      color: isActive ? '#FFFFFF' : '#334155',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.82rem',
                      boxShadow: isActive ? '0 1px 3px rgba(13, 148, 136, 0.3)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {p}
                  </button>
                );
              })}

              {/* Next Page */}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="chakra-page-btn"
                style={{
                  minWidth: '32px',
                  height: '32px',
                  padding: '0 6px',
                  borderRadius: '6px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: page >= totalPages ? '#F8FAFC' : '#FFFFFF',
                  color: page >= totalPages ? '#94A3B8' : '#334155',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  transition: 'all 0.15s ease'
                }}
                title="Next Page"
              >
                <IoChevronForwardOutline size={14} />
              </button>

              {/* Last Page */}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(totalPages)}
                className="chakra-page-btn"
                style={{
                  minWidth: '32px',
                  height: '32px',
                  padding: '0 6px',
                  borderRadius: '6px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: page >= totalPages ? '#F8FAFC' : '#FFFFFF',
                  color: page >= totalPages ? '#94A3B8' : '#334155',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  transition: 'all 0.15s ease'
                }}
                title="Last Page"
              >
                <IoPlaySkipForwardOutline size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DataTable;
