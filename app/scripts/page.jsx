'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';

export default function ScriptsPage() {
    const router = useRouter();
    const [scripts, setScripts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [skeletonRows, setSkeletonRows] = useState(3); // Default for SSR/hydration
    const dropdownRef = useRef(null);

    useEffect(() => {
        // Immediately update skeleton from localStorage (before fetch)
        const saved = localStorage.getItem('scriptCount');
        if (saved) {
            const count = parseInt(saved, 10);
            if (count > 0) {
                setSkeletonRows(count);
            }
        }
        
        // Small delay to let skeleton update before fetch
        setTimeout(() => {
            fetchScripts();
        }, 0);
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        
        if (dropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [dropdownOpen]);

    const fetchScripts = async () => {
        try {
            const response = await fetch('/api/scripts');
            const data = await response.json();
            if (data.success) {
                setScripts(data.scripts);
                // Save count for next visit
                localStorage.setItem('scriptCount', data.scripts.length.toString());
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
                <div className="scripts-filter-bar" style={{ 
                    marginBottom: '24px',
                    display: 'grid',
                    gridTemplateColumns: '1fr auto auto',
                    gap: '12px',
                    alignItems: 'center'
                }}>
                    <div style={{ position: 'relative' }}>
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
                                outline: 'none',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>
                    
                    {/* Custom Dropdown */}
                    <div ref={dropdownRef} style={{ position: 'relative' }}>
                        <button
                            type="button"
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            style={{
                                padding: '10px 16px',
                                fontSize: '14px',
                                border: dropdownOpen ? '1px solid #7c3aed' : '1px solid #e5e7eb',
                                borderRadius: '8px',
                                outline: 'none',
                                cursor: 'pointer',
                                background: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '12px',
                                minWidth: '130px',
                                whiteSpace: 'nowrap',
                                boxShadow: dropdownOpen ? '0 0 0 3px rgba(124, 58, 237, 0.1)' : 'none',
                                transition: 'all 0.2s ease',
                                color: '#111827',
                                fontWeight: '500'
                            }}
                        >
                            <span>{filterType === 'all' ? 'All Types' : filterType.charAt(0).toUpperCase() + filterType.slice(1)}</span>
                            <i 
                                className="fa-solid fa-chevron-down" 
                                style={{ 
                                    fontSize: '10px',
                                    transition: 'transform 0.2s ease',
                                    transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                    flexShrink: 0
                                }}
                            />
                        </button>

                        {dropdownOpen && (
                            <div style={{
                                position: 'absolute',
                                top: 'calc(100% + 4px)',
                                left: 0,
                                minWidth: '100%',
                                backgroundColor: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                                zIndex: 1000,
                                padding: '6px 0',
                                animation: 'fadeIn 0.15s ease-out',
                                whiteSpace: 'nowrap'
                            }}>
                                {[
                                    { value: 'all', label: 'All Types' },
                                    { value: 'original', label: 'Original' },
                                    { value: 'remix', label: 'Remix' },
                                    { value: 'finisher', label: 'Finisher' }
                                ].map((option) => (
                                    <div
                                        key={option.value}
                                        onClick={() => {
                                            setFilterType(option.value);
                                            setDropdownOpen(false);
                                        }}
                                        style={{
                                            padding: '10px 16px',
                                            fontSize: '14px',
                                            color: filterType === option.value ? '#6d28d9' : '#111827',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            background: filterType === option.value ? 'rgba(109, 40, 217, 0.1)' : 'transparent',
                                            fontWeight: filterType === option.value ? '600' : '400'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'rgba(109, 40, 217, 0.1)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = filterType === option.value ? 'rgba(109, 40, 217, 0.1)' : 'transparent';
                                        }}
                                    >
                                        {option.label}
                                        {filterType === option.value && (
                                            <i className="fa-solid fa-check" style={{ 
                                                fontSize: '12px', 
                                                color: '#6d28d9',
                                                flexShrink: 0
                                            }} />
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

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
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#1f2937'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#111827'}
                    >
                        New Script
                    </button>
                </div>

                <style jsx>{`
                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: scale(0.95);
                        }
                        to {
                            opacity: 1;
                            transform: scale(1);
                        }
                    }
                `}</style>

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
