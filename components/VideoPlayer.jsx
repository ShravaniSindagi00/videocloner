'use client';   
import { useState } from 'react';

export default function VideoPlayer({ video, useStandardImg, analysis, analysisLoading }) {
    const [isHovered, setIsHovered] = useState(false);

    const containerStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
    };

    const playerWrapperStyle = {
        backgroundColor: 'black',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        position: 'relative',
        aspectRatio: video.platform === 'tiktok' || video.platform === 'instagram' ? '9/16' : '16/9',
    };

    const overlayStyle = {
        position: 'relative',
        width: '100%',
        height: '100%',
        cursor: 'pointer',
    };

    const imageStyle = {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        opacity: isHovered ? 0.6 : 0.8,
        transition: 'opacity 0.2s ease-in-out',
    };

    const centerIconContainerStyle = {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    };

    const playButtonStyle = {
        width: '64px',
        height: '64px',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(4px)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    };

    const externalLinkBadgeStyle = {
        position: 'absolute',
        bottom: '16px',
        left: '16px',
        color: 'white',
        fontSize: '12px',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        padding: '4px 8px',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
    };

    return (
        <div style={containerStyle}>
            <div style={playerWrapperStyle}>
                {video.platform === 'youtube' || video.platform === 'instagram' ? (
                    <iframe
                        width="100%"
                        height="100%"
                        src={video.platform === 'youtube' ? `https://www.youtube.com/embed/${video.id}` : `https://www.instagram.com/reel/${video.id}/embed/`}
                        frameBorder="0"
                        scrolling="no"
                        allowFullScreen
                        style={{ borderRadius: '12px', width: '100%', height: '100%', overflow: 'hidden' }}
                    />
                ) : video.platform === 'tiktok' ? (
                    <iframe
                        name="__tt_embed__v_7295466874932628768"
                        width="100%"
                        height="100%"
                        src={`https://www.tiktok.com/player/v1/${video.id}?music_info=1&description=1`}
                        frameBorder="0"
                        scrolling="no"
                        allowFullScreen
                        style={{ borderRadius: '12px', width: '100%', height: '100%', overflow: 'hidden' }}
                    />
                ) : (
                    // Fallback for other platforms or if embedding fails
                    <div
                        style={overlayStyle}
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                        onClick={() => {
                            let url = '';
                             if (video.platform === 'instagram') {
                                // Instagram format: https://www.instagram.com/reel/<code>/
                                url = `https://www.instagram.com/reel/${video.id}/`;
                            }
                            if (url) window.open(url, '_blank');
                        }}
                    >
                        <img
                            src={useStandardImg ? `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}` : video.thumbnail}
                            style={imageStyle}
                            referrerPolicy="no-referrer"
                            alt="Video thumbnail"
                        />
                         <div style={centerIconContainerStyle}>
                            <div style={playButtonStyle}>
                                <i className="fa-solid fa-play" style={{ color: 'white', fontSize: '24px', marginLeft: '4px' }}></i>
                            </div>
                        </div>
                        <div style={externalLinkBadgeStyle}>
                            Play in new tab <i className="fa-solid fa-external-link-alt"></i>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}