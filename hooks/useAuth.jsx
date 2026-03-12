'use client';

import { useState, useEffect } from 'react';
import { apiUtil } from '@/lib/api/apiUtil';

/**
 * Custom hook to manage authentication state and user details.
 * It fetches the current user from the /api/auth/me endpoint.
 */
export default function useAuth() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchUser = async () => {
        try {
            setLoading(true);
            const data = await apiUtil.get('/api/auth/me');
            setUser(data.user);
            setError(null);
        } catch (err) {
            setUser(null);
            setError(err?.data?.error || err.message || 'An error occurred while fetching user data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    /**
     * Handles user logout by calling the logout API and redirecting to sign-in.
     */
    const logout = async () => {
        try {
            await apiUtil.post('/api/auth/logout');
            setUser(null);
            window.location.href = '/sign-in';
        } catch (err) {
            console.error('Logout error:', err);
        }
    };

    return {
        user,
        loading,
        error,
        logout,
        refreshUser: fetchUser,
    };
}
