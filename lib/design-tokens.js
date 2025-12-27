/**
 * Design System Tokens
 * Central source of truth for all design values
 */

export const tokens = {
    // Colors
    colors: {
        // Primary palette
        primary: {
            50: '#eff6ff',
            100: '#dbeafe',
            500: '#2563eb',
            600: '#1d4ed8',
            700: '#1e40af',
        },

        // Secondary/Success
        success: {
            50: '#f0fdf4',
            100: '#dcfce7',
            500: '#10b981',
            600: '#059669',
            700: '#047857',
        },

        // Warning
        warning: {
            50: '#fffbeb',
            100: '#fef3c7',
            500: '#f59e0b',
            600: '#d97706',
            700: '#b45309',
        },

        // Error/Danger
        error: {
            50: '#fef2f2',
            100: '#fee2e2',
            500: '#ef4444',
            600: '#dc2626',
            700: '#b91c1c',
        },

        // Purple/Accent
        purple: {
            50: '#faf5ff',
            100: '#f3e8ff',
            500: '#8b5cf6',
            600: '#7c3aed',
            700: '#6d28d9',
        },

        // Neutrals
        gray: {
            50: '#f9fafb',
            100: '#f3f4f6',
            200: '#e5e7eb',
            300: '#d1d5db',
            400: '#9ca3af',
            500: '#6b7280',
            600: '#4b5563',
            700: '#374151',
            800: '#1f2937',
            900: '#111827',
        },

        // Semantic colors
        background: '#ffffff',
        surface: '#f9fafb',
        text: {
            primary: '#111827',
            secondary: '#6b7280',
            tertiary: '#9ca3af',
            inverse: '#ffffff',
        },

        // Platform colors
        platforms: {
            youtube: '#dc2626',
            instagram: '#db2777',
            tiktok: '#000000',
        }
    },

    // Spacing scale (4px base)
    spacing: {
        0: '0',
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        5: '20px',
        6: '24px',
        8: '32px',
        10: '40px',
        12: '48px',
        16: '64px',
        20: '80px',
    },

    // Border radius
    borderRadius: {
        none: '0',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        full: '9999px',
    },

    // Shadows
    shadows: {
        none: 'none',
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
    },

    // Typography
    typography: {
        fontFamily: {
            sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
        },

        fontSize: {
            xs: '11px',
            sm: '12px',
            base: '14px',
            md: '15px',
            lg: '16px',
            xl: '18px',
            '2xl': '20px',
            '3xl': '24px',
            '4xl': '28px',
            '5xl': '32px',
        },

        fontWeight: {
            normal: '400',
            medium: '500',
            semibold: '600',
            bold: '700',
        },

        lineHeight: {
            tight: '1.25',
            normal: '1.5',
            relaxed: '1.75',
        },
    },

    // Transitions
    transitions: {
        fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
        base: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
        slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
    },

    // Z-index scale
    zIndex: {
        base: 0,
        dropdown: 50,
        sticky: 100,
        overlay: 500,
        modal: 1000,
        popover: 1100,
        tooltip: 1200,
    },
};

/**
 * Component-specific style presets
 */
export const components = {
    button: {
        primary: {
            background: tokens.colors.primary[500],
            color: tokens.colors.text.inverse,
            border: 'none',
            borderRadius: tokens.borderRadius.md,
            padding: `${tokens.spacing[2]} ${tokens.spacing[4]}`,
            fontSize: tokens.typography.fontSize.base,
            fontWeight: tokens.typography.fontWeight.semibold,
            transition: tokens.transitions.base,
            boxShadow: tokens.shadows.sm,
            hover: {
                background: tokens.colors.primary[600],
                boxShadow: tokens.shadows.md,
            }
        },

        secondary: {
            background: tokens.colors.gray[100],
            color: tokens.colors.text.primary,
            border: `1px solid ${tokens.colors.gray[200]}`,
            borderRadius: tokens.borderRadius.md,
            padding: `${tokens.spacing[2]} ${tokens.spacing[4]}`,
            fontSize: tokens.typography.fontSize.base,
            fontWeight: tokens.typography.fontWeight.medium,
            transition: tokens.transitions.base,
            hover: {
                background: tokens.colors.gray[200],
            }
        },

        ghost: {
            background: 'transparent',
            color: tokens.colors.text.secondary,
            border: 'none',
            borderRadius: tokens.borderRadius.md,
            padding: `${tokens.spacing[2]} ${tokens.spacing[4]}`,
            fontSize: tokens.typography.fontSize.base,
            fontWeight: tokens.typography.fontWeight.medium,
            transition: tokens.transitions.base,
            hover: {
                background: tokens.colors.gray[100],
                color: tokens.colors.text.primary,
            }
        },
    },

    input: {
        base: {
            background: tokens.colors.background,
            border: `1px solid ${tokens.colors.gray[300]}`,
            borderRadius: tokens.borderRadius.md,
            padding: `${tokens.spacing[3]} ${tokens.spacing[4]}`,
            fontSize: tokens.typography.fontSize.base,
            color: tokens.colors.text.primary,
            transition: tokens.transitions.base,
            focus: {
                borderColor: tokens.colors.primary[500],
                outline: 'none',
                boxShadow: `0 0 0 3px ${tokens.colors.primary[50]}`,
            }
        }
    },

    card: {
        base: {
            background: tokens.colors.background,
            border: `1px solid ${tokens.colors.gray[200]}`,
            borderRadius: tokens.borderRadius.lg,
            padding: tokens.spacing[6],
            boxShadow: tokens.shadows.sm,
            transition: tokens.transitions.base,
            hover: {
                boxShadow: tokens.shadows.md,
                transform: 'translateY(-2px)',
            }
        }
    },

    dropdown: {
        base: {
            background: tokens.colors.background,
            border: `1px solid ${tokens.colors.gray[200]}`,
            borderRadius: tokens.borderRadius.lg,
            padding: tokens.spacing[2],
            boxShadow: tokens.shadows.lg,
            minWidth: '180px',
        },

        item: {
            padding: `${tokens.spacing[2]} ${tokens.spacing[3]}`,
            fontSize: tokens.typography.fontSize.md,
            color: tokens.colors.text.primary,
            borderRadius: tokens.borderRadius.sm,
            cursor: 'pointer',
            transition: tokens.transitions.fast,
            hover: {
                background: tokens.colors.gray[100],
            },
            active: {
                fontWeight: tokens.typography.fontWeight.semibold,
                background: tokens.colors.primary[50],
                color: tokens.colors.primary[600],
            }
        }
    },

    modal: {
        overlay: {
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
        },

        content: {
            background: tokens.colors.background,
            borderRadius: tokens.borderRadius.xl,
            padding: tokens.spacing[8],
            boxShadow: tokens.shadows['2xl'],
            maxWidth: '600px',
        }
    },
};

export default tokens;
