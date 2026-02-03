'use client';

import Skeleton from '../ui/Skeleton';

export default function AnalysisSkeleton() {
    return (
        <div className="flex flex-col gap-6 w-full">
            {/* Overall Score Card Skeleton */}
            <div style={{
                background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
                borderRadius: '16px',
                padding: '32px',
                position: 'relative',
                overflow: 'hidden',
                minHeight: '180px'
            }}>
                <Skeleton variant="text" width="100px" height="14px" />
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '16px 0' }}>
                    <Skeleton variant="text" width="60px" height="56px" />
                    <Skeleton variant="text" width="40px" height="24px" />
                </div>
                <Skeleton variant="text" width="80%" height="15px" count={2} />
                
                <div style={{
                    marginTop: '20px',
                    fontSize: '13px',
                    color: '#4b5563',
                    background: 'rgba(255,255,255,0.5)',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <i className="fa-solid fa-clock-rotate-left fa-spin" style={{ color: '#6366f1' }}></i>
                    Deep AI analysis in progress. This typically takes 60-120 seconds...
                </div>
                
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    width: '64px',
                    height: '64px',
                    background: 'rgba(255,255,255,0.4)',
                    borderRadius: '50%',
                }} />
            </div>

            {/* Hook Analysis Skeleton */}
            <SkeletonSection title="Hook Analysis" />

            {/* Structure Analysis Skeleton */}
            <SkeletonSection title="Structure Analysis" />

            {/* Style Analysis Skeleton */}
            <SkeletonSection title="Style Analysis" />
        </div>
    );
}

function SkeletonSection({ title }) {
    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '16px',
            overflow: 'hidden'
        }}>
            <div style={{
                padding: '20px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f9fafb'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '24px', height: '24px', background: '#e5e7eb', borderRadius: '4px' }} />
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>{title}</div>
                </div>
                <Skeleton variant="text" width="50px" height="24px" />
            </div>
            <div style={{ padding: '24px', borderTop: '1px solid #f3f4f6' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <Skeleton variant="text" width="40%" height="12px" />
                    <Skeleton variant="text" width="90%" height="16px" count={2} />
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <Skeleton variant="button" width="80px" height="24px" />
                        <Skeleton variant="button" width="80px" height="24px" />
                    </div>
                </div>
            </div>
        </div>
    );
}
