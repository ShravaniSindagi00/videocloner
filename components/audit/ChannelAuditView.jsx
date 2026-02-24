'use client';

import { useState, useEffect } from 'react';
import GoogleAuthButton from '../auth/GoogleAuthButton';
import ScoreGauge from '../ui/ScoreGauge';
import { Storage } from '@/lib/storage';
import AudienceInsights from './AudienceInsights';
import { SmartFeedContent } from '../feed/SmartFeedView';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function ChannelAuditView({ initialTab = 'overview' }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [disconnectDialog, setDisconnectDialog] = useState(false);

    useEffect(() => {
        fetchAuditData();
    }, []);

    const fetchAuditData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/youtube/audit');
            if (res.status === 401) {
                setIsAuthenticated(false);
                setLoading(false);
                return;
            }
            if (!res.ok) throw new Error('Failed to fetch audit');

            const json = await res.json();
            setData(json);
            setIsAuthenticated(true);

            // Sync YouTube data to My Social
            syncToMySocial(json);
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Sync YouTube channel data to My Social storage
    const syncToMySocial = (auditData) => {
        if (!auditData?.channel) return;

        const stats = auditData.channel.stats || {};
        const youtubeData = {
            username: auditData.channel.title,
            displayName: auditData.channel.title,
            avatar: auditData.channel.thumbnail,
            followers: parseInt(stats.subscriberCount) || 0,
            views: parseInt(stats.viewCount) || 0,
            posts: parseInt(stats.videoCount) || 0,
            platform: 'youtube',
            syncedAt: new Date().toISOString()
        };

        // Update sa_real_stats
        const existingStats = Storage.get('sa_real_stats', {});
        existingStats.youtube = youtubeData;
        Storage.set('sa_real_stats', existingStats);

        // Update sa_connections
        const connections = Storage.get('sa_connections', { youtube: false, instagram: false, tiktok: false, twitter: false });
        connections.youtube = true;
        Storage.set('sa_connections', connections);

        console.log('✅ YouTube data synced to My Social:', youtubeData);
    };

    const [activeTab, setActiveTab] = useState(initialTab);

    const handleDisconnect = () => {
        setDisconnectDialog(true);
    };

    const executeDisconnect = () => {
        try {
            // Clear cookie via API or client-side if possible
            document.cookie = 'yt_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            toast.success('Disconnected successfully');
            setTimeout(() => window.location.reload(), 1000);
        } catch (error) {
            console.error('Failed to disconnect:', error);
            toast.error('Failed to disconnect');
        }
    };

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center' }}>
                <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '24px', color: '#2563eb' }}></i>
                <p style={{ marginTop: '16px', color: '#6b7280' }}>Analyzing channel data...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div style={{
                maxWidth: '600px',
                margin: '60px auto',
                textAlign: 'center',
                padding: '40px',
                background: 'white',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}>
                <div style={{
                    width: '80px',
                    height: '80px',
                    background: '#eff6ff',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 24px',
                    color: '#2563eb',
                    fontSize: '32px'
                }}>
                    <i className="fa-solid fa-clipboard-check"></i>
                </div>
                <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '12px' }}>
                    Unlock Channel Audit
                </h2>
                <p style={{ color: '#6b7280', marginBottom: '32px', lineHeight: '1.6' }}>
                    Connect your YouTube channel to get a comprehensive health check, niche analysis, and actionable growth tips based on your real data.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <GoogleAuthButton />
                </div>
            </div>
        );
    }

    if (error) {
        return <div style={{ padding: '20px', color: 'red' }}>Error: {error}</div>;
    }

    return (
        <>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <img
                        src={data.channel.thumbnail}
                        alt="Channel Avatar"
                        style={{ width: '80px', height: '80px', borderRadius: '50%', border: '4px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                    />
                    <div>
                        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>
                            {data.channel.title}
                        </h1>
                        <div style={{ display: 'flex', gap: '16px', color: '#6b7280', fontSize: '14px' }}>
                            <span><i className="fa-solid fa-users"></i> {parseInt(data.channel.stats.subscriberCount).toLocaleString()} Subs</span>
                            <span><i className="fa-solid fa-eye"></i> {parseInt(data.channel.stats.viewCount).toLocaleString()} Views</span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={handleDisconnect}
                    style={{
                        padding: '8px 16px',
                        fontSize: '13px',
                        color: '#ef4444',
                        background: 'white',
                        border: '1px solid #fee2e2',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.2s'
                    }}
                    className="hover:bg-red-50"
                >
                    <i className="fa-solid fa-link-slash"></i>
                    Disconnect
                </button>
            </div>

            {/* Tabs */}
            <div
                style={{
                    display: 'flex',
                    gap: 24,
                    borderBottom: '1px solid #e5e7eb',
                    marginBottom: 32,
                    overflowX: 'auto'
                }}
            >
                <button
                    onClick={() => setActiveTab('overview')}
                    style={{
                        paddingBottom: 16,
                        paddingLeft: 8,
                        paddingRight: 8,
                        fontSize: 14,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: activeTab === 'overview' ? '2px solid #2563eb' : '2px solid transparent',
                        color: activeTab === 'overview' ? '#2563eb' : '#6b7280',
                        cursor: 'pointer',
                        transition: 'color 0.2s ease, border-color 0.2s ease'
                    }}
                >
                    Overview
                </button>

                <button
                    onClick={() => setActiveTab('audience')}
                    style={{
                        paddingBottom: 16,
                        paddingLeft: 8,
                        paddingRight: 8,
                        fontSize: 14,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: activeTab === 'audience' ? '2px solid #2563eb' : '2px solid transparent',
                        color: activeTab === 'audience' ? '#2563eb' : '#6b7280',
                        cursor: 'pointer',
                        transition: 'color 0.2s ease, border-color 0.2s ease'
                    }}
                >
                    Explore Your Audience
                </button>

                <button
                    onClick={() => setActiveTab('tools')}
                    style={{
                        paddingBottom: 16,
                        paddingLeft: 8,
                        paddingRight: 8,
                        fontSize: 14,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: activeTab === 'tools' ? '2px solid #2563eb' : '2px solid transparent',
                        color: activeTab === 'tools' ? '#2563eb' : '#6b7280',
                        cursor: 'pointer',
                        transition: 'color 0.2s ease, border-color 0.2s ease'
                    }}
                >
                    Content Tools
                </button>
            </div>

            {activeTab === 'overview' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>

                    {/* Score Card */}
                    <div style={{ background: 'white', padding: '32px', borderRadius: '16px', border: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#374151', marginBottom: '24px', alignSelf: 'flex-start' }}>Channel Grade</h3>
                        <ScoreGauge score={data.audit.score} label="Overall Health" />
                        <p style={{ marginTop: '24px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>
                            Your channel is performing in the top {data.audit.score > 70 ? '10%' : '30%'} of similar channels.
                        </p>
                    </div>

                    {/* Niche Card */}
                    <div style={{ background: 'white', padding: '32px', borderRadius: '16px', border: '1px solid #e5e7eb' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#374151', marginBottom: '24px' }}>Niche Detection</h3>

                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '4px' }}>Primary Topic</div>
                            <div style={{ fontSize: '24px', fontWeight: '700', color: '#111827', textTransform: 'capitalize' }}>
                                {data.niche.primary}
                            </div>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '8px' }}>Top Keywords</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {data.niche.topTags.map(tag => (
                                    <span key={tag} style={{
                                        background: '#eff6ff',
                                        color: '#2563eb',
                                        padding: '6px 12px',
                                        borderRadius: '20px',
                                        fontSize: '13px',
                                        fontWeight: '500'
                                    }}>
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Checklist */}
                    <div style={{ background: 'white', padding: '32px', borderRadius: '16px', border: '1px solid #e5e7eb', gridColumn: '1 / -1' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#374151', marginBottom: '24px' }}>Optimization Checklist</h3>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
                            <ChecklistItem
                                label="Consistent Title Length"
                                status={data.audit.checklist.avgTitleLength >= 20 && data.audit.checklist.avgTitleLength <= 70}
                                detail={`Avg: ${data.audit.checklist.avgTitleLength} chars`}
                            />
                            <ChecklistItem
                                label="Description SEO"
                                status={data.audit.checklist.descLength > 100}
                                detail={data.audit.checklist.descLength > 100 ? 'Good length' : 'Too short'}
                            />
                            <ChecklistItem
                                label="Upload Consistency"
                                status={data.audit.checklist.videoCount > 5}
                                detail={`${data.audit.checklist.videoCount} videos analyzed`}
                            />
                        </div>
                    </div>

                </div>
            ) : activeTab === 'audience' ? (
                <AudienceInsights />
            ) : (
                <SmartFeedContent data={data} userVideos={data.videos} />
            )}
        </div>
        <ConfirmDialog
            open={disconnectDialog}
            title="Disconnect YouTube channel?"
            description="Are you sure you want to disconnect your YouTube channel? You will need to re-authenticate to see your audit data."
            confirmLabel="Disconnect"
            cancelLabel="Cancel"
            confirmColor="#ef4444"
            icon="fa-link-slash"
            onConfirm={() => { setDisconnectDialog(false); executeDisconnect(); }}
            onCancel={() => setDisconnectDialog(false)}
        />
        </>
    );
}

function ChecklistItem({ label, status, detail }) {
    return (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{
                marginTop: '2px',
                color: status ? '#22c55e' : '#ef4444',
                fontSize: '18px'
            }}>
                <i className={`fa-solid ${status ? 'fa-circle-check' : 'fa-circle-xmark'}`}></i>
            </div>
            <div>
                <div style={{ fontWeight: '500', color: '#374151' }}>{label}</div>
                <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>{detail}</div>
            </div>
        </div>
    );
}
