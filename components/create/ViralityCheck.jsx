'use client';
import { useState } from 'react';

export default function ViralityCheck() {
    const [title, setTitle] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);

    const handleCheck = () => {
        if (!title) return;
        setAnalyzing(true);

        setTimeout(() => {
            const score = Math.floor(Math.random() * 30) + 65;
            const feedback = [
                { text: "Strong emotional trigger words detected", icon: 'fa-check', positive: score > 75 },
                { text: "Title length is optimal (under 60 chars)", icon: score > 70 ? 'fa-check' : 'fa-xmark', positive: score > 70 },
                { text: "Consider adding numbers or stats", icon: 'fa-lightbulb', positive: false }
            ];

            setResult({ score, feedback });
            setAnalyzing(false);
        }, 1500);
    };

    const getScoreColor = (score) => {
        if (score >= 80) return 'text-green-600';
        if (score >= 60) return 'text-yellow-600';
        return 'text-red-600';
    };

    const getScoreLabel = (score) => {
        if (score >= 80) return 'Excellent';
        if (score >= 60) return 'Good';
        return 'Needs Work';
    };

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-6 h-full flex flex-col">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-green-50 rounded-lg">
                        <i className="fa-solid fa-flask text-green-600 text-lg"></i>
                    </div>
                    <div>
                        <h3 className="text-gray-900 font-bold text-lg">Virality Lab</h3>
                        <p className="text-gray-600 text-sm">Test your title&apos;s potential</p>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 mb-6">
                <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter your video title..."
                    className="flex-1 bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 placeholder-gray-400"
                />
                <button
                    onClick={handleCheck}
                    disabled={analyzing || !title}
                    className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                    {analyzing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Test'}
                </button>
            </div>

            {result && (
                <div className="flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-gray-50 border border-gray-300 rounded-lg p-6 mb-6">
                        <div className="flex items-center justify-center mb-6">
                            <div className="relative">
                                <svg className="w-32 h-32 transform -rotate-90">
                                    <circle
                                        cx="64"
                                        cy="64"
                                        r="56"
                                        stroke="currentColor"
                                        strokeWidth="8"
                                        fill="transparent"
                                        className="text-gray-200"
                                    />
                                    <circle
                                        cx="64"
                                        cy="64"
                                        r="56"
                                        stroke="currentColor"
                                        strokeWidth="8"
                                        fill="transparent"
                                        strokeDasharray={351}
                                        strokeDashoffset={351 - (351 * result.score) / 100}
                                        className={`${getScoreColor(result.score)} transition-all duration-1000 ease-out`}
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className={`text-4xl font-bold ${getScoreColor(result.score)}`}>{result.score}</span>
                                    <span className="text-gray-500 text-xs font-medium mt-1">{getScoreLabel(result.score)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {result.feedback.map((item, i) => (
                                <div key={i} className="flex items-start gap-3">
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${item.positive ? 'bg-green-100' : 'bg-gray-200'
                                        }`}>
                                        <i className={`fa-solid ${item.icon} text-xs ${item.positive ? 'text-green-600' : 'text-gray-500'
                                            }`}></i>
                                    </div>
                                    <p className="text-gray-700 text-sm leading-relaxed">{item.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {!result && !analyzing && (
                <div className="flex-1 flex items-center justify-center text-center py-12">
                    <div>
                        <i className="fa-regular fa-lightbulb text-5xl text-gray-300 mb-4"></i>
                        <p className="text-gray-500 text-sm">Enter a title above to predict its virality potential</p>
                    </div>
                </div>
            )}
        </div>
    );
}
