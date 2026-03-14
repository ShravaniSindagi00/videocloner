'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import Skeleton from '@mui/material/Skeleton';
import { apiUtil } from '@/lib/api/apiUtil';

export default function ReferralsPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetchReferralData();
    }, []);

    const fetchReferralData = async () => {
        try {
            const json = await apiUtil.get('/api/referral');
            setData(json);
        } catch (err) {
            console.error('Failed to fetch referral data:', err);
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const shareVia = (platform) => {
        const text = `Join me on Emuliance and get bonus credits! ${data?.shareUrl}`;
        const urls = {
            whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
            twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
            email: `mailto:?subject=${encodeURIComponent('Join Emuliance!')}&body=${encodeURIComponent(text)}`
        };
        window.open(urls[platform], '_blank');
    };

    if (loading) {
        return (
            <Layout currentView="referrals">
                <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
                    {/* Header - Always Show */}
                    <div style={{ marginBottom: '2rem' }}>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                            <i className="fa-solid fa-gift" style={{ color: '#f59e0b', marginRight: '12px' }}></i>
                            Referral Program
                        </h1>
                        <p style={{ color: '#6b7280', fontSize: '15px' }}>
                            Share your link and earn <strong>25 credits</strong> for every friend who joins.
                        </p>
                    </div>
                    
                    {/* Referral Card Skeleton */}
                    <Skeleton variant="rounded" width="100%" height={200} sx={{ marginBottom: '1.5rem', borderRadius: '1rem' }} />
                    
                    {/* Stats Grid Skeleton */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                        <Skeleton variant="rounded" width="100%" height={120} sx={{ borderRadius: '12px' }} />
                        <Skeleton variant="rounded" width="100%" height={120} sx={{ borderRadius: '12px' }} />
                        <Skeleton variant="rounded" width="100%" height={120} sx={{ borderRadius: '12px' }} />
                    </div>
                    
                    {/* How it works Skeleton */}
                    <Skeleton variant="rounded" width="100%" height={220} sx={{ borderRadius: '12px' }} />
                </div>
            </Layout>
        );
    }

    return (
        <Layout currentView="referrals">
            <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
                {/* Header */}
                <div style={{ marginBottom: '2rem' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                        <i className="fa-solid fa-gift" style={{ color: '#f59e0b', marginRight: '12px' }}></i>
                        Referral Program
                    </h1>
                    <p style={{ color: '#6b7280', fontSize: '15px' }}>
                        Share your link and earn <strong>25 credits</strong> for every friend who joins.
                    </p>
                </div>

                {/* Error Banner */}
                {data?.error && (
                    <div style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        marginBottom: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                    }}>
                        <i className="fa-solid fa-circle-exclamation" style={{ color: '#ef4444' }}></i>
                        <span style={{ fontSize: '14px', color: '#dc2626' }}>
                            {data.error} — Check the terminal running <code>npm run dev</code> for <code>[Referral]</code> logs.
                        </span>
                    </div>
                )}

                {/* Referral Link Card */}
                <div style={{
                    background: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
                    border: '2px solid #f59e0b',
                    borderRadius: '1rem',
                    padding: '1.5rem',
                    marginBottom: '1.5rem'
                }}>
                    <label style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#92400e',
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        marginBottom: '8px'
                    }}>Your Referral Link</label>

                    <div className="referral-link-input-wrapper" style={{
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'center'
                    }}>
                        <input
                            readOnly
                            value={data?.shareUrl || 'Generating your code...'}
                            className="referral-link-input"
                            style={{
                                flex: 1,
                                padding: '12px 16px',
                                borderRadius: '0.5rem',
                                border: '1px solid #fbbf24',
                                backgroundColor: 'white',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: data?.shareUrl ? '#111827' : '#9ca3af'
                            }}
                        />
                        <button
                            onClick={() => copyToClipboard(data?.shareUrl)}
                            className="referral-copy-button"
                            style={{
                                padding: '12px 24px',
                                borderRadius: '0.5rem',
                                backgroundColor: copied ? '#10b981' : '#f59e0b',
                                color: 'white',
                                border: 'none',
                                fontWeight: '700',
                                fontSize: '14px',
                                cursor: 'pointer',
                                transition: 'background-color 0.2s',
                                whiteSpace: 'nowrap',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`}></i>
                            {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>

                    <div className="referral-share-buttons" style={{
                        display: 'flex',
                        gap: '8px',
                        marginTop: '12px'
                    }}>
                        <button
                            onClick={() => shareVia('whatsapp')}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '0.5rem',
                                backgroundColor: '#25D366',
                                color: 'white',
                                border: 'none',
                                fontWeight: '600',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <i className="fa-brands fa-whatsapp"></i> WhatsApp
                        </button>
                        <button
                            onClick={() => shareVia('twitter')}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '0.5rem',
                                backgroundColor: '#7c3aed',
                                color: 'white',
                                border: 'none',
                                fontWeight: '600',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <i className="fa-brands fa-x-twitter"></i> Twitter
                        </button>
                        <button
                            onClick={() => shareVia('email')}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '0.5rem',
                                backgroundColor: '#6b7280',
                                color: 'white',
                                border: 'none',
                                fontWeight: '600',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <i className="fa-solid fa-envelope"></i> Email
                        </button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="referral-stats-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '1rem',
                    marginBottom: '2rem'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        textAlign: 'center',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                        <p style={{ fontSize: '32px', fontWeight: '700', color: '#7c3aed', margin: 0 }}>
                            {data?.stats?.totalReferrals || 0}
                        </p>
                        <p style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', margin: '4px 0 0' }}>
                            Friends Joined
                        </p>
                    </div>
                    <div style={{
                        background: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        textAlign: 'center',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                        <p style={{ fontSize: '32px', fontWeight: '700', color: '#10b981', margin: 0 }}>
                            {data?.stats?.totalCreditsEarned || 0}
                        </p>
                        <p style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', margin: '4px 0 0' }}>
                            Credits Earned
                        </p>
                    </div>
                    <div style={{
                        background: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        textAlign: 'center',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                        <p style={{ fontSize: '32px', fontWeight: '700', color: '#f59e0b', margin: 0 }}>
                            {data?.code || '—'}
                        </p>
                        <p style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', margin: '4px 0 0' }}>
                            Your Code
                        </p>
                    </div>
                </div>

                {/* How it works */}
                <div style={{
                    background: 'white',
                    borderRadius: '1rem',
                    padding: '1.5rem',
                    border: '1px solid #e5e7eb',
                    marginBottom: '2rem'
                }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>
                        How it works
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {[
                            { icon: 'fa-share-nodes', text: 'Share your unique referral link with friends', color: '#7c3aed' },
                            { icon: 'fa-user-plus', text: 'They sign up using your link and get +10 bonus credits', color: '#10b981' },
                            { icon: 'fa-coins', text: 'You earn +25 credits for each friend who joins', color: '#f59e0b' }
                        ].map((step, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '10px',
                                    backgroundColor: `${step.color}15`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0
                                }}>
                                    <i className={`fa-solid ${step.icon}`} style={{ color: step.color, fontSize: '16px' }}></i>
                                </div>
                                <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>{step.text}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recent Referrals */}
                {data?.stats?.referrals?.length > 0 && (
                    <div style={{
                        background: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        border: '1px solid #e5e7eb'
                    }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px' }}>
                            Recent Referrals
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {data.stats.referrals.map((ref, i) => (
                                <div key={i} style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px',
                                    backgroundColor: '#f9fafb',
                                    borderRadius: '0.5rem'
                                }}>
                                    <div>
                                        <p style={{ fontWeight: '600', color: '#111827', margin: 0, fontSize: '14px' }}>{ref.name}</p>
                                        <p style={{ color: '#6b7280', margin: 0, fontSize: '12px' }}>
                                            {new Date(ref.date).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span style={{
                                        padding: '4px 12px',
                                        borderRadius: '9999px',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        backgroundColor: ref.status === 'subscribed' ? '#dcfce7' : '#dbeafe',
                                        color: ref.status === 'subscribed' ? '#16a34a' : '#2563eb'
                                    }}>
                                        {ref.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
