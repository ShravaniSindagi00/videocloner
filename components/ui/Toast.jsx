'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Toast Notification System
 * Bottom-right positioned notifications
 */

// Toast Types
const TOAST_TYPES = {
    success: {
        icon: 'fa-circle-check',
        bg: '#f0fdf4',
        border: '#86efac',
        color: '#16a34a',
    },
    error: {
        icon: 'fa-circle-xmark',
        bg: '#fef2f2',
        border: '#fca5a5',
        color: '#dc2626',
    },
    warning: {
        icon: 'fa-triangle-exclamation',
        bg: '#fffbeb',
        border: '#fde047',
        color: '#d97706',
    },
    info: {
        icon: 'fa-circle-info',
        bg: '#f0f9ff',
        border: '#93c5fd',
        color: '#2563eb',
    },
};

// Single Toast Component
function Toast({ id, type = 'info', title, message, onDismiss, duration = 5000 }) {
    const t = TOAST_TYPES[type];

    useEffect(() => {
        if (duration > 0) {
            const timer = setTimeout(() => {
                onDismiss(id);
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [id, duration, onDismiss]);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '16px',
                background: t.bg,
                border: `1px solid ${t.border}`,
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                minWidth: '300px',
                maxWidth: '400px',
            }}
        >
            <i
                className={`fa-solid ${t.icon}`}
                style={{ color: t.color, fontSize: '18px', marginTop: '2px' }}
            />
            <div style={{ flex: 1 }}>
                {title && (
                    <div style={{ fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
                        {title}
                    </div>
                )}
                {message && (
                    <div style={{ fontSize: '14px', color: '#6b7280', lineHeight: 1.5 }}>
                        {message}
                    </div>
                )}
            </div>
            <button
                onClick={() => onDismiss(id)}
                style={{
                    background: 'none',
                    border: 'none',
                    color: '#9ca3af',
                    cursor: 'pointer',
                    padding: '4px',
                    fontSize: '14px',
                }}
            >
                <i className="fa-solid fa-xmark" />
            </button>
        </motion.div>
    );
}

// Toast Container Component
export function ToastContainer({ toasts, onDismiss }) {
    return (
        <div
            style={{
                position: 'fixed',
                bottom: '24px',
                right: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                zIndex: 9999,
            }}
        >
            <AnimatePresence mode="popLayout">
                {toasts.map((toast) => (
                    <Toast key={toast.id} {...toast} onDismiss={onDismiss} />
                ))}
            </AnimatePresence>
        </div>
    );
}

// Hook to use toasts
let toastId = 0;
let addToastListener = null;

export function useToast() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        addToastListener = (toast) => {
            setToasts((prev) => [...prev, { ...toast, id: ++toastId }]);
        };
        return () => {
            addToastListener = null;
        };
    }, []);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback((options) => {
        const newToast = { id: ++toastId, ...options };
        setToasts((prev) => [...prev, newToast]);
        return newToast.id;
    }, []);

    return {
        toasts,
        dismiss,
        toast,
        success: (title, message) => toast({ type: 'success', title, message }),
        error: (title, message) => toast({ type: 'error', title, message }),
        warning: (title, message) => toast({ type: 'warning', title, message }),
        info: (title, message) => toast({ type: 'info', title, message }),
    };
}

// Global toast function (for use outside React components)
export function showToast(options) {
    if (addToastListener) {
        addToastListener(options);
    }
}

export default Toast;
