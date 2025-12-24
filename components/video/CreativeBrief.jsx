'use client';

import { useState } from 'react';

export default function CreativeBrief({ video, isOpen, onClose }) {
    if (!isOpen) return null;

    const [format, setFormat] = useState('Short-form');
    const [tone, setTone] = useState('Energetic');

    // Auto-generate content based on video metadata
    const hookIdea = video.title.includes('?')
        ? `Start with the question: "${video.title}"`
        : `Start with a visual hook related to ${video.title}`;

    const handleCopy = () => {
        const briefText = `
CREATIVE BRIEF: ${video.title}
Format: ${format} | Tone: ${tone}

HOOK (0-3s):
${hookIdea}
- Visual: Fast cuts, high contrast.

BODY (3-45s):
Key Message: ${video.description?.slice(0, 100)}...
- Focus on the main value prop.
- Keep pacing tight (change angle every 3s).

CTA (45-60s):
- Call to action: "Follow for more".

NOTES:
- Reference Video: ${video.id}
        `;
        navigator.clipboard.writeText(briefText);
        alert("Brief copied to clipboard!");
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in">
                <div className="bg-gray-50 border-b border-gray-100 p-4 flex justify-between items-center">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <i className="fa-solid fa-file-pen text-blue-600"></i> Auto-Generated Brief
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <i className="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>

                <div className="p-6">
                    <div className="flex gap-4 mb-6">
                        <div className="flex-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Format</label>
                            <select
                                value={format}
                                onChange={(e) => setFormat(e.target.value)}
                                className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                            >
                                <option>Short-form (Reels/TikTok)</option>
                                <option>Long-from (YouTube)</option>
                                <option>Ad Creative</option>
                            </select>
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tone</label>
                            <select
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                            >
                                <option>Energetic</option>
                                <option>Educational</option>
                                <option>Controversial</option>
                                <option>Calm/ASMR</option>
                            </select>
                        </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 font-mono text-sm text-slate-700 whitespace-pre-wrap leading-relaxed shadow-inner">
                        {`CREATIVE BRIEF: ${video.title}
Format: ${format} | Tone: ${tone}

HOOK (0-3s):
${hookIdea}
- Visual: Fast cuts, high contrast.

BODY (3-45s):
Key Message: ${video.description ? video.description.slice(0, 100) + "..." : "Cover main points."}
- Focus on the main value prop.
- Keep pacing tight (change angle every 3s).

CTA (45-60s):
- Call to action: "Follow for more".

NOTES:
- Reference Video ID: ${video.id}`}
                    </div>
                </div>

                <div className="bg-gray-50 border-t border-gray-100 p-4 flex justify-end gap-3 transition">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-lg">
                        Cancel
                    </button>
                    <button onClick={handleCopy} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 shadow-sm">
                        <i className="fa-regular fa-copy"></i> Copy to Clipboard
                    </button>
                </div>
            </div>
        </div>
    );
}
