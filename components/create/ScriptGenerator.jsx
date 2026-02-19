'use client';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

export default function ScriptGenerator({ onGenerate }) {
    const [topic, setTopic] = useState('');
    const [type, setType] = useState('Script');
    const [length, setLength] = useState('Medium');
    const [tone, setTone] = useState('Conversational');
    const [loading, setLoading] = useState(false);
    const [generatedScript, setGeneratedScript] = useState('');

    // My Styles Integration
    const [userStyles, setUserStyles] = useState([]);
    const [selectedStyle, setSelectedStyle] = useState('');

    useEffect(() => {
        fetch('/api/mystyle')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setUserStyles(data);
                }
            })
            .catch(err => console.error('Failed to fetch styles:', err));
    }, []);

    const handleGenerate = async () => {
        if (!topic) return;
        setLoading(true);
        try {
            const res = await fetch('/api/ai/script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic,
                    type,
                    length,
                    tone,
                    userStyle: selectedStyle // Pass the style prompt
                })
            });

            if (!res.ok) throw new Error('Generation failed');

            const data = await res.json();
            setGeneratedScript(data.script || data.result);
        } catch (e) {
            console.error(e);
            toast.error('Failed to generate script. Ensure API keys are set.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-6 h-full flex flex-col">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-purple-50 rounded-lg">
                        <i className="fa-solid fa-wand-magic-sparkles text-purple-600 text-lg"></i>
                    </div>
                    <div>
                        <h3 className="text-gray-900 font-bold text-lg">Script Architect</h3>
                        <p className="text-gray-600 text-sm">AI-powered viral script generation</p>
                    </div>
                </div>
            </div>

            <div className="space-y-4 flex-1">
                <div>
                    <label className="block text-gray-700 text-sm font-medium mb-2">Topic / Idea</label>
                    <textarea
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g., Why specialized AI agents will dominate 2025..."
                        className="w-full h-32 bg-gray-50 border border-gray-300 rounded-lg p-4 text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-400"
                    />
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="block text-gray-700 text-sm font-medium mb-2">Format</label>
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-300 text-gray-900 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="Script">Full Script</option>
                            <option value="Hook">Hooks Only</option>
                            <option value="Outline">Outline</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-gray-700 text-sm font-medium mb-2">Length</label>
                        <select
                            value={length}
                            onChange={(e) => setLength(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-300 text-gray-900 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="Short">Short</option>
                            <option value="Medium">Medium</option>
                            <option value="Long">Long</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-gray-700 text-sm font-medium mb-2">Tone</label>
                        <select
                            value={tone}
                            onChange={(e) => setTone(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-300 text-gray-900 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="Conversational">Casual</option>
                            <option value="Hype">Energetic</option>
                            <option value="Professional">Professional</option>
                        </select>
                    </div>
                </div>

                {/* My Styles Dropdown */}
                {userStyles.length > 0 && (
                    <div>
                        <label className="block text-gray-700 text-sm font-medium mb-2">
                            <i className="fa-solid fa-fingerprint text-purple-600 mr-2"></i>
                            My Style (Optional)
                        </label>
                        <select
                            value={selectedStyle}
                            onChange={(e) => setSelectedStyle(e.target.value)}
                            className="w-full bg-purple-50 border border-purple-200 text-gray-900 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="">-- No Specific Style --</option>
                            {userStyles.map(style => (
                                <option key={style.id} value={style.prompt}>
                                    {style.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {generatedScript && (
                    <div className="bg-gray-50 border border-gray-300 rounded-lg p-6 max-h-96 overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-purple-600 font-bold text-sm uppercase tracking-wider">Generated Script</span>
                            <button
                                onClick={() => navigator.clipboard.writeText(generatedScript)}
                                className="text-gray-600 hover:text-purple-600 transition-colors text-sm font-medium flex items-center gap-2"
                            >
                                <i className="fa-solid fa-copy"></i> Copy
                            </button>
                        </div>
                        <div className="text-gray-900 prose prose-sm max-w-none">
                            {generatedScript.split('\n').map((line, i) => {
                                if (line.startsWith('###')) {
                                    return <h3 key={i} className="text-purple-600 font-bold text-lg mt-4 mb-2">{line.replace('###', '')}</h3>;
                                }
                                return <p key={i} className="mb-2 text-gray-700 leading-relaxed">{line}</p>;
                            })}
                        </div>
                    </div>
                )}
            </div>

            <button
                onClick={handleGenerate}
                disabled={loading || !topic}
                className={`mt-6 w-full py-4 rounded-lg font-semibold transition-all ${loading || !topic
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-purple-600 hover:bg-purple-700 text-white shadow-sm'
                    }`}
            >
                {loading ? (
                    <span className="flex items-center justify-center gap-2">
                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                        Generating...
                    </span>
                ) : (
                    <span className="flex items-center justify-center gap-2">
                        <i className="fa-solid fa-sparkles"></i>
                        Generate Script
                    </span>
                )}
            </button>
        </div>
    );
}
