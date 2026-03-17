'use client';

import tokens, { components } from '@/lib/design-tokens';

/**
 * Standardized Button Component
 * Uses design tokens for consistent styling across the app
 */
export default function Button({
    children,
    variant = 'primary',
    size = 'md',
    icon,
    iconPosition = 'left',
    fullWidth = false,
    disabled = false,
    loading = false,
    onClick,
    type = 'button',
    className = '',
    ...props
}) {
    const variants = {
        primary: components.button.primary,
        secondary: components.button.secondary,
        ghost: components.button.ghost,
        danger: {
            ...components.button.primary,
            background: tokens.colors.error[500],
            hover: { background: tokens.colors.error[600], boxShadow: tokens.shadows.md }
        },
        success: {
            ...components.button.primary,
            background: tokens.colors.success[500],
            hover: { background: tokens.colors.success[600], boxShadow: tokens.shadows.md }
        }
    };

    const sizes = {
        sm: {
            padding: `${tokens.spacing[1]} ${tokens.spacing[3]}`,
            fontSize: tokens.typography.fontSize.sm,
        },
        md: {
            padding: `${tokens.spacing[2]} ${tokens.spacing[4]}`,
            fontSize: tokens.typography.fontSize.base,
        },
        lg: {
            padding: `${tokens.spacing[3]} ${tokens.spacing[6]}`,
            fontSize: tokens.typography.fontSize.lg,
        }
    };

    const variantStyle = variants[variant] || {};
    const sizeStyle = sizes[size] || {};

    const baseStyle = {
        ...variantStyle,
        ...sizeStyle,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tokens.spacing[2],
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.6 : 1,
        width: fullWidth ? '100%' : 'auto',
        outline: 'none',
        userSelect: 'none',
    };

    const handleClick = (e) => {
        if (!disabled && !loading && onClick) {
            onClick(e);
        }
    };

    return (
        <button
            type={type}
            onClick={handleClick}
            disabled={disabled || loading}
            className={className}
            style={baseStyle}
            onMouseEnter={(e) => {
                if (!disabled && !loading && variantStyle && variantStyle.hover) {
                    Object.assign(e.currentTarget.style, variantStyle.hover);
                }
            }}
            onMouseLeave={(e) => {
                if (!disabled && !loading && variantStyle) {
                    if (variantStyle.background) e.currentTarget.style.background = variantStyle.background;
                    if (variantStyle.boxShadow) e.currentTarget.style.boxShadow = variantStyle.boxShadow;
                    else e.currentTarget.style.boxShadow = 'none';
                }
            }}
            {...props}
        >
            {loading && (
                <i className="fa-solid fa-spinner fa-spin"></i>
            )}
            {!loading && icon && iconPosition === 'left' && (
                <i className={icon}></i>
            )}
            {children}
            {!loading && icon && iconPosition === 'right' && (
                <i className={icon}></i>
            )}
        </button>
    );
}
