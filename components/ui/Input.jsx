'use client';

import tokens, { components } from '@/lib/design-tokens';

/**
 * Standardized Input Component
 */
export function Input({
    type = 'text',
    placeholder,
    value,
    onChange,
    icon,
    iconPosition = 'left',
    error,
    disabled = false,
    fullWidth = true,
    ...props
}) {
    const baseStyle = {
        ...components.input.base,
        width: fullWidth ? '100%' : 'auto',
        paddingLeft: icon && iconPosition === 'left' ? tokens.spacing[10] : components.input.base.padding.split(' ')[1],
        paddingRight: icon && iconPosition === 'right' ? tokens.spacing[10] : components.input.base.padding.split(' ')[1],
        borderColor: error ? tokens.colors.error[500] : components.input.base.border.split(' ')[2],
    };

    return (
        <div style={{ position: 'relative', width: fullWidth ? '100%' : 'auto' }}>
            {icon && iconPosition === 'left' && (
                <i
                    className={icon}
                    style={{
                        position: 'absolute',
                        left: tokens.spacing[4],
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: tokens.colors.text.tertiary,
                        pointerEvents: 'none'
                    }}
                ></i>
            )}

            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                disabled={disabled}
                style={baseStyle}
                onFocus={(e) => {
                    e.currentTarget.style.borderColor = tokens.colors.primary[500];
                    e.currentTarget.style.boxShadow = `0 0 0 3px ${tokens.colors.primary[50]}`;
                }}
                onBlur={(e) => {
                    e.currentTarget.style.borderColor = error ? tokens.colors.error[500] : tokens.colors.gray[300];
                    e.currentTarget.style.boxShadow = 'none';
                }}
                {...props}
            />

            {icon && iconPosition === 'right' && (
                <i
                    className={icon}
                    style={{
                        position: 'absolute',
                        right: tokens.spacing[4],
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: tokens.colors.text.tertiary,
                        pointerEvents: 'none'
                    }}
                ></i>
            )}

            {error && (
                <div style={{
                    marginTop: tokens.spacing[1],
                    fontSize: tokens.typography.fontSize.sm,
                    color: tokens.colors.error[600]
                }}>
                    {error}
                </div>
            )}
        </div>
    );
}

/**
 * Standardized Dropdown Component
 */
export function Dropdown({
    options = [],
    value,
    onChange,
    placeholder = 'Select...',
    fullWidth = false,
    ...props
}) {
    const [isOpen, setIsOpen] = React.useState(false);
    const selectedOption = options.find(opt => opt.value === value);

    return (
        <div style={{ position: 'relative', width: fullWidth ? '100%' : 'auto' }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    ...components.input.base,
                    width: fullWidth ? '100%' : 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    minWidth: '180px'
                }}
                {...props}
            >
                <span style={{ color: selectedOption ? tokens.colors.text.primary : tokens.colors.text.tertiary }}>
                    {selectedOption?.label || placeholder}
                </span>
                <i
                    className="fa-solid fa-chevron-down"
                    style={{
                        fontSize: tokens.typography.fontSize.xs,
                        transition: tokens.transitions.fast,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                    }}
                ></i>
            </button>

            {isOpen && (
                <>
                    <div
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: tokens.zIndex.dropdown - 1
                        }}
                        onClick={() => setIsOpen(false)}
                    />
                    <div style={{
                        ...components.dropdown.base,
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        marginTop: tokens.spacing[2],
                        zIndex: tokens.zIndex.dropdown,
                        maxHeight: '300px',
                        overflowY: 'auto'
                    }}>
                        {options.map((option) => (
                            <div
                                key={option.value}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                style={{
                                    ...components.dropdown.item,
                                    ...(value === option.value ? components.dropdown.item.active : {})
                                }}
                                onMouseEnter={(e) => {
                                    if (value !== option.value) {
                                        e.currentTarget.style.background = components.dropdown.item.hover.background;
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (value !== option.value) {
                                        e.currentTarget.style.background = 'transparent';
                                    }
                                }}
                            >
                                {option.label}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

// Need to import React for useState
import React from 'react';
