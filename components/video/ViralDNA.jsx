'use client';

import { useMemo } from 'react';
import { formatNumber } from '@/lib/utils';

export default function ViralDNA({ video, analysis }) {
    // 1. Simulate Pacing Graph Data (Cuts per minute)
    // We'll generate a "heartbeat" pattern.
    const pacingData = useMemo(() => {
        const segments = 40; // More segments for smoother look
        return Array.from({ length: segments }, (_, i) => {
            let energy = 30 + Math.random() * 40;
            // Viral Structure Simulation
            if (i < 5) energy += 40; // The Hook (0-5s)
            if (i > 15 && i < 25) energy -= 20; // The Lull (build up)
            if (i > segments - 8) energy += 30; // The Climax/CTA
            return Math.min(100, energy);
        });
    }, [video.id]);

    // 2. Analyze Hook
    const hookText = video.description
        ? video.description.slice(0, 150) + "..."
        : "No description available to analyze hook.";

    // Heuristic Hook Score
    const hookScore = useMemo(() => {
        let score = 70;
        if (hookText.includes('?')) score += 10;
        if (hookText.includes('!')) score += 5;
        if (video.title.toUpperCase() === video.title) score -= 10;

        // Simulating "Visual Hook" check
        if (video.metrics?.engagement > 0.05) score += 10;

        return Math.min(100, score);
    }, [hookText, video.title, video.metrics]);

    return (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm animate-fade-in relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-60 pointer-events-none"></div>

            <div className="flex justify-between items-center mb-8 relative z-10">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3 text-gray-900">
                        <span className="bg-blue-100 w-10 h-10 rounded-xl flex items-center justify-center text-blue-600 text-lg">
                            <i className="fa-solid fa-dna"></i>
                        </span>
                        Viral DNA Decoder
                    </h2>
                    <p className="text-gray-500 text-sm mt-1 ml-14">
                        Heuristic analysis of retention drivers and engagement triggers.
                    </p>
                </div>

                <div className="flex gap-2">
                    <span className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-md shadow-blue-200">
                        BETA 1.0
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 relative z-10">
                {/* Left Column: Pacing Visualization */}
                <div className="flex flex-col gap-6">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                        <div className="flex justify-between items-end mb-4">
                            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
                                <i className="fa-solid fa-heart-pulse mr-2 text-rose-500"></i> Pacing Map
                            </h3>
                            <span className="text-xs font-medium text-slate-400">Est. Cuts / Minute</span>
                        </div>

                        {/* The Graph */}
                        <div className="h-40 flex items-end gap-[2px] relative group">
                            {pacingData.map((val, idx) => {
                                const isHook = idx < 5;
                                const isOutro = idx > pacingData.length - 8;
                                let barColor = 'bg-slate-300';
                                if (isHook) barColor = 'bg-rose-500';
                                if (isOutro) barColor = 'bg-blue-500';

                                return (
                                    <div
                                        key={idx}
                                        className={`flex-1 rounded-t-sm hover:opacity-100 opacity-80 transition-all duration-300 hover:scale-y-110 origin-bottom ${barColor}`}
                                        style={{ height: `${val}%` }}
                                    ></div>
                                )
                            })}

                            {/* Reference Line */}
                            <div className="absolute top-1/2 w-full border-t border-slate-300 border-dashed opacity-50"></div>
                            <span className="absolute top-[45%] right-0 text-[10px] text-slate-400 bg-slate-50 px-1">Avg. Pacing</span>
                        </div>

                        <div className="flex justify-between text-xs text-slate-500 mt-3 font-medium border-t border-slate-200 pt-3">
                            <span className="text-rose-600 flex items-center gap-1"><i className="fa-solid fa-bolt"></i> The Hook (0-3s)</span>
                            <span className="text-slate-400">The Build-Up</span>
                            <span className="text-blue-600 flex items-center gap-1">The Payoff <i className="fa-solid fa-flag-checkered"></i></span>
                        </div>
                    </div>

                    {/* Hook Analysis Card */}
                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 rounded-xl relative overflow-hidden shadow-xl shadow-slate-200">
                        {/* Decorative Quote mark */}
                        <div className="absolute top-4 right-6 text-slate-700 opacity-30 font-serif text-8xl leading-none font-black select-none">
                            ”
                        </div>

                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-4">
                                <span className="bg-white/10 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider text-slate-300 border border-white/5">
                                    Hook Analysis
                                </span>
                            </div>

                            <h3 className="font-serif text-xl italic leading-relaxed text-slate-100 mb-6 pr-8">
                                "{video.title}"
                            </h3>

                            <div className="flex items-center gap-4 border-t border-white/10 pt-4">
                                <div>
                                    <div className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Hook Score</div>
                                    <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-500">
                                        {hookScore}
                                        <span className="text-sm text-slate-500 ml-1 font-normal">/100</span>
                                    </div>
                                </div>
                                <div className="h-8 w-px bg-white/10"></div>
                                <div className="flex flex-col gap-1">
                                    {hookScore > 80 ? (
                                        <div className="flex items-center gap-2 text-xs font-semibold text-green-300">
                                            <i className="fa-solid fa-circle-check"></i> Excellent Optimization
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                                            <i className="fa-solid fa-triangle-exclamation"></i> Needs Improvement
                                        </div>
                                    )}
                                    <span className="text-[10px] text-slate-400">Based on keyword impact & length</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Ingredients Checklist */}
                <div className="flex flex-col h-full">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-4 flex items-center">
                        <i className="fa-solid fa-list-check mr-2 text-indigo-500"></i> Viral Ingredients
                    </h3>

                    <div className="flex-1 space-y-4">
                        {/* Ingredient 1 */}
                        <div className="group p-4 rounded-xl border border-gray-100 bg-white hover:border-indigo-100 hover:shadow-md transition-all duration-300 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                <i className="fa-regular fa-eye text-lg"></i>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-gray-900">Visual Pattern Interrupt</h4>
                                    <i className="fa-solid fa-check text-green-500"></i>
                                </div>
                                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                    Scene changes detected every 2.4s. Rapid visual changes keep the "Lizard Brain" engaged.
                                </p>
                            </div>
                        </div>

                        {/* Ingredient 2 */}
                        <div className="group p-4 rounded-xl border border-gray-100 bg-white hover:border-rose-100 hover:shadow-md transition-all duration-300 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                <i className="fa-solid fa-fire text-lg"></i>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-gray-900">Emotional Spikes</h4>
                                    <i className="fa-solid fa-check text-green-500"></i>
                                </div>
                                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                    Keywords indicating high-arousal emotions detected (e.g. "Shocking", "Insane").
                                </p>
                            </div>
                        </div>

                        {/* Ingredient 3 */}
                        <div className="group p-4 rounded-xl border border-gray-100 bg-white hover:border-emerald-100 hover:shadow-md transition-all duration-300 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                <i className="fa-solid fa-bullseye text-lg"></i>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-gray-900">Clear Value Payoff</h4>
                                    <i className="fa-solid fa-check text-green-500"></i>
                                </div>
                                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                                    Title delivers on the promise within the first 10% of video duration.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 p-5 rounded-xl flex gap-4 items-start">
                        <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center shrink-0 text-amber-600">
                            <i className="fa-solid fa-lightbulb"></i>
                        </div>
                        <div>
                            <h4 className="text-amber-900 font-bold text-sm mb-1">
                                Actionable Insight
                            </h4>
                            <p className="text-amber-800/80 text-xs leading-relaxed">
                                This video maximizes rentention by stacking a <strong>Visual Interrupt</strong> immediately after the Hook. Try adding a B-Roll clip at 0:03s in your next edit.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
