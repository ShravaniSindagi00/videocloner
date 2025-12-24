'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { YouTube } from '@/lib/youtube';
import { Storage } from '@/lib/storage';

import Header from '@/components/channels/discover/Header';
import SearchForm from '@/components/channels/discover/SearchForm';
import SearchResults from '@/components/channels/discover/SearchResults';
import NewsjackingRadar from '@/components/channels/discover/NewsjackingRadar';

export default function DiscoverChannelsPage() {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [sortOrder, setSortOrder] = useState('relevance');
    const [addedChannels, setAddedChannels] = useState({});

    // Load existing channels to prevent duplicates and mark as added
    useEffect(() => {
        const saved = Storage.get('sa_creators', []);
        const map = {};
        saved.forEach(c => map[c.id] = true);
        setAddedChannels(map);
    }, []);

    // Helper to extract topics from description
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
            const data = await YouTube.searchChannels(query, { order: sortOrder });
            if (data && data.channels) {
                // Enhance with topics
                const enhancedResults = data.channels.map(ch => ({
                    ...ch,
                    bio: ch.description || 'No description available',
                    topics: extractTopics(ch.description, query)
                }));
                setResults(enhancedResults);
            } else {
                setResults([]);
            }
        } catch (error) {
            console.error("Search failed:", error);
            alert("Failed to search channels. Please try again.");
            setResults([]);
        } finally {
            setHasSearched(true);
            setLoading(false);
        }
    };

    const handleAddChannel = (channel) => {
        // Optimistic update
        setAddedChannels(prev => ({ ...prev, [channel.id]: true }));

        const savedCreators = Storage.get('sa_creators', []);

        // Avoid duplicate adds
        if (savedCreators.find(c => c.id === channel.id)) return;

        const newCreator = {
            id: channel.id,
            name: channel.name,
            subscriberCount: channel.followers || 0,
            avatar: channel.avatar,
            platform: 'youtube'
        };

        const updated = [...savedCreators, newCreator];
        Storage.set('sa_creators', updated);

        // Trigger fetch of videos for this channel if needed?
        // HomeClient will pick this up on remount, but won't auto-fetch videos unless we trigger it.
        // For now, adding the creator is enough. Video fetch happens on main Dashboard load if videos count is 0.
    };

    const handleFindSimilar = async (channel) => {
        // Use the channel's topics or name to find similar channels
        const similarQuery = channel.topics && channel.topics.length > 0
            ? channel.topics.slice(0, 2).join(' ')
            : `similar to ${channel.name}`;

        setQuery(similarQuery);
        setHasSearched(false); // Reset to show loading state or clear previous

        // Trigger search immediately
        setLoading(true);
        try {
            // Artificial delay for UX
            await new Promise(r => setTimeout(r, 600));
            const data = await YouTube.searchChannels(similarQuery, { order: 'relevance' });
            if (data && data.channels) {
                const enhancedResults = data.channels.map(ch => ({
                    ...ch,
                    bio: ch.description || 'No description available',
                    topics: extractTopics(ch.description, similarQuery)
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
            <div
                className="view-container"
                style={{ maxWidth: "1000px", margin: "0 auto" }}
            >
                {!hasSearched ? (
                    <div className="flex flex-col gap-6 w-full justify-center max-w-3xl mx-auto pt-20">
                        <Header />
                        <NewsjackingRadar onTopicClick={(topic) => { setQuery(topic); handleSearch(); }} />
                        <SearchForm
                            query={query}
                            setQuery={setQuery}
                            handleSearch={handleSearch}
                            loading={loading}
                        />
                        <div className="flex justify-center gap-4 text-sm text-gray-500 mt-6 animate-fade-in">
                            <span className="font-semibold text-gray-400 uppercase text-xs tracking-wider">Sort By:</span>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="radio" name="sort" checked={sortOrder === 'relevance'} onChange={() => setSortOrder('relevance')} />
                                <span>Relevance</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="radio" name="sort" checked={sortOrder === 'viewCount'} onChange={() => setSortOrder('viewCount')} />
                                <span><i className="fa-solid fa-fire text-amber-500"></i> Trending</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="radio" name="sort" checked={sortOrder === 'date'} onChange={() => setSortOrder('date')} />
                                <span><i className="fa-solid fa-clock text-blue-500"></i> Newest</span>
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
                    />
                )}
            </div>
        </Layout>
    );
}
