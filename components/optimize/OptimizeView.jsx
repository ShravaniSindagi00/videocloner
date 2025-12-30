'use client';

import { useState, useEffect } from 'react';
import VideoGridCard from './VideoGridCard';
import OptimizationModal from './OptimizationModal';

export default function OptimizeView() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('videos'); // 'videos' or 'shorts'
    const [selectedVideo, setSelectedVideo] = useState(null);

    useEffect(() => {
        // Fetch videos from our audit/videos API
        fetchVideos();
    }, []);

    const fetchVideos = async () => {
        try {
            const res = await fetch('/api/youtube/audit'); // Reusing this for now to get video list
            const json = await res.json();
            if (json.videos) {
                setVideos(json.videos);
            }
        } catch (e) {
            console.error("Failed to fetch videos", e);
        } finally {
            setLoading(false);
        }
    };

    // Helper to parse ISO 8601 duration (PT1M30S) to seconds
    const parseDuration = (duration) => {
        if (!duration) return 0;
        const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
        const hours = (parseInt(match?.[1]) || 0);
        const minutes = (parseInt(match?.[2]) || 0);
        const seconds = (parseInt(match?.[3]) || 0);
        return (hours * 3600) + (minutes * 60) + seconds;
    };

    const filteredVideos = videos.filter(v => {
        // If contentDetails is missing (e.g. legacy data), default to 'video'
        if (!v.contentDetails?.duration) return filter === 'videos';

        const seconds = parseDuration(v.contentDetails.duration);
        const isShort = seconds <= 60; // Standard YouTube Short definition

        return filter === 'shorts' ? isShort : !isShort;
    });

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '24px' }}>Optimize</h1>

            {/* Search Bar */}
            <div style={{ position: 'relative', marginBottom: '32px' }}>
                <input
                    type="text"
                    placeholder="Search videos"
                    style={{
                        width: '100%',
                        padding: '16px 20px',
                        paddingRight: '60px',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb',
                        background: 'white',
                        fontSize: '16px',
                        color: '#111827',
                        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                    }}
                />
                <button style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: '#2563eb',
                    border: 'none',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    color: 'white',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <i className="fa-solid fa-magnifying-glass"></i>
                </button>
            </div>

            {/* Controls Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ background: '#e5e7eb', borderRadius: '8px', padding: '4px', display: 'flex' }}>
                    <button
                        onClick={() => setFilter('videos')}
                        style={{
                            padding: '8px 16px',
                            border: 'none',
                            background: filter === 'videos' ? 'white' : 'transparent',
                            borderRadius: '6px',
                            color: filter === 'videos' ? '#111827' : '#6b7280',
                            fontWeight: '600',
                            cursor: 'pointer',
                            boxShadow: filter === 'videos' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'
                        }}
                    >
                        <i className="fa-brands fa-youtube"></i> Videos
                    </button>
                    <button
                        onClick={() => setFilter('shorts')}
                        style={{
                            padding: '8px 16px',
                            border: 'none',
                            background: filter === 'shorts' ? 'white' : 'transparent',
                            borderRadius: '6px',
                            color: filter === 'shorts' ? '#111827' : '#6b7280',
                            fontWeight: '600',
                            cursor: 'pointer',
                            boxShadow: filter === 'shorts' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'
                        }}
                    >
                        <i className="fa-solid fa-bolt"></i> Shorts
                    </button>
                </div>

                <div style={{
                    background: '#2563eb',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <i className="fa-solid fa-cloud-arrow-up"></i> vidIQ Viral Review
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '24px'
                }}>
                    {filteredVideos.map(video => (
                        <VideoGridCard
                            key={video.id}
                            video={video}
                            onClick={(v) => setSelectedVideo(v)}
                        />
                    ))}
                    {/* Add Mocks if empty for demo */}
                    {filteredVideos.length === 0 && !loading && (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', color: '#6b7280', padding: '40px' }}>
                            No {filter} found in recent uploads.
                        </div>
                    )}
                </div>
            )}

            {/* Modal */}
            {selectedVideo && (
                <OptimizationModal
                    video={selectedVideo}
                    onClose={() => setSelectedVideo(null)}
                />
            )}
        </div>
    );
}
