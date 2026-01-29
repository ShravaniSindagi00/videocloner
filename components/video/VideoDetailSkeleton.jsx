import Skeleton from '@mui/material/Skeleton';
import Layout from '@/components/Layout';

export default function VideoDetailSkeleton() {
  return (
    <div className="view-container" style={{ padding: '32px' }}>
      {/* Header Skeleton */}
      <div style={{ marginBottom: '32px' }}>
        <Skeleton variant="text" height={40} width="60%" sx={{ mb: 1 }} animation="wave" />
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Skeleton variant="text" width={100} animation="wave" />
          <Skeleton variant="circular" width={20} height={20} animation="wave" />
          <Skeleton variant="text" width={60} animation="wave" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 mt-6">
        {/* Player Skeleton */}
        <div style={{ width: '100%', aspectRatio: '16/9', borderRadius: '12px', overflow: 'hidden' }}>
          <Skeleton variant="rectangular" width="100%" height="100%" animation="wave" />
        </div>

        <div className="flex flex-col gap-8">
          {/* Nav Skeleton */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <Skeleton variant="rounded" width={80} height={32} animation="wave" />
            <Skeleton variant="rounded" width={80} height={32} animation="wave" />
            <Skeleton variant="rounded" width={80} height={32} animation="wave" />
          </div>

          {/* Stats/Actions Skeleton */}
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
            <Skeleton variant="text" height={32} width="40%" sx={{ mb: 2 }} animation="wave" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton variant="rounded" height={60} animation="wave" />
              <Skeleton variant="rounded" height={60} animation="wave" />
              <Skeleton variant="rounded" height={60} animation="wave" />
              <Skeleton variant="rounded" height={60} animation="wave" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
