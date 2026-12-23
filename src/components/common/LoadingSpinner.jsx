import React from 'react';
import { PageSkeleton, InlineListSkeleton } from './SkeletonLoader';

/**
 * Standardized Skeleton-based Loading wrapper (replaces spinner across all panels).
 */
const LoadingSpinner = ({ text = 'Loading clinical data...', fullPage = false }) => {
  if (fullPage) {
    return (
      <div style={{ minHeight: '75vh', width: '100%' }}>
        <PageSkeleton label={text} />
      </div>
    );
  }

  return (
    <div className="p-3 w-100">
      <InlineListSkeleton rows={4} />
    </div>
  );
};

export default LoadingSpinner;
