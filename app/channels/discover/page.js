'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatNumber } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { YouTube } from '@/lib/youtube';

export default function DiscoverChannelsPage() {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [actionsOpenId, setActionsOpenId] = useState(null);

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
            const data = await YouTube.searchChannels(query);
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

    const toggleActions = (id) => {
        setActionsOpenId(actionsOpenId === id ? null : id);
    };

    return (
        <div className="view-container" style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto' }}>

            {!hasSearched ? (
                <div className="flex flex-col h-[60vh] justify-center max-w-2xl mx-auto">
                    <div className="mb-8">
                        <Link href="/" className="text-gray-500 hover:text-gray-900 mb-4 inline-flex items-center text-sm font-medium transition-colors">
                            <i className="fa-solid fa-arrow-left mr-2"></i> Back
                        </Link>
                        <h1 className="text-3xl font-bold mb-3 text-gray-900">Channel Discovery</h1>
                        <p className="text-gray-600 text-lg">Describe the content you want to make, and Sandcastles will create a watchlist with the best channels to use as inspiration.</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm mb-6 transition-shadow focus-within:shadow-md focus-within:border-blue-400">
                        <textarea
                            className="w-full text-gray-900 outline-none resize-none h-32 p-4 rounded-xl text-lg font-normal"
                            placeholder="e.g., I want to find channels about minimalism and home organization..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSearch();
                                }
                            }}
                        ></textarea>
                        <div className="px-4 pb-4 flex justify-end">
                            <button
                                onClick={handleSearch}
                                className={`bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-8 rounded-lg transition-all flex items-center gap-2 ${loading ? 'opacity-80 cursor-wait' : ''}`}
                                disabled={loading}
                            >
                                {loading && <i className="fa-solid fa-spinner fa-spin text-sm"></i>}
                                Discover
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                        <span className="font-medium mr-1">Try:</span>
                        <button onClick={() => setQuery("Lifestyle influencers in UAE")} className="hover:text-blue-600 hover:underline transition-colors">
                            Lifestyle in UAE
                        </button>
                        <span className="text-gray-300">•</span>
                        <button onClick={() => setQuery("Car review channels")} className="hover:text-blue-600 hover:underline transition-colors">
                            Car reviews
                        </button>
                        <span className="text-gray-300">•</span>
                        <button onClick={() => setQuery("Tech tutorials")} className="hover:text-blue-600 hover:underline transition-colors">
                            Tech tutorials
                        </button>
                    </div>
                </div>
            ) : (
                <div>
                    <div className="mb-8">
                        <div className="flex items-center gap-3 mb-1">
                            <button onClick={() => setHasSearched(false)} className="text-gray-400 hover:text-gray-600 transition-colors md:hidden">
                                <i className="fa-solid fa-arrow-left"></i>
                            </button>
                            <h1 className="text-3xl font-bold text-gray-900">{results.length > 0 ? (query.length > 40 ? 'Search Results' : query) : 'No results found'}</h1>
                        </div>
                        <p className="text-gray-500 text-base">{results.length} channels in watchlist</p>
                    </div>

                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">

                        {results.length > 0 && (
                            <div className="flex w-full justify-between items-center">
                                <div className="flex gap-3">
                                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors shadow-sm">
                                        <i className="fa-regular fa-circle-play text-sm"></i> Explore videos
                                    </button>

                                    <div className="relative group">
                                        <button className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
                                            Actions <i className="fa-solid fa-chevron-down text-gray-400 text-xs ml-1"></i>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                                    <button className="px-5 py-2 hover:bg-gray-50 text-gray-900 text-sm font-medium border-r border-gray-200 flex items-center gap-2 bg-white">
                                        <i className="fa-solid fa-bars-staggered text-xs"></i> Skim
                                    </button>
                                    <button className="px-5 py-2 bg-gray-50 text-gray-400 text-sm font-medium flex items-center gap-2 cursor-not-allowed">
                                        <i className="fa-solid fa-layer-group text-xs"></i> Deep dive
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {results.length > 0 ? (
                        <div className="flex flex-col gap-3">
                            {results.map((channel) => (
                                <div key={channel.id} className="bg-white border border-gray-200 rounded-xl p-5 hover:border-gray-300 transition-all hover:shadow-sm relative">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-3 items-start flex-1">
                                            <div className="relative w-11 h-11 flex-shrink-0">
                                                <img src={channel.avatar} alt={channel.name} className="w-11 h-11 rounded-full object-cover" referrerPolicy="no-referrer" />
                                                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                                                    <i className="fa-brands fa-youtube text-red-600 text-[10px]"></i>
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-gray-900 text-[15px] leading-tight mb-0.5">{channel.name}</h3>
                                                <div className="text-[11px] text-gray-500 flex items-center gap-1.5 flex-wrap">
                                                    <span className="text-gray-600">{formatNumber(channel.followers)} followers</span>
                                                    <span className="text-gray-300">•</span>
                                                    <span className="text-gray-600">{formatNumber(channel.views)} views</span>
                                                    <span className="text-gray-300">•</span>
                                                    <span className="text-gray-600">{channel.outliers} outliers</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 items-center ml-3">
                                            <button className="text-gray-400 hover:text-gray-600 transition-colors p-1">
                                                <i className="fa-regular fa-circle-play text-base"></i>
                                            </button>
                                            <label className="flex items-center justify-center cursor-pointer">
                                                <input type="checkbox" className="w-4 h-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500 cursor-pointer" />
                                            </label>
                                        </div>
                                    </div>

                                    <p className="text-gray-600 text-[13px] mb-3 leading-relaxed line-clamp-2">
                                        {channel.bio}
                                    </p>

                                    <div className="flex flex-wrap gap-1.5 items-center">
                                        <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wide mr-0.5">Popular topics:</span>
                                        {channel.topics && channel.topics.map((topic, idx) => (
                                            <span key={idx} className="bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 font-medium hover:bg-blue-100 transition-colors cursor-default">
                                                <i className="fa-solid fa-arrow-trend-up text-[9px]"></i> {topic}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                            <i className="fa-solid fa-magnifying-glass text-gray-300 text-4xl mb-4"></i>
                            <h3 className="text-lg font-medium text-gray-900 mb-1">No channels found</h3>
                            <p className="text-gray-500 max-w-md text-center">
                                We couldn't find any channels matching "<strong>{query}</strong>". <br />
                                Try a different search term or browse suggested topics above.
                            </p>
                            <button
                                onClick={() => { setQuery('Lifestyle influencers'); handleSearch(); }}
                                className="mt-6 text-blue-600 font-medium hover:underline"
                            >
                                Show me an example
                            </button>
                        </div>
                    )}

                    {/* Invisible overlay for closing dropdowns when clicking outside */}
                    {actionsOpenId && (
                        <div className="fixed inset-0 z-10" onClick={() => setActionsOpenId(null)}></div>
                    )}
                </div>
            )}
        </div>
    );
}
