'use client';

import { useState, useEffect } from 'react';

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
            const response = await fetch('/api/auth/me');
            const data = await response.json();

            if (response.ok) {
                setUser(data.user);
                setError(null);
            } else {
                setUser(null);
                setError(data.error || 'Failed to fetch user');
            }
        } catch (err) {
            setUser(null);
            setError('An error occurred while fetching user data');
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
            const response = await fetch('/api/auth/logout', { method: 'POST' });
            if (response.ok) {
                setUser(null);
                window.location.href = '/sign-in';
            } else {
                console.error('Logout failed');
            }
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
