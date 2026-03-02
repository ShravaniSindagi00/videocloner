'use client';
import { useState } from 'react';
import ChannelCard from './ChannelCard';

export default function SearchResults({ results, query, setHasSearched, onAdd, onFindSimilar, addedChannels = {} }) {
    const [isBackHovered, setIsBackHovered] = useState(false);
    const [platformFilter, setPlatformFilter] = useState('all');
    const [minFollowers, setMinFollowers] = useState(0);
    const [hoveredPlatform, setHoveredPlatform] = useState(null);
    const [resetButtonHovered, setResetButtonHovered] = useState(false);
    const [selectFocused, setSelectFocused] = useState(false);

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

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Reset page when filters or results change
    useState(() => {
        setCurrentPage(1);
    }, [results, platformFilter, minFollowers]);

    const totalPages = Math.ceil(filteredResults.length / itemsPerPage);
    const paginatedResults = filteredResults.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handlePageChange = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div>
            <style jsx>{`
                .filter-bar {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: flex-end;
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                    padding: 1.25rem;
                    background-color: white;
                    border: 2px solid #3b82f6;
                    border-radius: 1rem;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                    animation: fadeIn 0.5s ease-in;
                    position: relative;
                    z-index: 10;
                }

                .filter-item {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                }

                .reset-filters-btn {
                    font-size: 0.75rem;
                    font-weight: 700;
                    margin-bottom: 0.5rem;
                    transition: color 0.2s;
                    display: flex;
                    align-items: center;
                    gap: 0.25rem;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                }

                .sort-by-container {
                    margin-left: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                }

                /* Tablet: 768px - 1023px */
                @media (max-width: 1023px) and (min-width: 768px) {
                    .filter-bar {
                        gap: 1.25rem;
                        padding: 1rem;
                    }

                    .sort-by-container {
                        margin-left: 0;
                        width: 100%;
                    }
                }

                /* Mobile: 480px - 767px */
                @media (max-width: 767px) and (min-width: 480px) {
                    .filter-bar {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 1rem;
                        padding: 1rem;
                    }

                    .filter-item {
                        width: 100%;
                    }

                    .sort-by-container {
                        margin-left: 0;
                        width: 100%;
                    }

                    .reset-filters-btn {
                        align-self: flex-start;
                        margin-bottom: 0;
                    }
                }

                /* Small Mobile: ≤ 479px */
                @media (max-width: 479px) {
                    .filter-bar {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 0.875rem;
                        padding: 0.875rem;
                    }

                    .filter-item {
                        width: 100%;
                    }

                    .sort-by-container {
                        margin-left: 0;
                        width: 100%;
                    }

                    .reset-filters-btn {
                        align-self: flex-start;
                        margin-bottom: 0;
                        font-size: 0.6875rem;
                    }
                }
            `}</style>
            {/* Results header */}
            <div style={styles.container}>
                <div style={styles.headerRow}>
                    <button
                        onClick={() => setHasSearched(false)}
                        style={{
                            ...styles.backButton,
                            display: window.innerWidth >= 768 ? 'none' : 'block'
                        }}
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
                    Found {filteredResults.length} creators matching your criteria
                </p>
            </div>

            {/* Filter Bar */}
            {results.length > 0 && (
                <div className="filter-bar">
                    <div className="filter-item">
                        <label style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            color: '#9ca3af',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em',
                            paddingLeft: '0.25rem'
                        }}>Platform</label>
                        <div style={{
                            display: 'flex',
                            gap: '0.375rem',
                            padding: '0.25rem',
                            backgroundColor: '#f9fafb',
                            borderRadius: '0.5rem'
                        }}>
                            {['all', 'youtube', 'tiktok', 'instagram'].map(p => (
                                <button
                                    key={p}
                                    onClick={() => setPlatformFilter(p)}
                                    onMouseEnter={() => setHoveredPlatform(p)}
                                    onMouseLeave={() => setHoveredPlatform(null)}
                                    style={{
                                        padding: '0.375rem 1rem',
                                        borderRadius: '0.375rem',
                                        fontSize: '0.75rem',
                                        fontWeight: '700',
                                        textTransform: 'capitalize',
                                        transition: 'all 0.2s',
                                        backgroundColor: platformFilter === p ? 'white' : 'transparent',
                                        color: platformFilter === p ? 'black' : (hoveredPlatform === p ? '#4b5563' : '#9ca3af'),
                                        boxShadow: platformFilter === p ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="filter-item">
                        <label style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            color: '#9ca3af',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em',
                            paddingLeft: '0.25rem'
                        }}>Min Followers</label>
                        <select
                            value={minFollowers}
                            onChange={(e) => setMinFollowers(Number(e.target.value))}
                            onFocus={() => setSelectFocused(true)}
                            onBlur={() => setSelectFocused(false)}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                backgroundColor: selectFocused ? 'white' : '#f9fafb',
                                border: selectFocused ? '1px solid #bfdbfe' : '1px solid transparent',
                                outline: 'none',
                                transition: 'all 0.2s',
                                cursor: 'pointer'
                            }}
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
                            onMouseEnter={() => setResetButtonHovered(true)}
                            onMouseLeave={() => setResetButtonHovered(false)}
                            className="reset-filters-btn"
                            style={{
                                color: resetButtonHovered ? '#7c3aed' : '#9333ea',
                            }}
                        >
                            <i className="fa-solid fa-rotate-left"></i> Reset
                        </button>
                    )}

                    <div className="sort-by-container">
                        <label style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            color: '#9ca3af',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em',
                            textAlign: 'right',
                            paddingRight: '0.25rem'
                        }}>Sort by</label>
                        <div style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            backgroundColor: '#f9fafb',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}>
                            Followers <i className="fa-solid fa-arrow-down-short-wide" style={{ color: '#9333ea' }}></i>
                        </div>
                    </div>
                </div>
            )}

            {/* Results */}
            {filteredResults.length > 0 ? (
                <>
                    <div style={styles.resultsList}>
                        {paginatedResults.map((channel) => (
                            <ChannelCard
                                key={channel.id || `${channel.platform}-${channel.name}`}
                                channel={channel}
                                onAdd={onAdd}
                                isAdded={addedChannels[channel.id]}
                                onFindSimilar={() => onFindSimilar(channel)}
                            />
                        ))}
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginTop: '2rem',
                            padding: '1rem'
                        }}>
                            <button
                                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: '0.5rem',
                                    backgroundColor: currentPage === 1 ? '#f3f4f6' : 'white',
                                    color: currentPage === 1 ? '#9ca3af' : '#111827',
                                    border: '1px solid #e5e7eb',
                                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                    fontWeight: '600',
                                    fontSize: '0.875rem'
                                }}
                            >
                                Previous
                            </button>

                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    key={i + 1}
                                    onClick={() => handlePageChange(i + 1)}
                                    style={{
                                        width: '2.5rem',
                                        height: '2.5rem',
                                        borderRadius: '0.5rem',
                                        backgroundColor: currentPage === i + 1 ? '#3b82f6' : 'white',
                                        color: currentPage === i + 1 ? 'white' : '#4b5563',
                                        border: currentPage === i + 1 ? 'none' : '1px solid #e5e7eb',
                                        cursor: 'pointer',
                                        fontWeight: '600',
                                        fontSize: '0.875rem'
                                    }}
                                >
                                    {i + 1}
                                </button>
                            ))}

                            <button
                                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: '0.5rem',
                                    backgroundColor: currentPage === totalPages ? '#f3f4f6' : 'white',
                                    color: currentPage === totalPages ? '#9ca3af' : '#111827',
                                    border: '1px solid #e5e7eb',
                                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                    fontWeight: '600',
                                    fontSize: '0.875rem'
                                }}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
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
