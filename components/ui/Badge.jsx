'use client';

/**
 * Badge Component
 * Status pills with semantic colors
 */
export default function Badge({
    children,
    variant = 'default',
    size = 'md',
    icon,
    dot = false,
}) {
    const variants = {
        default: { bg: '#f3f4f6', color: '#374151', dotColor: '#6b7280' },
        primary: { bg: '#eff6ff', color: '#2563eb', dotColor: '#2563eb' },
        success: { bg: '#f0fdf4', color: '#16a34a', dotColor: '#22c55e' },
        warning: { bg: '#fffbeb', color: '#d97706', dotColor: '#f59e0b' },
        error: { bg: '#fef2f2', color: '#dc2626', dotColor: '#ef4444' },
        info: { bg: '#f0f9ff', color: '#0284c7', dotColor: '#06b6d4' },
        purple: { bg: '#faf5ff', color: '#7c3aed', dotColor: '#8b5cf6' },
    };

    const sizes = {
        sm: { padding: '2px 8px', fontSize: '11px', gap: '4px', dotSize: '6px' },
        md: { padding: '4px 10px', fontSize: '12px', gap: '6px', dotSize: '8px' },
        lg: { padding: '6px 14px', fontSize: '13px', gap: '8px', dotSize: '10px' },
    };

    const v = variants[variant];
    const s = sizes[size];

    return (
        <span
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: s.gap,
                padding: s.padding,
                fontSize: s.fontSize,
                fontWeight: '600',
                borderRadius: '9999px',
                background: v.bg,
                color: v.color,
                lineHeight: 1,
            }}
        >
            {dot && (
                <span
                    style={{
                        width: s.dotSize,
                        height: s.dotSize,
                        borderRadius: '50%',
                        background: v.dotColor,
                        flexShrink: 0,
                    }}
                />
            )}
            {icon && <i className={icon} style={{ fontSize: s.fontSize }} />}
            {children}
        </span>
    );
}
