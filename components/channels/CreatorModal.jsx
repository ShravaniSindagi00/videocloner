'use client';

import { formatNumber } from '@/lib/utils';
import { useState, useEffect } from 'react';

export default function CreatorModal({ isOpen, onClose, creator, watchlists = [], onAddToWatchlist, onExplore }) {
    const [selectedWatchlist, setSelectedWatchlist] = useState('');
    const [isCreatingNew, setIsCreatingNew] = useState(false);
    const [newWatchlistName, setNewWatchlistName] = useState('');

    // Close on escape key
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) {
            window.addEventListener('keydown', handleEsc);
        }
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Fallback defaults if creator is null (though should be handled by isOpen check) or missing fields
    const c = creator || {
        name: 'eatingwithtod',
        avatar: 'https://via.placeholder.com/150',
        platform: 'instagram',
        subscriberCount: 2200000,
        profileUrl: '#'
    };

    const platformIcon = c.platform === 'tiktok' ? 'fa-tiktok' :
        c.platform === 'youtube' ? 'fa-youtube' : 'fa-instagram';

    // Platform colors for the icon badge
    const platformColor = c.platform === 'tiktok' ? '#ff0000' :
        c.platform === 'youtube' ? '#ff0000' : '#E1306C'; // Instagram gradient approximation usually pinkish

    const sanitizeUsername = (username) => {
        if (!username) return '';
        return username.replace('@', '').replace(/\s+/g, '');
    };

    const buildChannelUrl = (channel) => {
        if (!channel || !channel.platform) {
            console.log('[CreatorModal] buildChannelUrl: No channel or platform', channel);
            return "#";
        }

        // Debug logging
        console.log('[CreatorModal] buildChannelUrl called with:', {
            id: channel.id,
            name: channel.name,
            platform: channel.platform,
            handle: channel.handle,
            profileUrl: channel.profileUrl
        });

        // Check if explicit profileUrl is provided
        if (channel.profileUrl && channel.profileUrl !== '#') return channel.profileUrl;

        const platform = channel.platform.toLowerCase();

        switch (platform) {
            case "instagram":
                if (channel.handle) {
                    return `https://www.instagram.com/${sanitizeUsername(channel.handle)}/`;
                }
                if (channel.name) {
                    return `https://www.instagram.com/${sanitizeUsername(channel.name)}/`;
                }
                break;

            case "tiktok":
                if (channel.handle) {
                    return `https://www.tiktok.com/@${sanitizeUsername(channel.handle)}`;
                }
                if (channel.name) {
                    return `https://www.tiktok.com/@${sanitizeUsername(channel.name)}`;
                }
                break;

            case "youtube":
                // Priority 1: Direct channel ID (stored as 'id' in database)
                if (channel.id) {
                    return `https://www.youtube.com/channel/${channel.id}`;
                }
                
                // Priority 2: Handle
                if (channel.handle) {
                    return `https://www.youtube.com/@${sanitizeUsername(channel.handle)}`;
                }

                // Priority 3: Search fallback
                if (channel.name) {
                    return `https://www.youtube.com/results?search_query=${encodeURIComponent(channel.name)}`;
                }
                break;
        }

        console.log('[CreatorModal] buildChannelUrl: No valid URL found, returning #');
        return "#";
    };

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.modal} onClick={e => e.stopPropagation()}>

                {/* Header Section */}
                <div style={styles.header}>
                    <div style={styles.userInfo}>
                        <div style={styles.avatarContainer}>
                            <img
                                src={c.avatar
                                    ? (c.avatar.includes('cloudinary.com') || c.avatar.includes('r2.dev') || c.avatar.includes('cdn.emulaince.com') ? c.avatar : `/api/image-proxy?url=${encodeURIComponent(c.avatar)}`)
                                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=random`}
                                alt={c.name}
                                style={styles.avatar}
                                onError={(e) => e.target.src = 'https://via.placeholder.com/64'}
                            />
                            <div style={{ ...styles.platformBadge, background: 'white' }}>
                                {/* Using specific colors for icons */}
                                {/* <i className={`fa-brands ${platformIcon}`} style={{
                                        color: platformColor,
                                        fontSize: '14px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: c.platform === 'instagram' ? 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' : platformColor,
                                        WebkitBackgroundClip: c.platform === 'instagram' ? 'text' : 'initial',
                                        WebkitTextFillColor: c.platform === 'instagram' ? 'transparent' : 'initial',
                                        // Fallback for non-webkit if gradient text doesn't work, though we want the icon itself to be the brand color usually
                                    }}></i> */}
                                {/* Re-implementing icon simpler for reliability: just a colored circle behind white icon or colored icon on white bg. 
                     The image shows a colored icon (Insta gradient) on a white background or the icon itself is the button.
                     Actually looking close at the image: it's the Instagram logo (gradient bg, white icon) or similar.
                 */}
                                {c.platform === 'instagram' ? (
                                    <div style={{
                                        width: '100%', height: '100%', borderRadius: '50%',
                                        background: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        <i className="fa-brands fa-instagram" style={{ color: 'white', fontSize: '10px' }}></i>
                                    </div>
                                ) : (
                                    <i className={`fa-brands ${platformIcon}`} style={{ color: platformColor, fontSize: '16px' }}></i>
                                )}
                            </div>
                        </div>

                        <div style={styles.nameContainer}>
                            <span style={styles.name}>{c.name}</span>
                            <a href={buildChannelUrl(c)} target="_blank" rel="noopener noreferrer" style={styles.externalLink}>
                                <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: '12px' }}></i>
                            </a>
                        </div>
                    </div>

                    <div style={styles.followers}>
                        {formatNumber(c.subscriberCount)} followers
                    </div>
                </div>

                {/* Action Section */}
                <div style={styles.body}>
                    <label style={styles.label}>Add this channel to a watchlist:</label>

                    <div style={styles.selectWrapper}>
                        <select
                            style={styles.select}
                            value={selectedWatchlist}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSelectedWatchlist(val);
                                if (val === 'NEW_WATCHLIST') {
                                    setIsCreatingNew(true);
                                } else {
                                    setIsCreatingNew(false);
                                }
                            }}
                        >
                            <option value="" disabled>Select a watchlist</option>
                            <option value="NEW_WATCHLIST" style={{ fontWeight: '600', color: '#4f46e5' }}>+ Create New Watchlist</option>
                            {watchlists.map((wl, idx) => (
                                <option key={idx} value={wl.id || wl}>{wl.name || wl}</option>
                            ))}
                        </select>
                        <div style={styles.chevron}>
                            <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px', color: '#6b7280' }}></i>
                        </div>
                    </div>

                    {isCreatingNew && (
                        <div style={{ marginTop: '12px', animation: 'fadeIn 0.2s ease-out' }}>
                            <input
                                type="text"
                                placeholder="Enter watchlist name..."
                                value={newWatchlistName}
                                onChange={(e) => setNewWatchlistName(e.target.value)}
                                style={{
                                    ...styles.select,
                                    padding: '10px 12px',
                                    border: '1px solid #818cf8',
                                    boxShadow: '0 0 0 2px rgba(129, 140, 248, 0.1)'
                                }}
                                autoFocus
                            />
                        </div>
                    )}
                </div>

                {/* Footer Buttons */}
                <div style={styles.footer}>
                    <button style={styles.exploreBtn} onClick={() => onExplore && onExplore(c)}>
                        <span style={styles.playIconCircle}>
                            <i className="fa-solid fa-play" style={{ fontSize: '8px', marginLeft: '1px' }}></i>
                        </span>
                        Explore videos
                    </button>

                    <button
                        style={{
                            ...styles.addBtn,
                            opacity: (!selectedWatchlist || (selectedWatchlist === 'NEW_WATCHLIST' && !newWatchlistName.trim())) ? 0.6 : 1,
                            cursor: (!selectedWatchlist || (selectedWatchlist === 'NEW_WATCHLIST' && !newWatchlistName.trim())) ? 'not-allowed' : 'pointer'
                        }}
                        disabled={!selectedWatchlist || (selectedWatchlist === 'NEW_WATCHLIST' && !newWatchlistName.trim())}
                        onClick={() => {
                            const finalWatchlist = selectedWatchlist === 'NEW_WATCHLIST' ? newWatchlistName.trim() : selectedWatchlist;
                            if (onAddToWatchlist && finalWatchlist) {
                                onAddToWatchlist(c, finalWatchlist);
                                // Reset state
                                setSelectedWatchlist('');
                                setIsCreatingNew(false);
                                setNewWatchlistName('');
                            }
                        }}
                    >
                        Add
                    </button>
                </div>

            </div>
        </div>
    );
}

const styles = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        backdropFilter: 'blur(2px)' // Adds a nice subtle effect
    },
    modal: {
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '24px',
        width: '100%',
        maxWidth: '550px', // Looks wide in the screenshot
        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        animation: 'fadeIn 0.2s ease-out'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px'
    },
    userInfo: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    avatarContainer: {
        position: 'relative',
        width: '48px',
        height: '48px'
    },
    avatar: {
        width: '100%',
        height: '100%',
        borderRadius: '50%',
        objectFit: 'cover'
    },
    platformBadge: {
        position: 'absolute',
        bottom: '-2px',
        right: '-2px',
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 0 0 2px white'
    },
    nameContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },
    name: {
        fontWeight: '700',
        fontSize: '16px',
        color: '#111827'
    },
    externalLink: {
        color: '#9ca3af',
        textDecoration: 'none',
        display: 'flex',
        alignItems: 'center'
    },
    followers: {
        color: '#6b7280',
        fontWeight: '500',
        fontSize: '14px'
    },
    body: {
        marginBottom: '32px'
    },
    label: {
        display: 'block',
        fontSize: '14px',
        color: '#6b7280',
        marginBottom: '8px'
    },
    selectWrapper: {
        position: 'relative',
        width: '100%'
    },
    select: {
        width: '100%',
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
        fontSize: '14px',
        color: '#374151',
        appearance: 'none', // Remove default arrow
        backgroundColor: 'white',
        outline: 'none',
        cursor: 'pointer'
    },
    chevron: {
        position: 'absolute',
        right: '12px',
        top: '50%',
        transform: 'translateY(-50%)',
        pointerEvents: 'none'
    },
    footer: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    exploreBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        borderRadius: '6px',
        border: '1px solid #e5e7eb',
        backgroundColor: 'white',
        color: '#111827',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'background-color 0.2s'
    },
    playIconCircle: {
        width: '16px',
        height: '16px',
        borderRadius: '50%',
        backgroundColor: '#6b7280', // Grey circle
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    addBtn: {
        padding: '8px 24px',
        borderRadius: '8px',
        border: 'none',
        backgroundColor: '#818cf8', // Periwinkle/Indigo shade from screenshot
        color: 'white',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        boxShadow: '0 2px 4px rgba(99, 102, 241, 0.2)'
    }
};
