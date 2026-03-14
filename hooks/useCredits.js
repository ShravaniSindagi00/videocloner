'use client';

import { useState, useEffect, useCallback } from 'react';
import useAuth from './useAuth';
import { creditsApi } from '@/lib/api/credits';

export default function useCredits() {
    const { user } = useAuth();
    const [balance, setBalance] = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchBalance = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const data = await creditsApi.getBalance();
            setBalance(data.balance || 0);
        } catch (e) {
            console.error('Error fetching balance:', e);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchBalance();
    }, [fetchBalance]);

    return { balance, loading, fetchBalance, setBalance };
}
