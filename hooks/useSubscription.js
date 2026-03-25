'use client';

import { useState, useEffect } from 'react';
import { apiUtil } from '@/lib/api/apiUtil';

/**
 * Fetches the current user's subscription and determines whether access
 * should be blocked (subscription cancelled and end date has passed).
 */
export default function useSubscription() {
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSubscription = async () => {
            try {
                const data = await apiUtil.get('/api/subscription');
                setSubscription(data.subscription || null);
            } catch {
                setSubscription(null);
            } finally {
                setLoading(false);
            }
        };

        fetchSubscription();
    }, []);

    const isAccessBlocked = (() => {
        if (!subscription) return false;

        const { status, current_period_end } = subscription;

        if (status === 'canceled') return true;

        if (status === 'canceling' && current_period_end) {
            const endDate = new Date(current_period_end);
            const today = new Date();
            // Block from the day after the end date
            today.setHours(0, 0, 0, 0);
            endDate.setHours(0, 0, 0, 0);
            return today > endDate;
        }

        return false;
    })();

    return { subscription, loading, isAccessBlocked };
}
