import { useState } from 'react';

export default function SearchForm({ query, setQuery, handleSearch, loading }) {
    const [textareaFocused, setTextareaFocused] = useState(false);
    const [tryButtonHovered, setTryButtonHovered] = useState(false);
    const [discoverButtonHovered, setDiscoverButtonHovered] = useState(false);
    const [discoverButtonActive, setDiscoverButtonActive] = useState(false);

    return (
        <div className="search-form-container">
            <style jsx>{`
                .search-form-container {
                    display: flex;
                    flex-direction: column;
                    gap: 1.5rem;
                    width: 100%;
                }

                .bottom-section {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    justify-content: space-between;
                    color: #374151;
                    gap: 1rem;
                    min-height: 3rem;
                }

                /* Very Small Mobile: 300px - 500px */
                @media (max-width: 500px) {
                    .search-form-container {
                        gap: 1.25rem;
                    }

                    .bottom-section {
                        gap: 1.5rem;
                        margin-bottom: 1.5rem;
                    }
                }

                /* Extra Small: ≤ 360px */
                @media (max-width: 360px) {
                    .bottom-section {
                        gap: 1.75rem;
                        margin-bottom: 2rem;
                    }
                }
            `}</style>
            <div style={{
                backgroundColor: 'white',
                border: `1px solid ${textareaFocused ? '#3b82f6' : '#e5e7eb'}`,
                borderRadius: '0.75rem',
                transition: 'border-color 0.2s',
                width: '100%'
            }}>
                <textarea
                    style={{
                        width: '100%',
                        height: '12rem',
                        fontSize: '15px',
                        padding: '20px',
                        color: '#111827',
                        backgroundColor: 'transparent',
                        outline: 'none',
                        resize: 'none',
                        borderRadius: '0.5rem',
                        border: 'none'
                    }}
                    placeholder="What do you want to make content about? The more detail you provide..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setTextareaFocused(true)}
                    onBlur={() => setTextareaFocused(false)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSearch();
                        }
                    }}
                />
            </div>
            <div className="bottom-section">
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                    fontSize: '1.125rem'
                }}>
                    <span style={{ fontWeight: '500' }}>Try:</span>
                    <button
                        onClick={() =>
                            setQuery("Plant care troubleshooting guides for indoor gardening enthusiasts")
                        }
                        onMouseEnter={() => setTryButtonHovered(true)}
                        onMouseLeave={() => setTryButtonHovered(false)}
                        style={{
                            color: '#1f2937',
                            backgroundColor: tryButtonHovered ? '#e5e7eb' : 'transparent',
                            borderRadius: '0.25rem',
                            padding: '0.5rem 1rem',
                            transition: 'background-color 0.2s',
                            fontSize: '1rem',
                            border: 'none',
                            cursor: 'pointer'
                        }}
                    >
                        Plant care troubleshooting guides for indoor gardening enthusiasts
                    </button>
                </div>
                <button
                    onClick={handleSearch}
                    disabled={loading}
                    onMouseEnter={() => setDiscoverButtonHovered(true)}
                    onMouseLeave={() => setDiscoverButtonHovered(false)}
                    onMouseDown={() => setDiscoverButtonActive(true)}
                    onMouseUp={() => setDiscoverButtonActive(false)}
                    style={{
                        height: "45px",
                        width: "150px",
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        padding: '0.75rem 2rem',
                        fontSize: '1rem',
                        fontWeight: '600',
                        color: 'white',
                        borderRadius: '0.375rem',
                        backgroundColor: loading ? '#5b21b6' : (discoverButtonHovered ? '#6d28d9' : '#5b21b6'),
                        boxShadow: discoverButtonHovered ? '0 8px 20px rgba(124, 58, 237, 0.35)' : '0 8px 20px rgba(124, 58, 237, 0.25)',
                        transition: 'all 0.25s ease',
                        border: 'none',
                        outline: 'none',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'wait' : (loading ? 'not-allowed' : 'pointer'),
                        transform: discoverButtonActive ? 'scale(0.98)' : (discoverButtonHovered ? 'translateY(-2px)' : 'scale(1)')
                    }}
                >
                    {loading && <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '0.875rem' }}></i>}
                    Discover
                </button>
            </div>
        </div>
    );
}
