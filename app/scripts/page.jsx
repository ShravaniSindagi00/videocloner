'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';

export default function ScriptsPage() {
    const router = useRouter();
    const [scripts, setScripts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all');
    
    // Get skeleton rows from saved script count, or default to 3
    const getSavedSkeletonCount = () => {
        if (typeof window === 'undefined') return 3;
        const saved = localStorage.getItem('scriptCount');
        return saved ? parseInt(saved, 10) : 3;
    };
    
    const [skeletonRows] = useState(getSavedSkeletonCount);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        fetchScripts();
        setIsMounted(true);
    }, []);

    const fetchScripts = async () => {
        try {
            const response = await fetch('/api/scripts');
            const data = await response.json();
            if (data.success) {
                setScripts(data.scripts);
                // Save script count for next page load
                if (typeof window !== 'undefined') {
                    localStorage.setItem('scriptCount', data.scripts.length.toString());
                }
            }
        } catch (error) {
            console.error('Failed to fetch scripts:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredScripts = scripts.filter(script => {
        const matchesSearch = script.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            script.topic?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = filterType === 'all' || script.type === filterType;
        return matchesSearch && matchesType;
    });

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const getTypeBadgeColor = (type) => {
        const colors = {
            'original': 'bg-purple-100 text-purple-700 border-purple-200',
            'remix': 'bg-blue-100 text-blue-700 border-blue-200',
            'finisher': 'bg-green-100 text-green-700 border-green-200'
        };
        return colors[type] || colors['original'];
    };

    return (

        <Layout currentView="scripts">
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
                {/* Header */}
                <div style={{ marginBottom: '32px' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                        Scripts
                    </h1>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        Write high-performing scripts backed by proven storytelling frameworks
                    </p>
                </div>

                {/* Search & Filter Bar */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search scripts"
                            style={{
                                width: '100%',
                                padding: '10px 16px',
                                fontSize: '14px',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                outline: 'none'
                            }}
                        />
                    </div>
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        style={{
                            padding: '10px 16px',
                            fontSize: '14px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            outline: 'none',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="all">All Types</option>
                        <option value="original">Original</option>
                        <option value="remix">Remix</option>
                        <option value="finisher">Finisher</option>
                    </select>
                    <button
                        onClick={() => router.push('/scripts/new')}
                        style={{
                            padding: '10px 24px',
                            fontSize: '14px',
                            fontWeight: '600',
                            color: 'white',
                            background: '#111827',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#1f2937'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#111827'}
                    >
                        New Script
                    </button>
                </div>

                {/* Scripts Table */}
                {loading ? (
                    <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
                        {/* Skeleton Header */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '3fr 1fr 1fr',
                            padding: '12px 20px',
                            background: '#f9fafb',
                            borderBottom: '1px solid #e5e7eb',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#6b7280',
                            textTransform: 'uppercase'
                        }}>
                            <div>Name</div>
                            <div>Type</div>
                            <div>Created</div>
                        </div>
                        {/* Skeleton Rows */}
                        {Array.from({ length: skeletonRows }).map((_, i) => (
                            <div
                                key={i}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '3fr 1fr 1fr',
                                    padding: '16px 20px',
                                    borderBottom: '1px solid #f3f4f6'
                                }}
                            >
                                <div style={{
                                    height: '20px',
                                    background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '4px',
                                    width: `${60 + (i * 7) % 30}%`
                                }} />
                                <div style={{
                                    height: '24px',
                                    background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '6px',
                                    width: `${55 + (i * 3) % 15}%`
                                }} />
                                <div style={{
                                    height: '20px',
                                    background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite',
                                    borderRadius: '4px',
                                    width: `${50 + (i * 11) % 25}%`
                                }} />
                            </div>
                        ))}
                        <style dangerouslySetInnerHTML={{
                            __html: `
                                @keyframes shimmer {
                                    0% { background-position: 200% 0; }
                                    100% { background-position: -200% 0; }
                                }
                            `
                        }} />
                    </div>
                ) : filteredScripts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px', color: '#9ca3af' }}>
                        {searchQuery ? 'No scripts match your search' : 'No scripts yet. Click "New Script" to get started!'}
                    </div>
                ) : (
                    <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
                        {/* Table Header */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '3fr 1fr 1fr',
                            padding: '12px 20px',
                            background: '#f9fafb',
                            borderBottom: '1px solid #e5e7eb',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#6b7280',
                            textTransform: 'uppercase'
                        }}>
                            <div>Name</div>
                            <div>Type</div>
                            <div>Created</div>
                        </div>

                        {/* Table Rows */}
                        {filteredScripts.map((script) => (
                            <div
                                key={script.id}
                                onClick={() => router.push(`/scripts/${script.id}`)}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '3fr 1fr 1fr',
                                    padding: '16px 20px',
                                    borderBottom: '1px solid #f3f4f6',
                                    cursor: 'pointer',
                                    transition: 'background 0.15s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                            >
                                <div style={{ fontSize: '14px', fontWeight: '500', color: '#111827' }}>
                                    {script.title || script.topic || 'Untitled Script'}
                                </div>
                                <div>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '4px 10px',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        borderRadius: '6px',
                                        border: '1px solid',
                                        ...getBadgeStyles(script.type)
                                    }}>
                                        {script.type || 'Original'}
                                    </span>
                                </div>
                                <div style={{ fontSize: '14px', color: '#6b7280' }}>
                                    {formatDate(script.created_at)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
}

function getBadgeStyles(type) {
    const styles = {
        'original': { background: '#faf5ff', color: '#7c3aed', borderColor: '#e9d5ff' },
        'remix': { background: '#eff6ff', color: '#2563eb', borderColor: '#dbeafe' },
        'finisher': { background: '#f0fdf4', color: '#16a34a', borderColor: '#dcfce7' }
    };
    return styles[type] || styles['original'];
}
