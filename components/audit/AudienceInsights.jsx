'use client';

import { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export default function AudienceInsights() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchInsights = async () => {
            try {
                const res = await fetch('/api/youtube/analytics');
                if (!res.ok) throw new Error('Failed to fetch analytics');
                const json = await res.json();
                setData(json);
            } catch (err) {
                console.error(err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchInsights();
    }, []);

    if (loading) return <div className="p-8 text-center text-gray-500">Loading audience insights...</div>;

    if (error || !data?.hasData) {
        return (
            <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 text-center">
                <div className="text-xl mb-2 text-blue-600">
                    <i className="fa-solid fa-chart-simple"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">No Audience Data Yet</h3>
                <p className="text-gray-600 max-w-md mx-auto mb-4">
                    YouTube API requires more permission or your channel needs more historical traffic to generate demographic reports.
                </p>
                <div className="text-sm text-blue-600 bg-white inline-block px-4 py-2 rounded-lg border border-blue-200">
                    Try reconnecting your channel to grant "Analytics" permissions.
                </div>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Age Distribution */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Age Distribution</h3>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.age}>
                            <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false} unit="%" />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                                cursor={{ fill: '#f3f4f6' }}
                            />
                            <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Gender Distribution */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Gender Split</h3>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data.gender}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {data.gender.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Geography Table */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm md:col-span-2">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Top Countries</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
                            <tr>
                                <th className="px-4 py-3 rounded-l-lg">Country Code</th>
                                <th className="px-4 py-3 rounded-r-lg text-right">Views</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {data.country.map((country) => (
                                <tr key={country.name} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 font-medium text-gray-900">{country.name}</td>
                                    <td className="px-4 py-3 text-right">{country.value.toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}
