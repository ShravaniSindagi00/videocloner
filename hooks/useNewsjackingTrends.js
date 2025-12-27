import { useState, useEffect } from 'react';

const INITIAL_TRENDS = [
    { id: 1, topic: 'AI Wearables', velocity: 450, volume: 'High', sentiment: 'Mixed' },
    { id: 2, topic: 'GPT-5 Rumors', velocity: 320, volume: 'Med', sentiment: 'Positive' },
    { id: 3, topic: 'Creator Economy 2.0', velocity: 180, volume: 'Low', sentiment: 'Neutral' },
    { id: 4, topic: 'Shorts vs Reels', velocity: 125, volume: 'High', sentiment: 'Controversial' },
];

export function useNewsjackingTrends() {
    const [trends, setTrends] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchTrends() {
            try {
                // Fetch general trends or specific to user's niche if available
                const res = await fetch('/api/trend-radar?niche=technology');
                if (!res.ok) throw new Error('Failed to fetch trends');

                const data = await res.json();

                if (data.trends && data.trends.length > 0) {
                    // Map API data to component format
                    const mappedTrends = data.trends.slice(0, 6).map((t, index) => ({
                        id: index + 1,
                        topic: t.tag,
                        // Parse velocity from string if possible or random
                        velocity: parseInt(t.trend) || Math.floor(Math.random() * 800) + 100,
                        volume: t.volume.includes('M') ? 'High' : (t.volume.includes('K') ? 'Med' : 'Low'),
                        sentiment: 'Neutral' // Default as API doesn't provide sentiment
                    }));
                    setTrends(mappedTrends);
                } else {
                    setTrends(INITIAL_TRENDS);
                }
            } catch (error) {
                console.warn('Newsjacking trends fetch failed, using fallback:', error);
                setTrends(INITIAL_TRENDS);
            } finally {
                setLoading(false);
            }
        }

        fetchTrends();
    }, []);

    // Simulate velocity updates for liveness effect on top of real data
    useEffect(() => {
        if (loading) return;

        const interval = setInterval(() => {
            setTrends(currentTrends => {
                return currentTrends.map(trend => {
                    const change = Math.floor(Math.random() * 21) - 5;
                    let newVelocity = (trend.velocity || 100) + change;
                    if (newVelocity < 10) newVelocity = 10;
                    return { ...trend, velocity: newVelocity };
                });
            });
        }, 3000);

        return () => clearInterval(interval);
    }, [loading]);

    return { trends, loading };
}
