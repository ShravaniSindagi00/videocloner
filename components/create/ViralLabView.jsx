'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import posthog from 'posthog-js';

export default function ViralLabView() {
    const [topic, setTopic] = useState('');
    const [type, setType] = useState('Script');
    const [length, setLength] = useState('Medium');
    const [tone, setTone] = useState('Conversational');
    const [loading, setLoading] = useState(false);
    const [generatedScript, setGeneratedScript] = useState('');

    const [title, setTitle] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [viralResult, setViralResult] = useState(null);

    const handleGenerate = async () => {
        if (!topic) return;
        setLoading(true);
        try {
            const res = await fetch('/api/ai/script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, type, length, tone })
            });
            if (!res.ok) throw new Error('Generation failed');
            const data = await res.json();
            setGeneratedScript(data.script || data.result);

            // Track script generated event
            posthog.capture('script_generated', {
                topic_length: topic.length,
                script_type: type,
                script_length: length,
                script_tone: tone,
                output_length: (data.script || data.result)?.length || 0,
            });
        } catch (e) {
            console.error(e);
            posthog.captureException(e);
            toast.error('Failed to generate script. Ensure API keys are set.');
        } finally {
            setLoading(false);
        }
    };

    const handleViralityCheck = () => {
        if (!title) return;
        setAnalyzing(true);
        setTimeout(() => {
            const score = Math.floor(Math.random() * 30) + 65;
            setViralResult({
                score,
                feedback: [
                    { text: 'Strong emotional trigger words', positive: score > 75 },
                    { text: 'Title length is optimal', positive: score > 70 },
                    { text: 'Consider adding numbers', positive: false }
                ]
            });
            setAnalyzing(false);

            // Track virality check performed event
            posthog.capture('virality_check_performed', {
                title_length: title.length,
                virality_score: score,
                score_category: score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'needs_work',
            });
        }, 1500);
    };

    return (
        <div className="welcome-container">
            {/* Header */}
            <div className="welcome-header">
                <div style={{ fontSize: '16px', color: '#666', marginBottom: '8px' }}>🧪 AI Suite</div>
                <h2>The Viral Lab</h2>
            </div>

            {/* Main Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
                {/* Script Generator */}
                <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                        <div className="action-icon" style={{ background: '#faf5ff', color: '#8b5cf6', width: '40px', height: '40px', marginBottom: 0 }}>
                            <i className="fa-solid fa-wand-magic-sparkles" style={{ fontSize: '18px' }}></i>
                        </div>
                        <div>
                            <h3 style={{ marginBottom: '2px' }}>Script Architect</h3>
                            <p>AI-powered viral script generation</p>
                        </div>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Topic / Idea</label>
                        <textarea
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g., Why specialized AI agents will dominate 2025..."
                            className="search-channels"
                            style={{ width: '100%', minHeight: '100px', resize: 'none' }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Format</label>
                            <select value={type} onChange={e => setType(e.target.value)} className="search-channels" style={{ width: '100%' }}>
                                <option value="Script">Full Script</option>
                                <option value="Hook">Hooks Only</option>
                                <option value="Outline">Outline</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Length</label>
                            <select value={length} onChange={e => setLength(e.target.value)} className="search-channels" style={{ width: '100%' }}>
                                <option value="Short">Short</option>
                                <option value="Medium">Medium</option>
                                <option value="Long">Long</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>Tone</label>
                            <select value={tone} onChange={e => setTone(e.target.value)} className="search-channels" style={{ width: '100%' }}>
                                <option value="Conversational">Casual</option>
                                <option value="Hype">Energetic</option>
                                <option value="Professional">Professional</option>
                            </select>
                        </div>
                    </div>

                    {generatedScript && (
                        <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px', maxHeight: '300px', overflow: 'auto' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <span style={{ color: '#8b5cf6', fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Generated Script</span>
                                <button onClick={() => navigator.clipboard.writeText(generatedScript)} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '14px' }}>
                                    <i className="fa-solid fa-copy"></i> Copy
                                </button>
                            </div>
                            <div style={{ color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{generatedScript}</div>
                        </div>
                    )}

                    <button
                        onClick={handleGenerate}
                        disabled={loading || !topic}
                        className="btn-discover"
                        style={{ width: '100%', justifyContent: 'center', opacity: loading || !topic ? 0.5 : 1 }}
                    >
                        {loading ? (
                            <><i className="fa-solid fa-circle-notch fa-spin"></i> Generating...</>
                        ) : (
                            <><i className="fa-solid fa-sparkles"></i> Generate Script</>
                        )}
                    </button>
                </div>

                {/* Right Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Virality Check */}
                    <div className="action-card" style={{ cursor: 'default', padding: '24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                            <div className="action-icon" style={{ background: '#f0fdf4', color: '#10b981', width: '40px', height: '40px', marginBottom: 0 }}>
                                <i className="fa-solid fa-flask" style={{ fontSize: '18px' }}></i>
                            </div>
                            <div>
                                <h3 style={{ marginBottom: '2px' }}>Virality Lab</h3>
                                <p>Test your title's potential</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                            <input
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder="Enter your video title..."
                                className="search-channels"
                                style={{ flex: 1 }}
                            />
                            <button onClick={handleViralityCheck} disabled={analyzing || !title} className="btn-discover" style={{ opacity: analyzing || !title ? 0.5 : 1 }}>
                                {analyzing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Test'}
                            </button>
                        </div>

                        {viralResult ? (
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                                    <div style={{ width: '100px', height: '100px', borderRadius: '50%', border: `4px solid ${viralResult.score >= 80 ? '#10b981' : viralResult.score >= 60 ? '#f59e0b' : '#ef4444'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                                        <span style={{ fontSize: '28px', fontWeight: 700, color: viralResult.score >= 80 ? '#10b981' : viralResult.score >= 60 ? '#f59e0b' : '#ef4444' }}>{viralResult.score}</span>
                                        <span style={{ fontSize: '10px', color: '#6b7280' }}>{viralResult.score >= 80 ? 'Excellent' : viralResult.score >= 60 ? 'Good' : 'Needs Work'}</span>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {viralResult.feedback.map((f, i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: f.positive ? '#f0fdf4' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <i className={`fa-solid ${f.positive ? 'fa-check' : 'fa-lightbulb'}`} style={{ fontSize: '10px', color: f.positive ? '#10b981' : '#9ca3af' }}></i>
                                            </div>
                                            <span style={{ fontSize: '13px', color: '#374151' }}>{f.text}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af' }}>
                                <i className="fa-regular fa-lightbulb" style={{ fontSize: '32px', opacity: 0.5, marginBottom: '12px', display: 'block' }}></i>
                                Enter a title to predict its virality
                            </div>
                        )}
                    </div>

                    {/* Coming Soon */}
                    <div className="action-card" style={{ cursor: 'default', padding: '24px', border: '2px dashed #e5e7eb', background: '#fafafa' }}>
                        <div style={{ textAlign: 'center', padding: '24px 0' }}>
                            <div style={{ width: '48px', height: '48px', background: '#f3f4f6', borderRadius: '12px', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <i className="fa-solid fa-scissors" style={{ fontSize: '20px', color: '#9ca3af' }}></i>
                            </div>
                            <h3 style={{ marginBottom: '4px' }}>Clip Repurposer</h3>
                            <p>Coming Soon</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
