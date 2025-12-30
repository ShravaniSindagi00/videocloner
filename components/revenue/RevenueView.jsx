'use client';
import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { RevenueStore } from '@/lib/revenue-store';

export default function RevenueView() {
    const [activeTab, setActiveTab] = useState('overview');
    const [transactions, setTransactions] = useState([]);
    const [deals, setDeals] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [modalType, setModalType] = useState('transaction');

    const [formData, setFormData] = useState({
        source: '', amount: '', date: '', type: 'one-time', description: '', brand: '', stage: 'proposed'
    });

    useEffect(() => {
        setTransactions(RevenueStore.getTransactions());
        setDeals(RevenueStore.getDeals());
    }, []);

    const stats = useMemo(() => {
        let monthly = 0, recurring = 0, lifetime = 0;
        const now = new Date();
        transactions.forEach(t => {
            const amount = Number(t.amount) || 0;
            lifetime += amount;
            const tDate = new Date(t.date);
            if (tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear()) monthly += amount;
            if (t.type === 'recurring') recurring += amount;
        });
        return { monthly, recurring, lifetime };
    }, [transactions]);

    const sourceData = [
        { name: 'AdSense', value: 4500, color: '#10b981' },
        { name: 'Sponsors', value: 3200, color: '#2563eb' },
        { name: 'Merch', value: 1800, color: '#8b5cf6' },
        { name: 'Other', value: 1200, color: '#6b7280' }
    ];

    const stages = [
        { id: 'proposed', label: 'Proposed', icon: 'fa-lightbulb', color: '#6b7280' },
        { id: 'negotiating', label: 'Negotiating', icon: 'fa-handshake', color: '#2563eb' },
        { id: 'approved', label: 'Approved', icon: 'fa-circle-check', color: '#8b5cf6' },
        { id: 'paid', label: 'Paid', icon: 'fa-money-bill-wave', color: '#10b981' }
    ];

    const handleAdd = () => {
        if (modalType === 'transaction') RevenueStore.addTransaction(formData);
        else RevenueStore.addDeal(formData);
        setTransactions(RevenueStore.getTransactions());
        setDeals(RevenueStore.getDeals());
        setShowModal(false);
        setFormData({ source: '', amount: '', date: '', type: 'one-time', description: '', brand: '', stage: 'proposed' });
    };

    return (
        <div className="welcome-container">
            {/* Header */}
            <div className="welcome-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ fontSize: '16px', color: '#666', marginBottom: '8px' }}>💰 Revenue</div>
                    <h2>The Vault</h2>
                </div>
                <button className="btn-discover" onClick={() => { setModalType(activeTab === 'overview' ? 'transaction' : 'deal'); setShowModal(true); }}>
                    <i className="fa-solid fa-plus"></i>
                    Add {activeTab === 'overview' ? 'Transaction' : 'Deal'}
                </button>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', background: '#f3f4f6', padding: '4px', borderRadius: '12px', width: 'fit-content' }}>
                {['overview', 'pipeline'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            padding: '12px 24px', borderRadius: '8px', border: 'none',
                            background: activeTab === tab ? 'white' : 'transparent',
                            color: activeTab === tab ? '#111827' : '#6b7280',
                            fontWeight: 600, fontSize: '14px', cursor: 'pointer',
                            boxShadow: activeTab === tab ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                            display: 'flex', alignItems: 'center', gap: '8px'
                        }}
                    >
                        <i className={`fa-solid ${tab === 'overview' ? 'fa-chart-line' : 'fa-grip-vertical'}`}></i>
                        {tab === 'overview' ? 'Overview' : 'Deal Pipeline'}
                    </button>
                ))}
            </div>

            {activeTab === 'overview' ? (
                <>
                    {/* Metrics Row */}
                    <div className="action-cards-row" style={{ marginBottom: '32px' }}>
                        <div className="action-card" style={{ cursor: 'default' }}>
                            <div className="action-icon" style={{ background: '#f0fdf4', color: '#10b981' }}>
                                <i className="fa-solid fa-calendar-days"></i>
                            </div>
                            <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>${stats.monthly.toLocaleString()}</h3>
                            <p>This Month <span style={{ color: '#10b981', fontWeight: 600 }}>+12%</span></p>
                        </div>

                        <div className="action-card" style={{ cursor: 'default' }}>
                            <div className="action-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                                <i className="fa-solid fa-rotate"></i>
                            </div>
                            <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>${stats.recurring.toLocaleString()}</h3>
                            <p>Recurring <span style={{ color: '#2563eb', fontWeight: 600 }}>MRR</span></p>
                        </div>

                        <div className="action-card" style={{ cursor: 'default' }}>
                            <div className="action-icon" style={{ background: '#faf5ff', color: '#8b5cf6' }}>
                                <i className="fa-solid fa-trophy"></i>
                            </div>
                            <h3 style={{ fontSize: '28px', marginBottom: '4px' }}>${stats.lifetime.toLocaleString()}</h3>
                            <p>Lifetime <span style={{ color: '#8b5cf6', fontWeight: 600 }}>All Time</span></p>
                        </div>
                    </div>

                    {/* Chart */}
                    <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                        <h3 style={{ marginBottom: '24px' }}>Revenue by Source</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={sourceData}>
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 13 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 13 }} tickFormatter={(v) => `$${v}`} />
                                <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }} formatter={(v) => `$${v.toLocaleString()}`} />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                                    {sourceData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </>
            ) : (
                /* Pipeline View */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                    {stages.map(stage => {
                        const stageDeals = deals.filter(d => d.stage === stage.id);
                        return (
                            <div key={stage.id} className="action-card" style={{ cursor: 'default', padding: '20px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <i className={`fa-solid ${stage.icon}`} style={{ color: stage.color }}></i>
                                        <span style={{ fontWeight: 600, color: '#111827' }}>{stage.label}</span>
                                    </div>
                                    <span style={{ background: '#f3f4f6', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600 }}>{stageDeals.length}</span>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {stageDeals.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af' }}>
                                            <i className="fa-solid fa-inbox" style={{ fontSize: '24px', opacity: 0.5, marginBottom: '8px', display: 'block' }}></i>
                                            No deals
                                        </div>
                                    ) : stageDeals.map(deal => (
                                        <div key={deal.id} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px' }}>
                                            <div style={{ fontWeight: 600, color: '#111827', marginBottom: '4px' }}>{deal.brand}</div>
                                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>{deal.description}</div>
                                            <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>${(deal.amount || 0).toLocaleString()}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '400px' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '24px' }}>
                            Add {modalType === 'transaction' ? 'Transaction' : 'Brand Deal'}
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {modalType === 'transaction' ? (
                                <>
                                    <input type="text" placeholder="Source (e.g., YouTube AdSense)" value={formData.source} onChange={e => setFormData({ ...formData, source: e.target.value })} className="search-channels" />
                                    <input type="number" placeholder="Amount" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} className="search-channels" />
                                    <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} className="search-channels">
                                        <option value="one-time">One-time</option>
                                        <option value="recurring">Recurring</option>
                                    </select>
                                </>
                            ) : (
                                <>
                                    <input type="text" placeholder="Brand Name" value={formData.brand} onChange={e => setFormData({ ...formData, brand: e.target.value })} className="search-channels" />
                                    <textarea placeholder="Description" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="search-channels" style={{ minHeight: '80px', resize: 'none' }} />
                                    <input type="number" placeholder="Deal Amount" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} className="search-channels" />
                                </>
                            )}
                            <input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} className="search-channels" />
                        </div>
                        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-discover" style={{ flex: 1 }} onClick={handleAdd}>Add</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
