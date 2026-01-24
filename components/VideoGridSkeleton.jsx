import Skeleton from '@mui/material/Skeleton';

/**
 * Skeleton UI for loading state
 */
export function VideoGridSkeleton({ count = 12 }) {
  return (
    <div className="grid-videos">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            borderRadius: '12px',
            overflow: 'hidden',
            background: '#fff',
            border: '1px solid #e5e7eb'
          }}
        >
          <Skeleton variant="rectangular" height={180} />
          <div style={{ padding: '12px' }}>
            <Skeleton variant="text" height={24} />
            <Skeleton variant="text" height={20} width="80%" />
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <Skeleton variant="rounded" height={24} width={70} />
              <Skeleton variant="rounded" height={24} width={90} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}