'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Layout from '@/components/Layout';
import { YouTube } from '@/lib/youtube';
import { Instagram } from '@/lib/instagram';
import { TikTok } from '@/lib/tiktok';
import { Storage } from '@/lib/storage';
import useAuth from '@/hooks/useAuth';
import useCredits from '@/hooks/useCredits';

import Header from '@/components/channels/discover/Header';
import SearchForm from '@/components/channels/discover/SearchForm';
import SearchResults from '@/components/channels/discover/SearchResults';

export default function DiscoverChannelsPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const { setBalance } = useCredits();
    const [query, setQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [sortOrder, setSortOrder] = useState('relevance');
    // Added Channels map: key = id, value = status ('complete' | 'syncing' | 'error' | true)
    const [addedChannels, setAddedChannels] = useState({});

    // Load existing channels
    useEffect(() => {
        if (authLoading) return;

        const loadExisting = async () => {
            let saved = [];
            if (user?.id) {
                try {
                    const res = await fetch(`/api/creators?userId=${user.id}`);
                    if (res.ok) {
                        const data = await res.json();
                        saved = data.map(c => ({
                            id: c.id,
                            name: c.name,
                            platform: c.platform,
                            subscriberCount: c.subscriber_count,
                            avatar: c.avatar_url,
                            handle: c.handle || c.name,
                        }));
                        Storage.set('sa_creators', saved);
                    }
                } catch (err) {
                    console.error('Error loading creators:', err);
                    saved = Storage.get('sa_creators', []);
                }
            } else {
                saved = Storage.get('sa_creators', []);
            }

            const map = {};
            saved.forEach(c => map[c.id] = 'complete');
            setAddedChannels(map);
        };

        loadExisting();
    }, [user, authLoading]);

    // Helper to extract topics
    const extractTopics = (description, query) => {
        if (!description) return [query, 'Content', 'Videos'];
        const words = description.split(/\s+/).filter(w => w.length > 4);
        const topics = [];

        // Add query term
        const queryWord = query.split(' ')[0];
        if (queryWord) topics.push(queryWord);

        // Add 4-5 random words from description
        const uniqueWords = [...new Set(words)];
        for (let i = 0; i < 4 && uniqueWords.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * uniqueWords.length);
            const word = uniqueWords[randomIndex].replace(/[^a-zA-Z]/g, '');
            if (word && word.length > 3 && !topics.includes(word)) {
                topics.push(word);
            }
            uniqueWords.splice(randomIndex, 1);
        }
        return topics.slice(0, 5);
    };

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setResults([]);

        try {
            // Use Perplexity AI-powered discovery (single system)
            const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&mode=perplexity`);
            const data = await res.json();

            if (!res.ok) {
                if (res.status === 402) {
                    toast.warning(data.error || "Insufficient tokens. This search costs 5 tokens.");
                } else if (res.status === 401) {
                    toast.error("Please log in to use discovery.");
                } else {
                    toast.error(data.error || "Search failed");
                }
                setLoading(false);
                return;
            }

            if (data.newBalance !== undefined) {
                setBalance(data.newBalance);
            }

            if (data && data.results) {
                // Perplexity returns topics directly; fall back to extractTopics only if missing
                const enhancedResults = data.results.map(ch => ({
                    ...ch,
                    bio: ch.description || 'No description available',
                    topics: (ch.topics && ch.topics.length > 0) ? ch.topics : extractTopics(ch.description || '', query)
                }));
                setResults(enhancedResults);
            } else {
                setResults([]);
            }
        } catch (error) {
            console.error("Search failed:", error);
            toast.error("Failed to search. Please try again.");
            setResults([]);
        } finally {
            setHasSearched(true);
            setLoading(false);
        }
    };

    const handleAddChannel = async (channel) => {
        // Prevent adding if already added
        if (addedChannels[channel.id] === 'complete' || addedChannels[channel.id] === 'syncing') return;

        // Optimistic update: Mark as syncing
        setAddedChannels(prev => ({ ...prev, [channel.id]: 'syncing' }));

        try {
            const savedCreators = Storage.get('sa_creators', []);

            // Double check existence
            if (savedCreators.find(c => c.id === channel.id)) {
                setAddedChannels(prev => ({ ...prev, [channel.id]: 'complete' }));
                return;
            }

            const newCreator = {
                id: channel.id,
                name: channel.title || channel.name, // Unified API uses title
                subscriberCount: channel.followers || channel.subscriberCount || 0,
                avatar: channel.avatar,
                platform: channel.platform || 'youtube',
                handle: channel.handle
            };

            // Save to Database
            if (user?.id) {
                try {
                    await fetch('/api/creators', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            creatorId: newCreator.id,
                            platform: newCreator.platform,
                            user_id: user.id,
                            name: newCreator.name,
                            avatar_url: newCreator.avatar,
                            subscriber_count: newCreator.subscriberCount,
                            handle: newCreator.handle
                        }),
                    });

                    // Automatically add to platform-specific watchlist
                    let watchlistName = newCreator.platform.toLowerCase() === 'youtube' ? 'YouTube' :
                        newCreator.platform.toLowerCase() === 'tiktok' ? 'TikTok' :
                            newCreator.platform.charAt(0).toUpperCase() + newCreator.platform.slice(1);

                    try {
                        const wlRes = await fetch('/api/watchlists');
                        if (wlRes.ok) {
                            const existing = await wlRes.json();
                            const match = existing.find(l => l.platform?.toLowerCase() === newCreator.platform.toLowerCase());
                            if (match) watchlistName = match.watchlist_name;
                        }
                    } catch (e) {
                        console.error('Error fetching watchlists:', e);
                    }

                    await fetch('/api/watchlists', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            platform: newCreator.platform,
                            creator_name: newCreator.name,
                            creator_id: newCreator.id,
                            watchlist_name: watchlistName,
                        }),
                    })
                } catch (err) {
                    console.error('Error persisting creator to database:', err);
                }
            }

            const updatedCreators = [...savedCreators, newCreator];
            Storage.set('sa_creators', updatedCreators);

            // Ingestion: Fetch Videos
            let newVideos = [];
            const platform = newCreator.platform;

            if (platform === 'youtube') {
                newVideos = await YouTube.fetchVideos(channel.id);
            } else if (platform === 'instagram') {
                // Use handle for IG
                newVideos = await Instagram.fetchVideos(channel.handle || channel.id);
            } else if (platform === 'tiktok') {
                // Use handle for TikTok
                newVideos = await TikTok.fetchVideos(channel.handle || channel.id);
            }

            if (newVideos.length > 0) {
                const currentVideos = Storage.get('sa_videos', []);
                // Filter out duplicates just in case
                const existingIds = new Set(currentVideos.map(v => v.id));
                const uniqueNew = newVideos.filter(v => !existingIds.has(v.id));

                const combined = [...currentVideos, ...uniqueNew];
                Storage.set('sa_videos', combined);
            }

            // Mark complete
            setAddedChannels(prev => ({ ...prev, [channel.id]: 'complete' }));

        } catch (e) {
            console.error("Ingestion failed", e);
            // Revert state or show error? For now, revert to not added so user can retry
            // Or keep as error state
            toast.error(`Failed to sync videos: ${e.message}`);
            setAddedChannels(prev => {
                const copy = { ...prev };
                delete copy[channel.id];
                return copy;
            });
            // Also invoke cleanup of creator from storage if it was partial?
            // Ideally yes, but simpler to leave creator added but without videos than to have broken state.
            // Actually, if video fetch fails, we still have the creator.
            setAddedChannels(prev => ({ ...prev, [channel.id]: 'complete' })); // Mark as added anyway
        }
    };

    const handleFindSimilar = async (channel) => {
        // Use the channel's topics or name to find similar channels
        const similarQuery = channel.topics && channel.topics.length > 0
            ? channel.topics.slice(0, 2).join(' ')
            : `similar to ${channel.name || channel.title}`;

        setQuery(similarQuery);
        setHasSearched(false); // Reset to show loading state or clear previous

        // Trigger search immediately
        setLoading(true);
        try {
            // Artificial delay for UX
            await new Promise(r => setTimeout(r, 600));

            // Unified Search for lookalikes via Perplexity
            const data = await YouTube.unifiedSearch(similarQuery, 'perplexity');

            if (data && data.results) {
                const enhancedResults = data.results.map(ch => ({
                    ...ch,
                    bio: ch.description || 'No description available',
                    topics: extractTopics(ch.description || '', similarQuery)
                }));
                // Filter out the original channel from results if present
                setResults(enhancedResults.filter(c => c.id !== channel.id));
                setHasSearched(true);
            }
        } catch (error) {
            console.error("Lookalike search failed:", error);
            setLoading(false);
        } finally {
            setLoading(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleNavigation = (view) => {
        router.push(`/?view=${view}`);
    };

    return (
        <Layout currentView="channels" onNavigate={handleNavigation}>
            <style jsx>{`
                .discover-container {
                    display: flex;
                    flex-direction: column;
                    gap: 1.5rem;
                    width: 100%;
                    justify-content: center;
                    max-width: 48rem;
                    margin: 0 auto;
                    padding-top: 5rem;
                }

                .sort-section {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 1rem;
                    font-size: 0.875rem;
                    color: #6b7280;
                    margin-top: 2.5rem;
                    animation: fadeIn 0.5s ease-in;
                    flex-wrap: wrap;
                }

                .sort-label {
                    font-weight: 600;
                    color: #9ca3af;
                    text-transform: uppercase;
                    font-size: 0.75rem;
                    letter-spacing: 0.05em;
                }

                .sort-option {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    cursor: pointer;
                }

                /* Tablet: 768px - 1023px */
                @media (max-width: 1023px) and (min-width: 768px) {
                    .sort-section {
                        margin-top: 3rem;
                        gap: 0.75rem;
                        padding: 0 1rem;
                    }
                }

                /* Mobile: 480px - 767px */
                @media (max-width: 767px) and (min-width: 480px) {
                    .discover-container {
                        padding-top: 3rem;
                        gap: 1.25rem;
                    }

                    .sort-section {
                        flex-direction: column;
                        align-items: flex-start;
                        margin-top: 2.5rem;
                        gap: 0.75rem;
                        padding: 1.25rem;
                        background-color: #f9fafb;
                        border-radius: 0.75rem;
                    }

                    .sort-label {
                        width: 100%;
                        margin-bottom: 0.25rem;
                    }
                }

                /* Small Mobile: 361px - 479px */
                @media (max-width: 479px) and (min-width: 361px) {
                    .discover-container {
                        padding-top: 2rem;
                        gap: 1rem;
                    }

                    .sort-section {
                        flex-direction: column;
                        align-items: flex-start;
                        margin-top: 3rem;
                        gap: 0.75rem;
                        padding: 1rem;
                        background-color: #f9fafb;
                        border-radius: 0.75rem;
                        font-size: 0.8125rem;
                    }

                    .sort-label {
                        width: 100%;
                        margin-bottom: 0.25rem;
                    }

                    .sort-option {
                        font-size: 0.8125rem;
                    }
                }

                /* Extra Small Mobile: ≤ 360px */
                @media (max-width: 360px) {
                    .discover-container {
                        padding-top: 1.5rem;
                        gap: 0.875rem;
                    }

                    .sort-section {
                        flex-direction: column;
                        align-items: flex-start;
                        margin-top: 3.5rem;
                        gap: 0.75rem;
                        padding: 1rem;
                        background-color: #f9fafb;
                        border-radius: 0.75rem;
                        font-size: 0.8125rem;
                    }

                    .sort-label {
                        width: 100%;
                        margin-bottom: 0.25rem;
                    }

                    .sort-option {
                        font-size: 0.8125rem;
                    }
                }
            `}</style>
            <div
                style={{ maxWidth: "1000px", margin: "0 auto" }}
            >
                {!hasSearched ? (
                    <div className="discover-container">
                        <Header />
                        <SearchForm
                            query={query}
                            setQuery={setQuery}
                            handleSearch={handleSearch}
                            loading={loading}
                        />
                        <div className="sort-section">
                            <span className="sort-label">Sort By:</span>
                            <label className="sort-option">
                                <input type="radio" name="sort" checked={sortOrder === 'relevance'} onChange={() => setSortOrder('relevance')} />
                                <span>Relevance</span>
                            </label>
                            <label className="sort-option">
                                <input type="radio" name="sort" checked={sortOrder === 'viewCount'} onChange={() => setSortOrder('viewCount')} />
                                <span><i className="fa-solid fa-fire" style={{ color: '#f59e0b' }}></i> Trending</span>
                            </label>
                            <label className="sort-option">
                                <input type="radio" name="sort" checked={sortOrder === 'date'} onChange={() => setSortOrder('date')} />
                                <span><i className="fa-solid fa-clock" style={{ color: '#3b82f6' }}></i> Newest</span>
                            </label>
                        </div>
                    </div>
                ) : (
                    <SearchResults
                        results={results}
                        query={query}
                        setHasSearched={setHasSearched}
                        onAdd={handleAddChannel}
                        onFindSimilar={handleFindSimilar}
                        addedChannels={addedChannels}
                    // Note: ChannelCard inside SearchResults needs to handle the status string from addedChannels
                    />
                )}
            </div>
        </Layout>
    );
}
