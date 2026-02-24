'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * ConfirmDialog — centered viewport modal for destructive confirmations.
 * Replaces the Sonner toast for delete/remove/disconnect actions.
 *
 * Props:
 *   open          {boolean}  — whether the dialog is visible
 *   title         {string}   — headline text
 *   description   {string}   — body copy
 *   confirmLabel  {string}   — label of the confirm button (default "Confirm")
 *   cancelLabel   {string}   — label of the cancel button  (default "Cancel")
 *   confirmColor  {string}   — CSS color for confirm button bg (default "#ef4444")
 *   onConfirm     {Function} — called when user clicks confirm
 *   onCancel      {Function} — called when user clicks cancel
 *   icon          {string}   — FontAwesome class suffix, e.g. "fa-trash" (optional)
 */
export default function ConfirmDialog({
    open,
    title = 'Are you sure?',
    description = '',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    confirmColor = '#ef4444',
    onConfirm,
    onCancel,
    icon = 'fa-triangle-exclamation',
}) {
    // Close on Escape key
    useEffect(() => {
        if (!open) return;
        const handler = (e) => {
            if (e.key === 'Escape') onCancel?.();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [open, onCancel]);

    return (
        <AnimatePresence>
            {open && (
                /* Backdrop */
                <motion.div
                    key="confirm-dialog-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onClick={onCancel}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0, 0, 0, 0.45)',
                        backdropFilter: 'blur(3px)',
                        zIndex: 99998,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px',
                    }}
                >
                    {/* Dialog panel */}
                    <motion.div
                        key="confirm-dialog-panel"
                        initial={{ opacity: 0, scale: 0.92, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: 16 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            background: '#ffffff',
                            borderRadius: '20px',
                            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.18)',
                            width: '100%',
                            maxWidth: '440px',
                            padding: '36px 32px 28px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            gap: '0',
                        }}
                    >
                        {/* Icon */}
                        <div
                            style={{
                                width: '64px',
                                height: '64px',
                                borderRadius: '50%',
                                background: `${confirmColor}18`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '20px',
                                flexShrink: 0,
                            }}
                        >
                            <i
                                className={`fa-solid ${icon}`}
                                style={{ fontSize: '26px', color: confirmColor }}
                            />
                        </div>

                        {/* Title */}
                        <h3
                            style={{
                                margin: '0 0 10px',
                                fontSize: '20px',
                                fontWeight: '700',
                                color: '#111827',
                                lineHeight: 1.3,
                            }}
                        >
                            {title}
                        </h3>

                        {/* Description */}
                        {description && (
                            <p
                                style={{
                                    margin: '0 0 28px',
                                    fontSize: '14px',
                                    lineHeight: 1.6,
                                    color: '#6b7280',
                                }}
                            >
                                {description}
                            </p>
                        )}

                        {/* Actions */}
                        <div
                            style={{
                                display: 'flex',
                                gap: '12px',
                                width: '100%',
                                marginTop: description ? 0 : '28px',
                            }}
                        >
                            {/* Cancel */}
                            <button
                                onClick={onCancel}
                                style={{
                                    flex: 1,
                                    padding: '12px 0',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#374151',
                                    background: '#f3f4f6',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    transition: 'background 0.15s',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = '#e5e7eb')}
                                onMouseLeave={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                            >
                                {cancelLabel}
                            </button>

                            {/* Confirm */}
                            <button
                                onClick={onConfirm}
                                style={{
                                    flex: 1,
                                    padding: '12px 0',
                                    fontSize: '14px',
                                    fontWeight: '700',
                                    color: '#ffffff',
                                    background: confirmColor,
                                    border: 'none',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    transition: 'opacity 0.15s',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.86')}
                                onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
                            >
                                {confirmLabel}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
