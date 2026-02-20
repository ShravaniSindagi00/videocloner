'use client';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

export default function ScriptGeneratorModal({ onGenerate, onClose }) {
    const [topic, setTopic] = useState('');
    const [type, setType] = useState('Script');
    const [length, setLength] = useState('Medium');
    const [tone, setTone] = useState('Conversational');
    const [loading, setLoading] = useState(false);

    // My Styles Integration
    const [userStyles, setUserStyles] = useState([]);
    const [selectedStyle, setSelectedStyle] = useState('');

    useEffect(() => {
        fetch('/api/mystyle')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setUserStyles(data);
            })
            .catch(e => console.error(e));
    }, []);

    const handleGenerate = async () => {
        if (!topic) {
            toast.warning('Please enter a topic');
            return;
        }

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
                    userStyle: selectedStyle
                })
            });

            if (!res.ok) throw new Error('Generation failed');

            const data = await res.json();
            const generatedScript = data.script || data.result;

            // Pass generated script to parent
            onGenerate(generatedScript);
            onClose();
        } catch (e) {
            console.error(e);
            toast.error('Failed to generate script. Ensure API keys are set.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '24px',
                maxWidth: '500px',
                width: '100%',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
                        🪄 AI Script Generator
                    </h3>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '20px',
                            color: '#6b7280',
                            cursor: 'pointer',
                            padding: '4px 8px'
                        }}
                    >
                        ×
                    </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Topic */}
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                            Topic / Idea *
                        </label>
                        <textarea
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g., Why specialized AI agents will dominate 2025..."
                            rows={3}
                            style={{
                                width: '100%',
                                padding: '12px',
                                fontSize: '14px',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                outline: 'none',
                                fontFamily: 'inherit',
                                resize: 'vertical'
                            }}
                        />
                    </div>

                    {/* Options Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Format
                            </label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    background: 'white'
                                }}
                            >
                                <option value="Script">Full Script</option>
                                <option value="Hook">Hooks Only</option>
                                <option value="Outline">Outline</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Length
                            </label>
                            <select
                                value={length}
                                onChange={(e) => setLength(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    background: 'white'
                                }}
                            >
                                <option value="Short">Short</option>
                                <option value="Medium">Medium</option>
                                <option value="Long">Long</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Tone
                            </label>
                            <select
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    background: 'white'
                                }}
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
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                <i className="fa-solid fa-fingerprint" style={{ color: '#7c3aed', marginRight: '6px' }}></i>
                                My Style (Optional)
                            </label>
                            <select
                                value={selectedStyle}
                                onChange={(e) => setSelectedStyle(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    fontSize: '14px',
                                    border: '1px solid #e9d5ff', // Light purple border
                                    borderRadius: '8px',
                                    outline: 'none',
                                    background: '#faf5ff', // Light purple bg
                                    color: '#111827'
                                }}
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

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                        <button
                            onClick={onClose}
                            style={{
                                flex: 1,
                                padding: '12px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#374151',
                                background: 'white',
                                border: '1px solid #d1d5db',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleGenerate}
                            disabled={loading || !topic}
                            style={{
                                flex: 1,
                                padding: '12px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: loading || !topic ? '#9ca3af' : '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: loading || !topic ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {loading ? (
                                <>
                                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <i className="fa-solid fa-sparkles"></i>
                                    Generate
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
