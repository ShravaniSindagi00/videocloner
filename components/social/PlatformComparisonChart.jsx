'use client';
import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function PlatformComparisonChart({ videos }) {
    const [timeframe, setTimeframe] = useState('Monthly');

    const chartData = useMemo(() => {
        const totals = { youtube: 0, tiktok: 0, instagram: 0 };
        videos.forEach(v => {
            const p = v.platform || 'youtube';
            if (totals[p] !== undefined) totals[p] += (Number(v.views) || 0);
        });

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];

        return months.map((m, i) => {
            const progress = (i + 1) / 7;
            const growthFactor = progress * progress;

            return {
                name: m,
                youtube: Math.floor(totals.youtube * 0.3 + (totals.youtube * 0.7 * growthFactor)),
                tiktok: Math.floor(totals.tiktok * 0.2 + (totals.tiktok * 0.8 * growthFactor * 1.3)),
                instagram: Math.floor(totals.instagram * 0.4 + (totals.instagram * 0.6 * growthFactor * 0.9))
            };
        });

    }, [videos]);

    return (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow h-full">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-8 gap-4">
                <div>
                    <h3 className="text-gray-900 font-bold text-2xl mb-1">Reach</h3>
                    <p className="text-gray-500 text-sm">Overview</p>
                </div>
                <div className="flex gap-2 bg-gray-50 rounded-xl p-1.5 border border-gray-200">
                    {['Monthly', 'Weekly', 'Today'].map(tf => (
                        <button
                            key={tf}
                            onClick={() => setTimeframe(tf)}
                            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${timeframe === tf
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                                }`}
                        >
                            {tf}
                        </button>
                    ))}
                </div>
            </div>

            <ResponsiveContainer width="100%" height={350}>
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 14, fontWeight: 500 }}
                        dy={10}
                    />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 14, fontWeight: 500 }}
                        tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                        dx={-10}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '12px 16px',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                        }}
                        itemStyle={{ color: '#374151', fontSize: '14px', fontWeight: 600 }}
                        labelStyle={{ color: '#6b7280', marginBottom: '8px', fontWeight: 500 }}
                        formatter={(val) => val.toLocaleString()}
                    />
                    <Line
                        type="monotone"
                        dataKey="youtube"
                        stroke="#10b981"
                        strokeWidth={4}
                        dot={{ fill: '#10b981', r: 6, strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 8, fill: '#10b981', strokeWidth: 3, stroke: '#fff' }}
                    />
                    <Line
                        type="monotone"
                        dataKey="tiktok"
                        stroke="#9ca3af"
                        strokeWidth={3}
                        dot={false}
                        strokeDasharray="5 5"
                    />
                    <Line
                        type="monotone"
                        dataKey="instagram"
                        stroke="#d1d5db"
                        strokeWidth={3}
                        dot={false}
                        strokeDasharray="5 5"
                    />
                </LineChart>
            </ResponsiveContainer>

            <div className="flex justify-center gap-8 mt-8 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
                        <i className="fa-brands fa-youtube text-green-600 text-lg"></i>
                    </div>
                    <span className="text-gray-700 text-sm font-semibold">YouTube</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                        <i className="fa-brands fa-tiktok text-gray-500 text-lg"></i>
                    </div>
                    <span className="text-gray-700 text-sm font-semibold">TikTok</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                        <i className="fa-brands fa-instagram text-gray-500 text-lg"></i>
                    </div>
                    <span className="text-gray-700 text-sm font-semibold">Instagram</span>
                </div>
            </div>
        </div>
    );
}
