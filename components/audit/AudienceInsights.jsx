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
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchInsights();
    }, []);

    if (loading) {
        return (
            <div style={{ padding: 32, textAlign: 'center', color: '#6b7280' }}>
                Loading audience insights...
            </div>
        );
    }

    if (error || !data?.hasData) {
        return (
            <div style={{
                background: '#eff6ff',
                padding: 24,
                borderRadius: 16,
                border: '1px solid #dbeafe',
                textAlign: 'center'
            }}>
                <div style={{ fontSize: 20, marginBottom: 8, color: '#2563eb' }}>
                    <i className="fa-solid fa-chart-simple" />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: '#1f2937', marginBottom: 8 }}>
                    No Audience Data Yet
                </h3>
                <p style={{
                    color: '#4b5563',
                    maxWidth: 480,
                    margin: '0 auto 16px',
                    lineHeight: 1.6
                }}>
                    YouTube API requires more permission or your channel needs more historical traffic to generate demographic reports.
                </p>
                <div style={{
                    fontSize: 14,
                    color: '#2563eb',
                    background: '#ffffff',
                    display: 'inline-block',
                    padding: '8px 16px',
                    borderRadius: 12,
                    border: '1px solid #bfdbfe'
                }}>
                    Try reconnecting your channel to grant “Analytics” permissions.
                </div>
            </div>
        );
    }

    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 24
        }}>
            {/* Age Distribution */}
            <Card>
                <Title>Age Distribution</Title>
                <div style={{ height: 256 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.age}>
                            <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false} unit="%" />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: 8,
                                    border: 'none',
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                                }}
                                cursor={{ fill: '#f3f4f6' }}
                            />
                            <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            {/* Gender Distribution */}
            <Card>
                <Title>Gender Split</Title>
                <div style={{ height: 256 }}>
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
                                {data.gender.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            {/* Geography Table */}
            <Card wide>
                <Title>Top Countries</Title>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, color: '#4b5563' }}>
                        <thead>
                            <tr style={{ background: '#f9fafb', fontSize: 12, textTransform: 'uppercase', color: '#6b7280' }}>
                                <th style={{ padding: '12px 16px', textAlign: 'left', borderRadius: '8px 0 0 8px' }}>
                                    Country Code
                                </th>
                                <th style={{ padding: '12px 16px', textAlign: 'right', borderRadius: '0 8px 8px 0' }}>
                                    Views
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.country.map((country) => (
                                <tr key={country.name} style={{ borderTop: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '12px 16px', fontWeight: 500, color: '#111827' }}>
                                        {country.name}
                                    </td>
                                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                        {country.value.toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

function Card({ children, wide }) {
    return (
        <div style={{
            background: '#ffffff',
            padding: 24,
            borderRadius: 16,
            border: '1px solid #e5e7eb',
            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
            gridColumn: wide ? '1 / -1' : undefined
        }}>
            {children}
        </div>
    );
}

function Title({ children }) {
    return (
        <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#1f2937',
            marginBottom: 16
        }}>
            {children}
        </h3>
    );
}