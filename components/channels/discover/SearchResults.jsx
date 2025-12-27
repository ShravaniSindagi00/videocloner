'use client';
import { useState } from 'react';
import ChannelCard from './ChannelCard';

export default function SearchResults({ results, query, setHasSearched, onAdd, onFindSimilar, addedChannels = {} }) {
    const [isBackHovered, setIsBackHovered] = useState(false);
    const [platformFilter, setPlatformFilter] = useState('all');
    const [minFollowers, setMinFollowers] = useState(0);

    console.log(`[SearchResults] Rendering ${results.length} results. Platform: ${platformFilter}, MinFollowers: ${minFollowers}`);

    const filteredResults = results
        .filter(c => platformFilter === 'all' || c.platform === platformFilter)
        .filter(c => {
            const followers = c.followers || c.subscriberCount || 0;
            return followers >= minFollowers;
        });

    const styles = {
        container: {
            marginBottom: '2rem',
        },
        headerRow: {
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '0.25rem',
        },
        backButton: {
            color: isBackHovered ? '#4b5563' : '#9ca3af',
            transition: 'color 150ms',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
        },
        title: {
            fontSize: '1.875rem',
            lineHeight: '2.25rem',
            fontWeight: 600,
            color: '#111827',
            margin: 0,
        },
        subtitle: {
            color: '#6b7280',
            fontSize: '1rem',
            lineHeight: '1.5rem',
            margin: 0,
        },
        resultsList: {
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
        },
        emptyState: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: '5rem',
            paddingBottom: '5rem',
            backgroundColor: '#f9fafb',
            borderRadius: '0.75rem',
            border: '1px dashed #d1d5db',
        },
        emptyTitle: {
            fontSize: '1.125rem',
            lineHeight: '1.75rem',
            fontWeight: 500,
            color: '#111827',
            marginBottom: '0.25rem',
            marginTop: 0,
        },
        emptyText: {
            color: '#6b7280',
            textAlign: 'center',
            maxWidth: '28rem',
            margin: 0,
        }
    };

    return (
        <div>
            {/* Results header */}
            <div style={styles.container}>
                <div style={styles.headerRow}>
                    <button
                        onClick={() => setHasSearched(false)}
                        style={styles.backButton}
                        className="md:hidden"
                        onMouseEnter={() => setIsBackHovered(true)}
                        onMouseLeave={() => setIsBackHovered(false)}
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                    </button>

                    <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', margin: 0 }}>
                        {results.length > 0
                            ? query.length > 40
                                ? "Search Results"
                                : `Results for "${query}"`
                            : "No results found"}
                    </h1>
                </div>

                <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>
                    Found {results.length} creators matching your criteria
                </p>
            </div>

            {/* Filter Bar */}
            {results.length > 0 && (
                <div
                    className="flex flex-wrap items-end gap-6 mb-8 p-5 bg-white border-2 border-blue-500 rounded-2xl shadow-lg animate-fade-in"
                    style={{ position: 'relative', zIndex: 10 }}
                >
                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Platform</label>
                        <div className="flex gap-1.5 p-1 bg-gray-50 rounded-lg">
                            {['all', 'youtube', 'tiktok', 'instagram'].map(p => (
                                <button
                                    key={p}
                                    onClick={() => setPlatformFilter(p)}
                                    className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition-all ${platformFilter === p ? 'bg-white text-black shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Min Followers</label>
                        <select
                            value={minFollowers}
                            onChange={(e) => setMinFollowers(Number(e.target.value))}
                            className="px-4 py-2 rounded-lg text-xs font-bold bg-gray-50 border border-transparent focus:bg-white focus:border-blue-200 outline-none transition-all cursor-pointer"
                        >
                            <option value={0}>Any Followers</option>
                            <option value={10000}>10k+</option>
                            <option value={50000}>50k+</option>
                            <option value={100000}>100k+</option>
                            <option value={500000}>500k+</option>
                            <option value={1000000}>1M+</option>
                        </select>
                    </div>

                    {(platformFilter !== 'all' || minFollowers > 0) && (
                        <button
                            onClick={() => { setPlatformFilter('all'); setMinFollowers(0); }}
                            className="text-xs font-bold text-blue-600 hover:text-blue-700 mb-2 transition-colors flex items-center gap-1"
                        >
                            <i className="fa-solid fa-rotate-left"></i> Reset
                        </button>
                    )}

                    <div className="ml-auto flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right pr-1">Sort by</label>
                        <div className="px-4 py-2 rounded-lg text-xs font-bold bg-gray-50 flex items-center gap-2">
                            Followers <i className="fa-solid fa-arrow-down-short-wide text-blue-500"></i>
                        </div>
                    </div>
                </div>
            )}

            {/* Results */}
            {filteredResults.length > 0 ? (
                <div style={styles.resultsList}>
                    {filteredResults.map((channel) => (
                        <ChannelCard
                            key={channel.id}
                            channel={channel}
                            onAdd={onAdd}
                            isAdded={addedChannels[channel.id]}
                            onFindSimilar={() => onFindSimilar(channel)}
                        />
                    ))}
                </div>
            ) : (
                <div style={styles.emptyState}>
                    <h3 style={styles.emptyTitle}>
                        {results.length > 0 ? "No matches for these filters" : "No channels found"}
                    </h3>
                    <p style={styles.emptyText}>
                        {results.length > 0
                            ? "Try adjusting your filters to see more results."
                            : `We couldn't find any channels matching "${query}".`}
                    </p>
                </div>
            )}
        </div>
    );
}
