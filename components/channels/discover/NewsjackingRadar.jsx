'use client';

import { useState } from 'react';

export default function NewsjackingRadar({ onTopicClick }) {
    const [trends] = useState([
        { id: 1, topic: 'AI Wearables', velocity: 450, volume: 'High', sentiment: 'Mixed' },
        { id: 2, topic: 'GPT-5 Rumors', velocity: 320, volume: 'Med', sentiment: 'Positive' },
        { id: 3, topic: 'Creator Economy 2.0', velocity: 180, volume: 'Low', sentiment: 'Neutral' },
        { id: 4, topic: 'Shorts vs Reels', velocity: 125, volume: 'High', sentiment: 'Controversial' },
    ]);

    return (
        <div className="w-full max-w-3xl mx-auto mb-10 overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded animate-pulse">
                    LIVE
                </span>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                    Newsjacking Radar
                </h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {trends.map((trend) => (
                    <button
                        key={trend.id}
                        onClick={() => onTopicClick(trend.topic)}
                        className="bg-white border border-gray-100 p-3 rounded-lg shadow-sm hover:shadow-md hover:border-red-100 transition-all text-left group"
                    >
                        <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-medium text-gray-400">
                                #{trend.id}
                            </span>
                            <span className="text-green-600 text-xs font-bold flex items-center gap-1 bg-green-50 px-1.5 py-0.5 rounded">
                                <i className="fa-solid fa-arrow-trend-up"></i>
                                {trend.velocity}%
                            </span>
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm group-hover:text-red-600 transition-colors truncate">
                            {trend.topic}
                        </h4>
                        <div className="text-[10px] text-gray-400 mt-1 flex gap-2">
                            <span>Vol: {trend.volume}</span>
                            <span>•</span>
                            <span>{trend.sentiment}</span>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
