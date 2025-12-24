'use client';
import { useState } from 'react';
import ChannelCard from './ChannelCard';

export default function SearchResults({ results, query, setHasSearched, onAdd, onFindSimilar, addedChannels = {} }) {
    const [isBackHovered, setIsBackHovered] = useState(false);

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

                    <h1 style={styles.title}>
                        {results.length > 0
                            ? query.length > 40
                                ? "Search Results"
                                : query
                            : "No results found"}
                    </h1>
                </div>

                <p style={styles.subtitle}>
                    {results.length} channels in watchlist
                </p>
            </div>

            {/* Results */}
            {results.length > 0 ? (
                <div style={styles.resultsList}>
                    {results.map((channel) => (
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
                        No channels found
                    </h3>
                    <p style={styles.emptyText}>
                        We couldn't find any channels matching{" "}
                        <strong>{query}</strong>.
                    </p>
                </div>
            )}
        </div>
    );
}
