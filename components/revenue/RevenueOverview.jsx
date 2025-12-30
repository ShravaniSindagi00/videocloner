'use client';
import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { formatNumber } from '@/lib/utils';

export default function RevenueOverview({ transactions }) {
    const stats = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let monthly = 0;
        let recurring = 0;
        let lifetime = 0;

        const sourceBreakdown = {
            adsense: 0,
            brands: 0,
            merch: 0,
            other: 0
        };

        transactions.forEach(t => {
            const amount = Number(t.amount) || 0;
            lifetime += amount;

            const tDate = new Date(t.date);
            if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
                monthly += amount;
            }

            if (t.type === 'recurring') recurring += amount;

            if (t.source) {
                const src = t.source.toLowerCase();
                if (src.includes('adsense') || src.includes('ad')) sourceBreakdown.adsense += amount;
                else if (src.includes('brand') || src.includes('sponsor')) sourceBreakdown.brands += amount;
                else if (src.includes('merch') || src.includes('product')) sourceBreakdown.merch += amount;
                else sourceBreakdown.other += amount;
            }
        });

        return { monthly, recurring, lifetime, sourceBreakdown };
    }, [transactions]);

    const sourceData = [
        { name: 'AdSense', value: stats.sourceBreakdown.adsense, color: '#10b981' },
        { name: 'Brand Deals', value: stats.sourceBreakdown.brands, color: '#2563eb' },
        { name: 'Merch', value: stats.sourceBreakdown.merch, color: '#8b5cf6' },
        { name: 'Other', value: stats.sourceBreakdown.other, color: '#6b7280' }
    ].filter(s => s.value > 0);

    return (
        <div className="space-y-6">
            {/* Top Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-green-50 rounded-lg">
                            <i className="fa-solid fa-calendar-days text-green-600 text-lg"></i>
                        </div>
                        <span className="text-gray-600 font-medium text-sm">This Month</span>
                    </div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-1">${formatNumber(stats.monthly)}</h3>
                    <span className="text-green-600 text-sm font-semibold">+12%</span>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-blue-50 rounded-lg">
                            <i className="fa-solid fa-rotate text-blue-600 text-lg"></i>
                        </div>
                        <span className="text-gray-600 font-medium text-sm">Recurring</span>
                    </div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-1">${formatNumber(stats.recurring)}</h3>
                    <span className="text-blue-600 text-sm font-semibold">MRR</span>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-purple-50 rounded-lg">
                            <i className="fa-solid fa-trophy text-purple-600 text-lg"></i>
                        </div>
                        <span className="text-gray-600 font-medium text-sm">Lifetime</span>
                    </div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-1">${formatNumber(stats.lifetime)}</h3>
                    <span className="text-purple-600 text-sm font-semibold">All Time</span>
                </div>
            </div>

            {/* Revenue Sources Chart */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-gray-900 font-bold text-lg mb-6">Revenue Streams</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={sourceData}>
                        <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 13, fontWeight: 500 }}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 13, fontWeight: 500 }}
                            tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#ffffff',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                padding: '12px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                            }}
                            formatter={(val) => `$${val.toLocaleString()}`}
                            cursor={{ fill: '#f3f4f6' }}
                        />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                            {sourceData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
