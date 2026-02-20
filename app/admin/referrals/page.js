'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminReferralsPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [editingNote, setEditingNote] = useState(null);
    const [noteText, setNoteText] = useState('');
    const router = useRouter();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch('/api/admin/referrals');
            if (res.status === 403) {
                setError('Access denied. Admin only.');
                setLoading(false);
                return;
            }
            const json = await res.json();
            setData(json);
        } catch (err) {
            setError('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const updateReferral = async (referralId, updates) => {
        await fetch('/api/admin/referrals', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ referralId, updates })
        });
        fetchData();
    };

    const saveNote = async (referralId) => {
        await updateReferral(referralId, { notes: noteText });
        setEditingNote(null);
        setNoteText('');
    };

    const exportCSV = () => {
        if (!data?.referrals) return;
        const headers = ['Referrer', 'Referred', 'Code', 'Date', 'Status', 'Notes'];
        const rows = data.referrals.map(r => [
            r.referrer?.name, r.referred?.name, r.code,
            new Date(r.createdAt).toLocaleDateString(), r.status, r.notes || ''
        ]);
        const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `referrals_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb' }}>
                <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '32px', color: '#6b7280' }}></i>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb' }}>
                <div style={{ textAlign: 'center' }}>
                    <i className="fa-solid fa-lock" style={{ fontSize: '48px', color: '#ef4444', marginBottom: '16px' }}></i>
                    <h2 style={{ color: '#111827' }}>{error}</h2>
                    <button onClick={() => router.push('/')} style={{
                        marginTop: '16px', padding: '10px 24px', backgroundColor: '#2563eb', color: 'white',
                        border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600'
                    }}>Go Home</button>
                </div>
            </div>
        );
    }

    const stats = data?.stats || {};

    return (
        <div style={{ minHeight: '100vh', background: '#f9fafb', padding: '2rem' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', margin: 0 }}>
                            <i className="fa-solid fa-chart-line" style={{ color: '#f59e0b', marginRight: '12px' }}></i>
                            Referral Admin
                        </h1>
                        <p style={{ color: '#6b7280', marginTop: '4px' }}>Monitor and manage your referral program</p>
                    </div>
                    <button onClick={exportCSV} style={{
                        padding: '10px 20px', backgroundColor: 'white', border: '1px solid #e5e7eb',
                        borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px',
                        display: 'flex', alignItems: 'center', gap: '6px'
                    }}>
                        <i className="fa-solid fa-download"></i> Export CSV
                    </button>
                </div>

                {/* Stats Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                    {[
                        { label: 'Total Referrals', value: stats.total || 0, color: '#2563eb', icon: 'fa-users' },
                        { label: 'This Month', value: stats.thisMonth || 0, color: '#10b981', icon: 'fa-calendar' },
                        { label: 'Credits Awarded', value: stats.totalCredits || 0, color: '#f59e0b', icon: 'fa-coins' },
                        { label: 'Conversion Rate', value: `${stats.subscribed || 0}/${stats.total || 0} (${stats.conversionRate || 0}%)`, color: '#8b5cf6', icon: 'fa-arrow-trend-up' }
                    ].map((stat, i) => (
                        <div key={i} style={{
                            background: 'white', borderRadius: '1rem', padding: '1.5rem',
                            border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <i className={`fa-solid ${stat.icon}`} style={{ color: stat.color, fontSize: '14px' }}></i>
                                <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600' }}>{stat.label}</span>
                            </div>
                            <p style={{ fontSize: '32px', fontWeight: '700', color: '#111827', margin: 0 }}>{stat.value}</p>
                        </div>
                    ))}
                </div>

                {/* Top Referrers */}
                {stats.topReferrers?.length > 0 && (
                    <div style={{
                        background: 'white', borderRadius: '1rem', padding: '1.5rem',
                        border: '1px solid #e5e7eb', marginBottom: '2rem'
                    }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '12px' }}>
                            <i className="fa-solid fa-trophy" style={{ color: '#f59e0b', marginRight: '8px' }}></i>
                            Top Referrers
                        </h3>
                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                            {stats.topReferrers.map((r, i) => (
                                <div key={i} style={{
                                    padding: '12px 20px', backgroundColor: i === 0 ? '#fef3c7' : '#f9fafb',
                                    borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '12px',
                                    border: i === 0 ? '1px solid #f59e0b' : '1px solid #e5e7eb'
                                }}>
                                    <span style={{ fontWeight: '700', color: i === 0 ? '#f59e0b' : '#6b7280' }}>#{i + 1}</span>
                                    <div>
                                        <p style={{ margin: 0, fontWeight: '600', fontSize: '14px' }}>{r.name}</p>
                                        <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
                                            {r.referrals} referrals · {r.creditsEarned} credits
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Referrals Table */}
                <div style={{
                    background: 'white', borderRadius: '1rem', overflow: 'hidden',
                    border: '1px solid #e5e7eb'
                }}>
                    <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e5e7eb' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', margin: 0 }}>
                            All Referrals ({data?.referrals?.length || 0})
                        </h3>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f9fafb' }}>
                                    {['Referrer', 'Referred', 'Code', 'Date', 'Status', 'Notes', 'Actions'].map(h => (
                                        <th key={h} style={{
                                            padding: '12px 16px', textAlign: 'left', fontWeight: '600',
                                            color: '#6b7280', fontSize: '12px', textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data?.referrals?.map((r) => (
                                    <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                        <td style={{ padding: '12px 16px', fontWeight: '600' }}>{r.referrer?.name}</td>
                                        <td style={{ padding: '12px 16px' }}>{r.referred?.name}</td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <code style={{ backgroundColor: '#f3f4f6', padding: '2px 8px', borderRadius: '4px', fontSize: '13px' }}>
                                                {r.code}
                                            </code>
                                        </td>
                                        <td style={{ padding: '12px 16px', color: '#6b7280' }}>
                                            {new Date(r.createdAt).toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <select
                                                value={r.status}
                                                onChange={(e) => updateReferral(r.id, { status: e.target.value })}
                                                style={{
                                                    padding: '4px 8px', borderRadius: '6px', border: '1px solid #e5e7eb',
                                                    fontSize: '13px', fontWeight: '600', cursor: 'pointer',
                                                    backgroundColor: r.status === 'subscribed' ? '#dcfce7' : '#dbeafe',
                                                    color: r.status === 'subscribed' ? '#16a34a' : '#2563eb'
                                                }}
                                            >
                                                <option value="completed">Completed</option>
                                                <option value="subscribed">Subscribed</option>
                                                <option value="cash_sent">Cash Sent</option>
                                            </select>
                                        </td>
                                        <td style={{ padding: '12px 16px' }}>
                                            {editingNote === r.id ? (
                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                    <input
                                                        value={noteText}
                                                        onChange={(e) => setNoteText(e.target.value)}
                                                        style={{ padding: '4px 8px', border: '1px solid #e5e7eb', borderRadius: '4px', fontSize: '13px', width: '120px' }}
                                                        placeholder="Add note..."
                                                    />
                                                    <button onClick={() => saveNote(r.id)} style={{
                                                        padding: '4px 8px', backgroundColor: '#10b981', color: 'white',
                                                        border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'
                                                    }}>Save</button>
                                                </div>
                                            ) : (
                                                <span
                                                    onClick={() => { setEditingNote(r.id); setNoteText(r.notes || ''); }}
                                                    style={{ color: r.notes ? '#111827' : '#9ca3af', cursor: 'pointer', fontSize: '13px' }}
                                                >
                                                    {r.notes || 'Click to add...'}
                                                </span>
                                            )}
                                        </td>
                                        <td style={{ padding: '12px 16px' }}>
                                            {r.rewardGiven && (
                                                <span style={{
                                                    padding: '2px 8px', backgroundColor: '#dcfce7', color: '#16a34a',
                                                    borderRadius: '9999px', fontSize: '11px', fontWeight: '600'
                                                }}>✓ Rewarded</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {(!data?.referrals || data.referrals.length === 0) && (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
                                            No referrals yet
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
