'use client';

/**
 * Skeleton Component
 * Loading placeholders for async content
 */
export default function Skeleton({
    variant = 'text',
    width,
    height,
    count = 1,
    className = '',
}) {
    const variants = {
        text: { height: '16px', borderRadius: '4px' },
        title: { height: '24px', borderRadius: '6px' },
        avatar: { height: '48px', width: '48px', borderRadius: '50%' },
        thumbnail: { height: '180px', borderRadius: '8px' },
        card: { height: '200px', borderRadius: '12px' },
        button: { height: '40px', width: '120px', borderRadius: '8px' },
    };

    const v = variants[variant];

    const baseStyle = {
        background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite ease-in-out',
        height: height || v.height,
        width: width || v.width || '100%',
        borderRadius: v.borderRadius,
    };

    const items = Array.from({ length: count }, (_, i) => (
        <div
            key={i}
            className={className}
            style={{
                ...baseStyle,
                marginBottom: count > 1 && i < count - 1 ? '8px' : 0,
            }}
        />
    ));

    return (
        <>
            <style jsx global>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
            {count === 1 ? items[0] : items}
        </>
    );
}

/**
 * SkeletonCard - Pre-composed skeleton for video cards
 */
export function SkeletonCard() {
    return (
        <div style={{
            background: 'white',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
        }}>
            <Skeleton variant="thumbnail" />
            <div style={{ padding: '16px' }}>
                <Skeleton variant="title" width="90%" />
                <div style={{ marginTop: '8px' }}>
                    <Skeleton variant="text" width="60%" />
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <Skeleton variant="button" width="60px" height="24px" />
                    <Skeleton variant="button" width="60px" height="24px" />
                </div>
            </div>
        </div>
    );
}
