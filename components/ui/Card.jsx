'use client';

import tokens, { components } from '@/lib/design-tokens';

/**
 * Standardized Card Component
 */
export default function Card({
    children,
    hoverable = false,
    padding = 'default',
    onClick,
    className = '',
    ...props
}) {
    const paddingValues = {
        none: '0',
        sm: tokens.spacing[4],
        default: tokens.spacing[6],
        lg: tokens.spacing[8],
    };

    const baseStyle = {
        ...components.card.base,
        padding: paddingValues[padding],
        cursor: onClick ? 'pointer' : 'default',
    };

    return (
        <div
            onClick={onClick}
            className={className}
            style={baseStyle}
            onMouseEnter={(e) => {
                if (hoverable || onClick) {
                    e.currentTarget.style.boxShadow = components.card.base.hover.boxShadow;
                    e.currentTarget.style.transform = components.card.base.hover.transform;
                }
            }}
            onMouseLeave={(e) => {
                if (hoverable || onClick) {
                    e.currentTarget.style.boxShadow = components.card.base.boxShadow;
                    e.currentTarget.style.transform = 'none';
                }
            }}
            {...props}
        >
            {children}
        </div>
    );
}
