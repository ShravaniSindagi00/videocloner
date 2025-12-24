'use client';
import { useState } from 'react';
import { formatNumber } from '@/lib/utils';
import BrandSafetyCard from '@/components/BrandSafetyCard';

export default function ChannelCard({ channel, onAdd, isAdded, onFindSimilar }) {
    const [isCardHovered, setIsCardHovered] = useState(false);
    const [isAddHovered, setIsAddHovered] = useState(false);
    const [isSimilarHovered, setIsSimilarHovered] = useState(false);
    const [hoveredTopicIndex, setHoveredTopicIndex] = useState(null);

    const styles = {
        card: {
            backgroundColor: 'white',
            border: `1px solid ${isCardHovered ? '#d1d5db' : '#f3f4f6'}`,
            borderRadius: '1rem',
            padding: '1.5rem',
            transition: 'all 0.3s ease',
            boxShadow: isCardHovered
                ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                : '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
        },
        headerContainer: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1rem',
        },
        avatarSection: {
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-start',
        },
        avatarWrapper: {
            position: 'relative',
            flexShrink: 0,
        },
        avatar: {
            width: '3.5rem',
            height: '3.5rem',
            borderRadius: '9999px',
            objectFit: 'cover',
            border: '1px solid #f3f4f6',
        },
        platformIconWrapper: {
            position: 'absolute',
            bottom: '-0.25rem',
            right: '-0.25rem',
            backgroundColor: 'white',
            padding: '0.125rem',
            borderRadius: '9999px',
        },
        platformIcon: {
            color: '#dc2626',
            fontSize: '14px',
            lineHeight: 1,
        },
        infoSection: {
            minWidth: 0,
        },
        title: {
            fontWeight: 700,
            color: '#111827',
            fontSize: '1rem',
            marginBottom: '0.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
        verifiedIcon: {
            color: '#3b82f6',
            fontSize: '0.75rem',
        },
        statsRow: {
            fontSize: '0.875rem',
            color: '#6b7280',
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            fontWeight: 500,
            flexWrap: 'wrap',
        },
        statValue: {
            color: '#111827',
            fontWeight: 600,
        },
        dotSeparator: {
            color: '#d1d5db',
        },
        actionsSection: {
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            flexShrink: 0,
        },
        addButton: {
            height: '2.25rem',
            paddingLeft: '1rem',
            paddingRight: '1rem',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            transition: 'all 0.15s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.375rem',
            cursor: isAdded ? 'default' : 'pointer',
            border: isAdded ? '1px solid #bbf7d0' : 'none',
            backgroundColor: isAdded ? '#f0fdf4' : (isAddHovered ? '#1f2937' : '#000000'),
            color: isAdded ? '#16a34a' : 'white',
            boxShadow: !isAdded ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none',
        },
        similarButton: {
            height: '2.25rem',
            width: '100%',
            paddingLeft: '0.5rem',
            paddingRight: '0.5rem',
            borderRadius: '0.5rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            transition: 'all 0.15s ease',
            border: `1px solid ${isSimilarHovered ? '#e5e7eb' : 'transparent'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isSimilarHovered ? '#f3f4f6' : 'transparent',
            color: isSimilarHovered ? '#2563eb' : '#6b7280',
            cursor: 'pointer',
        },
        brandSafetyWrapper: {
            marginBottom: '1rem',
        },
        bio: {
            color: '#4b5563',
            fontSize: '0.875rem',
            marginBottom: '1.25rem',
            lineHeight: 1.625,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
        },
        footer: {
            marginTop: 'auto',
        },
        topicsContainer: {
            display: 'flex',
            backgroundColor: 'rgba(249, 250, 251, 0.5)',
            padding: '0.75rem',
            borderRadius: '0.75rem',
            gap: '0.75rem',
            alignItems: 'center',
            overflowX: 'auto',
            scrollbarWidth: 'none',
        },
        topicsLabel: {
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#9ca3af',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            flexShrink: 0,
        },
        topicsList: {
            display: 'flex',
            gap: '0.5rem',
        },
        topicTag: (index) => ({
            backgroundColor: hoveredTopicIndex === index ? '#dbeafe' : '#eff6ff',
            color: '#2563eb',
            fontSize: '0.75rem',
            padding: '0.375rem 0.625rem',
            borderRadius: '0.5rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            transition: 'background-color 150ms',
        }),
        topicIcon: {
            fontSize: '10px',
            opacity: 0.7,
        },
    };

    return (
        <div
            style={styles.card}
            onMouseEnter={() => setIsCardHovered(true)}
            onMouseLeave={() => setIsCardHovered(false)}
        >
            <div style={styles.headerContainer}>
                <div style={styles.avatarSection}>
                    <div style={styles.avatarWrapper}>
                        <img
                            src={channel.avatar}
                            alt={channel.name}
                            style={styles.avatar}
                            referrerPolicy="no-referrer"
                        />
                        <div style={styles.platformIconWrapper}>
                            <div style={styles.platformIcon}>
                                <i className="fa-brands fa-youtube"></i>
                            </div>
                        </div>
                    </div>

                    <div style={styles.infoSection}>
                        <h3 style={styles.title}>
                            {channel.name}
                            {channel.isVerified && <i className="fa-solid fa-circle-check" style={styles.verifiedIcon}></i>}
                        </h3>

                        <div style={styles.statsRow}>
                            <span style={styles.statValue}>{formatNumber(channel.followers)}</span> followers
                            <span style={styles.dotSeparator}>•</span>
                            <span style={styles.statValue}>{formatNumber(channel.views)}</span> views
                        </div>
                    </div>
                </div>

                <div style={styles.actionsSection}>
                    <button
                        onClick={() => onAdd(channel)}
                        disabled={isAdded}
                        style={styles.addButton}
                        onMouseEnter={() => setIsAddHovered(true)}
                        onMouseLeave={() => setIsAddHovered(false)}
                    >
                        {isAdded ? (
                            <><i className="fa-solid fa-check"></i> Added</>
                        ) : (
                            <><i className="fa-solid fa-plus"></i> Add</>
                        )}
                    </button>
                    <button
                        onClick={() => onFindSimilar(channel)}
                        title="Find Similar Channels"
                        style={styles.similarButton}
                        onMouseEnter={() => setIsSimilarHovered(true)}
                        onMouseLeave={() => setIsSimilarHovered(false)}
                    >
                        <i className="fa-solid fa-magnifying-glass-chart" style={{ marginRight: '0.25rem' }}></i> Lookalikes
                    </button>
                </div>
            </div>

            <div style={styles.brandSafetyWrapper}>
                <BrandSafetyCard channel={channel} />
            </div>

            <p style={styles.bio}>
                {channel.bio}
            </p>

            <div style={styles.footer}>
                {channel.topics && channel.topics.length > 0 && (
                    <div style={styles.topicsContainer} className="no-scrollbar">
                        <span style={styles.topicsLabel}>
                            Popular topics:
                        </span>
                        <div style={styles.topicsList}>
                            {channel.topics.map((topic, idx) => (
                                <span
                                    key={idx}
                                    style={styles.topicTag(idx)}
                                    onMouseEnter={() => setHoveredTopicIndex(idx)}
                                    onMouseLeave={() => setHoveredTopicIndex(null)}
                                >
                                    <i className="fa-solid fa-arrow-trend-up" style={styles.topicIcon}></i>
                                    {topic}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
