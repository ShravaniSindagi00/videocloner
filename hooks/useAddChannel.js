'use client';

import { useState, useEffect } from 'react';
import posthog from 'posthog-js';
import { toast } from 'sonner';
import { YouTube } from '@/lib/youtube';
import { TikTok } from '@/lib/tiktok';
import { Instagram } from '@/lib/instagram';
import { extractHandleFromUrl } from '@/lib/utils';
import { deductTokens } from '@/lib/tokens/deductTokens';
import useAuth from '@/hooks/useAuth';
import useCredits from '@/hooks/useCredits';

export default function useAddChannel(onSuccess) {
    const { user } = useAuth();
    const { balance, setBalance, fetchBalance } = useCredits();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleAddChannel = async (platform, query, setPendingCreators, setCreators, options = { addToWatchlist: false }) => {
        const handle = extractHandleFromUrl(query);
        if (!handle) {
            const err = 'Invalid input. Please enter a valid username or URL.';
            setError(err);
            toast.error(err);
            return;
        }

        setLoading(true);
        setError(null);

        // 1. Add instant placeholder
        const placeholderPending = {
            id: `temp-${Date.now()}`,
            name: handle,
            platform: platform,
            avatar: null,
            handle: handle,
            isPlaceholder: true,
            addedAt: Date.now()
        };
        if (setPendingCreators) {
            setPendingCreators(prev => [...prev, placeholderPending]);
        }

        try {
            let creator = null;

            if (platform === 'youtube') {
                creator = await YouTube.resolveChannel(handle);
                if (!creator) {
                    if (setPendingCreators) setPendingCreators(prev => prev.filter(p => p.handle !== handle));
                    return;
                }
            } else if (platform === 'instagram') {
                const profile = await Instagram.fetchProfile(handle);
                if (!profile) {
                    if (setPendingCreators) setPendingCreators(prev => prev.filter(p => p.handle !== handle));
                    return;
                }
                creator = {
                    id: profile.creatorId,
                    name: profile.fullName || profile.username,
                    subscriberCount: profile.followers || 0,
                    avatar: profile.avatar || null,
                    handle: profile.username,
                    platform,
                };
            } else if (platform === 'tiktok') {
                const vids = await TikTok.fetchVideos(handle);
                if (!vids) {
                    if (setPendingCreators) setPendingCreators(prev => prev.filter(p => p.handle !== handle));
                    return;
                }
                creator = {
                    id: vids?.[0]?.creatorId,
                    name: vids?.[0]?.channelTitle,
                    subscriberCount: vids?.[0]?.authorFollowers || 0,
                    avatar: vids?.[0]?.authorAvatar || vids?.[0]?.thumbnail,
                    handle: vids?.[0]?.authorHandle,
                    platform
                };
            }

            const resolvedCreatorId = creator?.id;
            if (!resolvedCreatorId) {
                if (setPendingCreators) {
                    setPendingCreators(prev => prev.filter(p => p.handle !== handle));
                }
                throw new Error('No channel found / Creator ID missing');
            }

            // 2. Update/Replace Placeholder
            if (setPendingCreators) {
                setPendingCreators(prev => {
                    const oldPending = prev.find(p => p.handle === handle);
                    const newPending = {
                        id: resolvedCreatorId,
                        name: creator.name || resolvedCreatorId,
                        platform: creator.platform || platform,
                        subscriberCount: creator.subscriberCount || 0,
                        avatar: creator.avatar || null,
                        handle: creator.handle || null,
                        status: 'processing',
                        addedAt: oldPending?.addedAt || Date.now()
                    };
                    const filtered = prev.filter(p => p.handle !== handle);
                    if (filtered.some(p => p.id === resolvedCreatorId)) return filtered;
                    return [...filtered, newPending];
                });
            }

            // Persistence — save creator FIRST, before deducting credits
            const payload = {
                creator_id: resolvedCreatorId,
                platform: creator.platform || platform,
                name: creator.name || resolvedCreatorId,
                subscriber_count: creator.subscriberCount || 0,
                avatar_url: creator.avatar || null,
                handle: creator.handle || null,
                user_id: user?.id
            };

            const saveRes = await fetch('/api/creators', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!saveRes.ok) {
                const saveData = await saveRes.json().catch(() => ({}));
                if (saveRes.status === 409) {
                    // Creator already exists — NO credits deducted
                    console.log('[useAddChannel] Creator already exists, no credits deducted');
                    toast.info(saveData?.error || 'Creator already exists in your list');
                    if (setPendingCreators) {
                        setPendingCreators(prev => prev.filter(p => p.handle !== handle && (!resolvedCreatorId || p.id !== resolvedCreatorId)));
                    }
                    return;
                }
                throw new Error(saveData?.error || 'Failed to add creator');
            }

            // Deduct tokens ONLY after creator is successfully saved (not a duplicate)
            const deduction = await deductTokens('ADD_CREATOR');
            if (!deduction.success) {
                // Credit deduction failed — rollback by removing the creator
                console.warn('[useAddChannel] Credit deduction failed, rolling back creator save');
                await fetch(`/api/creators?id=${resolvedCreatorId}&userId=${user?.id}`, { method: 'DELETE' }).catch(() => { });
                const err = deduction.error || `Insufficient tokens. You need ${deduction.required} tokens.`;
                setError(err);
                toast.warning(err);
                if (setPendingCreators) {
                    setPendingCreators(prev => prev.filter(p => p.handle !== handle));
                }
                return;
            }

            if (deduction.newBalance !== undefined) {
                setBalance(deduction.newBalance);
            }

            // 3. Automatic Watchlist Assignment (Optional)
            if (options?.addToWatchlist) {
                const platformDefault = platform.toLowerCase() === 'youtube' ? 'YouTube' :
                    platform.toLowerCase() === 'tiktok' ? 'TikTok' :
                        platform.toLowerCase() === 'instagram' ? 'Instagram' :
                            platform.charAt(0).toUpperCase() + platform.slice(1);

                try {
                    await fetch('/api/watchlists', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            platform: creator.platform || platform,
                            creator_name: creator.name || resolvedCreatorId,
                            creator_id: resolvedCreatorId,
                            watchlist_name: platformDefault,
                        }),
                    });
                } catch (e) {
                    console.error(`Error adding to watchlist ${platformDefault}:`, e);
                }
            }

            // Track
            posthog.capture('channel_added', {
                channel_id: resolvedCreatorId,
                channel_name: creator.name,
                platform: creator.platform,
                subscriber_count: creator.subscriberCount
            });

            // Refresh creators
            const res = await fetch(`/api/creators?userId=${user.id}`);
            const list = await res.json();

            const formattedCreators = (list || []).map((c) => ({
                id: c.id,
                name: c.name,
                platform: c.platform,
                handle: c.handle,
                subscriberCount: c.subscriber_count,
                avatar: c.avatar_url,
                description: c.description,
                isSyncing: (c.sync_in_progress === true && c.sync_status === 'syncing') || c.sync_status === 'queued'
            }));

            if (setCreators) {
                setCreators(formattedCreators);
            }

            if (onSuccess) {
                onSuccess(formattedCreators);
            }

            return formattedCreators;
        } catch (e) {
            console.error(e);
            if (setPendingCreators) {
                setPendingCreators(prev => prev.filter(p => p.handle !== handle && (!resolvedCreatorId || p.id !== resolvedCreatorId)));
            }
            setError(e.message);
            toast.error('Error adding channel: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    return { handleAddChannel, loading, error, balance, fetchBalance };
}
