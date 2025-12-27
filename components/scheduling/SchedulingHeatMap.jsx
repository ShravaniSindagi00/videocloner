'use client';

import { useState, useEffect, useMemo } from 'react';
import { Scheduling } from '@/lib/scheduling';

/**
 * SchedulingHeatMap - Visual 7x24 grid showing optimal posting times
 */
export default function SchedulingHeatMap({ platform = 'youtube', onSelectSlot }) {
    const [heatMapData, setHeatMapData] = useState(null);
    const [hoveredSlot, setHoveredSlot] = useState(null);

    useEffect(() => {
        const data = Scheduling.getHeatMapData(platform);
        setHeatMapData(data);
    }, [platform]);

    if (!heatMapData) {
        return (
            <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '40px',
                textAlign: 'center',
                color: '#6b7280'
            }}>
                <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '24px', marginBottom: '12px' }}></i>
                <p>Loading scheduling data...</p>
            </div>
        );
    }

    const getColor = (value) => {
        if (value === 0) return '#f9fafb';
        if (value < 20) return '#dcfce7';
        if (value < 40) return '#bbf7d0';
        if (value < 60) return '#86efac';
        if (value < 80) return '#4ade80';
        return '#22c55e';
    };

    const hours = Array.from({ length: 24 }, (_, i) => i);
    const displayHours = [0, 6, 12, 18, 23]; // Only show some hour labels

    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '24px'
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
            }}>
                <h3 style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#111827',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    margin: 0
                }}>
                    <i className="fa-solid fa-calendar-days" style={{ color: '#10b981' }}></i>
                    Engagement Heat Map
                </h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#6b7280' }}>
                    <span>Low</span>
                    <div style={{ display: 'flex', gap: '2px' }}>
                        {['#f9fafb', '#dcfce7', '#86efac', '#22c55e'].map((color, i) => (
                            <div key={i} style={{ width: '16px', height: '12px', background: color, borderRadius: '2px' }}></div>
                        ))}
                    </div>
                    <span>High</span>
                </div>
            </div>

            {/* Heat Map Grid */}
            <div style={{ overflowX: 'auto' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: '600px' }}>
                    {/* Hour labels */}
                    <div style={{ display: 'flex', paddingLeft: '50px' }}>
                        {hours.map(hour => (
                            <div
                                key={hour}
                                style={{
                                    flex: 1,
                                    textAlign: 'center',
                                    fontSize: '10px',
                                    color: '#9ca3af',
                                    visibility: displayHours.includes(hour) ? 'visible' : 'hidden'
                                }}
                            >
                                {hour === 0 ? '12a' : hour === 12 ? '12p' : hour < 12 ? `${hour}a` : `${hour - 12}p`}
                            </div>
                        ))}
                    </div>

                    {/* Grid rows */}
                    {heatMapData.grid.map((day) => (
                        <div key={day.day} style={{ display: 'flex', alignItems: 'center' }}>
                            <div style={{
                                width: '50px',
                                fontSize: '12px',
                                fontWeight: '500',
                                color: '#6b7280',
                                paddingRight: '8px',
                                textAlign: 'right'
                            }}>
                                {day.day}
                            </div>
                            <div style={{ display: 'flex', flex: 1, gap: '2px' }}>
                                {day.hours.map((slot) => (
                                    <div
                                        key={`${day.day}-${slot.hour}`}
                                        onClick={() => onSelectSlot && onSelectSlot({ day: day.day, dayIndex: day.dayIndex, ...slot })}
                                        onMouseEnter={() => setHoveredSlot({ day: day.day, ...slot })}
                                        onMouseLeave={() => setHoveredSlot(null)}
                                        style={{
                                            flex: 1,
                                            height: '24px',
                                            background: getColor(slot.normalized),
                                            borderRadius: '3px',
                                            cursor: onSelectSlot ? 'pointer' : 'default',
                                            transition: 'transform 0.1s, box-shadow 0.1s',
                                            transform: hoveredSlot?.day === day.day && hoveredSlot?.hour === slot.hour
                                                ? 'scale(1.3)' : 'scale(1)',
                                            zIndex: hoveredSlot?.day === day.day && hoveredSlot?.hour === slot.hour ? 10 : 1,
                                            boxShadow: hoveredSlot?.day === day.day && hoveredSlot?.hour === slot.hour
                                                ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                                            position: 'relative'
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Tooltip */}
            {hoveredSlot && (
                <div style={{
                    position: 'fixed',
                    background: '#1f2937',
                    color: 'white',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    zIndex: 1000,
                    pointerEvents: 'none',
                    transform: 'translate(-50%, -100%)',
                    marginTop: '-10px',
                    whiteSpace: 'nowrap'
                }}>
                    <strong>{hoveredSlot.label}</strong>
                    <br />
                    <span style={{ color: '#9ca3af' }}>
                        Score: {hoveredSlot.normalized}%
                    </span>
                </div>
            )}

            {/* Best Slots Summary */}
            <div style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid #f3f4f6',
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap'
            }}>
                <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>
                    <i className="fa-solid fa-star" style={{ color: '#f59e0b', marginRight: '4px' }}></i>
                    Top slots:
                </span>
                {Scheduling.getBestTimes(platform, 3).map((slot, idx) => (
                    <span
                        key={idx}
                        onClick={() => onSelectSlot && onSelectSlot(slot)}
                        style={{
                            fontSize: '12px',
                            padding: '4px 10px',
                            background: idx === 0 ? '#fef3c7' : '#f3f4f6',
                            color: idx === 0 ? '#92400e' : '#374151',
                            borderRadius: '999px',
                            fontWeight: '500',
                            cursor: onSelectSlot ? 'pointer' : 'default'
                        }}
                    >
                        {slot.label}
                    </span>
                ))}
            </div>
        </div>
    );
}
