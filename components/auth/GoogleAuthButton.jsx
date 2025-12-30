'use client';

import { useState } from 'react';

export default function GoogleAuthButton({ onConnect }) {
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        setLoading(true);
        try {
            // Redirect to our API route which handles the Google OAuth redirect
            window.location.href = '/api/auth/google';
        } catch (error) {
            console.error('Login failed', error);
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleLogin}
            disabled={loading}
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 20px',
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                transition: 'all 0.2s'
            }}
        >
            {loading ? (
                <i className="fa-solid fa-circle-notch fa-spin"></i>
            ) : (
                <i className="fa-brands fa-google" style={{ color: '#db4437' }}></i>
            )}
            {loading ? 'Connecting...' : 'Connect YouTube Channel'}
        </button>
    );
}
