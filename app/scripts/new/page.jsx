'use client';

import { useState, useEffect } from 'react';
import ResearchDisplay from '@/components/scripts/ResearchDisplay.jsx';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import ScriptRefinement from '@/components/scripts/ScriptRefinement.jsx';
import useAuth from '@/hooks/useAuth';
import { deductTokens } from '@/lib/tokens/deductTokens';
import { TOKEN_COSTS } from '@/lib/tokens/costs';

export default function NewScriptPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [tokenBalance, setTokenBalance] = useState(null);

    // Step states
    const [topic, setTopic] = useState('');
    const [prompt, setPrompt] = useState(''); // NEW: Prompt/Instruction state
    const [research, setResearch] = useState(null);
    const [hooks, setHooks] = useState([]);
    const [selectedHook, setSelectedHook] = useState(null);
    const [style, setStyle] = useState('');
    const [stylePrompt, setStylePrompt] = useState(''); // Store the full prompt for custom styles
    const [language, setLanguage] = useState('English');
    const [scriptId, setScriptId] = useState(null);
    const [userStyles, setUserStyles] = useState([]);
    const [finalScript, setFinalScript] = useState('');
    const [viewMode, setViewMode] = useState('editor'); // 'editor' or 'preview'

    // UI states
    const [loading, setLoading] = useState({ research: false, hooks: false, script: false });
    const [error, setError] = useState('');
    const [completedSteps, setCompletedSteps] = useState({ topic: false, research: false, hook: false, style: false, script: false });
    const [tokenModal, setTokenModal] = useState(null); // { action, cost, available }

    // Fetch token balance
    useEffect(() => {
        if (user?.id) {
            fetch(`/api/credits?userId=${user.id}`)
                .then(res => res.json())
                .then(data => setTokenBalance(data.balance ?? 0))
                .catch(() => setTokenBalance(0));
        }
    }, [user]);

    // Fetch user custom styles
    useEffect(() => {
        const fetchUserStyles = async () => {
            if (!user?.username) return;
            try {
                const res = await fetch(`/api/mystyle?username=${encodeURIComponent(user.username)}`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setUserStyles(data);
                }
            } catch (err) {
                console.error('Failed to fetch user styles:', err);
            }
        };
        fetchUserStyles();
    }, [user]);

    // Helper to refresh token balance after deduction
    const refreshTokenBalance = async () => {
        if (user?.id) {
            try {
                const res = await fetch(`/api/credits?userId=${user.id}`);
                const data = await res.json();
                setTokenBalance(data.balance ?? 0);
            } catch {
                // silently fail
            }
        }
    };

    // Handle Remix Data
    useEffect(() => {
        // Only run on client
        if (typeof window === 'undefined') return;
        
        const remixScript = localStorage.getItem('remix_script');
        const remixPrompt = localStorage.getItem('remix_prompt');
        const remixTopic = localStorage.getItem('remix_topic');

        console.log('NewScriptPage: Checking for remix data:', { hasScript: !!remixScript, hasPrompt: !!remixPrompt, hasTopic: !!remixTopic });

        if (remixTopic) {
            setTopic(remixTopic);
        }

        if (remixScript || remixPrompt) {
            let combinedPrompt = '';
            if (remixPrompt) combinedPrompt += `Instruction: ${remixPrompt}\n\n`;
            if (remixScript) combinedPrompt += `Transcript: ${remixScript}`;

            console.log('NewScriptPage: Pre-filling prompt');
            setPrompt(combinedPrompt.trim());

            // Clear to avoid re-triggering
            localStorage.removeItem('remix_script');
            localStorage.removeItem('remix_prompt');
            localStorage.removeItem('remix_topic');
        }
    }, []);

    const styles = ['Conversational', 'Professional', 'Educational', 'Hype', 'Storytelling'];
    const languages = ['English', 'Arabic'];

    // ═══════════════════════════════════════════════════════════════
    // STEP 1: Save Topic & Research
    // ═══════════════════════════════════════════════════════════════
    const handleSaveTopic = async () => {
        if (!topic.trim()) {
            setError('Please enter a topic');
            return;
        }

        setLoading(prev => ({ ...prev, research: true }));
        setError('');

        try {
            // Deduct tokens for research BEFORE making the AI call
            const deductResult = await deductTokens('SCRIPT_RESEARCH');
            if (!deductResult.success) {
                if (deductResult.error === 'Insufficient tokens') {
                    setTokenModal({ action: 'Research', cost: TOKEN_COSTS.SCRIPT_RESEARCH, available: deductResult.available ?? 0 });
                } else {
                    setError(deductResult.error || 'Failed to deduct tokens');
                }
                setLoading(prev => ({ ...prev, research: false }));
                return;
            }

            // Create script draft
            const createResponse = await fetch('/api/scripts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic: topic.trim(),
                    status: 'draft',
                    metadata: { language }
                })
            });
            const createData = await createResponse.json();
            console.log("Create Script Response:", createData); // DEBUG LOG

            if (createData.success) {
                console.log("Setting Script ID:", createData.script.id); // DEBUG LOG
                setScriptId(createData.script.id);
            } else {
                throw new Error(createData.error || 'Failed to create script');
            }

            // Research the topic using Perplexity or extract from prompt using Gemini
            const researchResponse = await fetch('/api/ai/research', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    topic: topic.trim(),
                    prompt: prompt.trim(),
                    language: language
                })
            });

            const researchData = await researchResponse.json();

            if (researchData.success) {
                setResearch(researchData.data);
                setCompletedSteps(prev => ({ ...prev, topic: true }));
            } else {
                throw new Error(researchData.error || 'Failed to research topic');
            }

            // Refresh balance after successful deduction
            await refreshTokenBalance();
        } catch (err) {
            console.error(err);
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(prev => ({ ...prev, research: false }));
        }
    };

    // ═══════════════════════════════════════════════════════════════
    // STEP 2: Approve Research & Generate Hooks
    // ═══════════════════════════════════════════════════════════════
    const handleApproveResearch = async () => {
        setLoading(prev => ({ ...prev, hooks: true }));
        setError('');

        try {
            // Deduct tokens for hook generation BEFORE making the AI call
            const deductResult = await deductTokens('GENERATE_HOOK');
            if (!deductResult.success) {
                if (deductResult.error === 'Insufficient tokens') {
                    setTokenModal({ action: 'Hook Generation', cost: TOKEN_COSTS.GENERATE_HOOK, available: deductResult.available ?? 0 });
                } else {
                    setError(deductResult.error || 'Failed to deduct tokens');
                }
                setLoading(prev => ({ ...prev, hooks: false }));
                return;
            }

            // Save research to script
            await fetch('/api/scripts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: scriptId,
                    research_data: research
                })
            });

            // Generate hooks
            const hooksResponse = await fetch('/api/ai/hooks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, research: research.summary, language })
            });

            const hooksData = await hooksResponse.json();

            if (hooksData.success) {
                setHooks(hooksData.hooks);
                setCompletedSteps(prev => ({ ...prev, research: true }));
            } else {
                throw new Error(hooksData.error || 'Failed to generate hooks');
            }

            // Refresh balance after successful deduction
            await refreshTokenBalance();
        } catch (err) {
            console.error(err);
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(prev => ({ ...prev, hooks: false }));
        }
    };

    // ═══════════════════════════════════════════════════════════════
    // STEP 3: Select Hook
    // ═══════════════════════════════════════════════════════════════
    const handleSelectHook = async (hook) => {
        setSelectedHook(hook);

        try {
            await fetch('/api/scripts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: scriptId,
                    selected_hook: hook.text,
                    hooks_generated: hooks
                })
            });
            setCompletedSteps(prev => ({ ...prev, hook: true }));
        } catch (err) {
            console.error(err);
        }
    };

    // ═══════════════════════════════════════════════════════════════
    // STEP 4: Select Style
    // ═══════════════════════════════════════════════════════════════
    const handleSelectStyle = (s, prompt = '') => {
        setStyle(s);
        setStylePrompt(prompt); // Store the full prompt for custom styles
        setCompletedSteps(prev => ({ ...prev, style: true }));
    };

    // ═══════════════════════════════════════════════════════════════
    // STEP 5: Generate Script
    // ═══════════════════════════════════════════════════════════════
    const handleGenerateScript = async () => {
        if (!scriptId) {
            setError('Script ID not found. Please start over.');
            return;
        }

        setLoading(prev => ({ ...prev, script: true }));
        setError('');

        try {
            // Deduct tokens for script generation BEFORE making the AI call
            const deductResult = await deductTokens('SCRIPT_GENERATE');
            if (!deductResult.success) {
                if (deductResult.error === 'Insufficient tokens') {
                    setTokenModal({ action: 'Script Generation', cost: TOKEN_COSTS.SCRIPT_GENERATE, available: deductResult.available ?? 0 });
                } else {
                    setError(deductResult.error || 'Failed to deduct tokens');
                }
                setLoading(prev => ({ ...prev, script: false }));
                return;
            }

            const response = await fetch(`/api/scripts/${scriptId}/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    style: stylePrompt || style, // Use custom prompt if available, otherwise use style name
                    length: 'Medium', 
                    format: 'Story', 
                    language 
                })
            });

            const data = await response.json();

            if (data.success) {
                setFinalScript(data.script.script_content);
                setCompletedSteps(prev => ({ ...prev, script: true }));
            } else {
                throw new Error(data.error || 'Failed to generate script');
            }

            // Refresh balance after successful deduction
            await refreshTokenBalance();
        } catch (err) {
            console.error(err);
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(prev => ({ ...prev, script: false }));
        }
    };

    const handleFinish = () => {
        router.push(`/scripts/${scriptId}`);
    };

    // ═══════════════════════════════════════════════════════════════
    // RENDER
    // ═══════════════════════════════════════════════════════════════
    return (
        <Layout currentView="scripts">
            {/* Insufficient Tokens Modal */}
            {tokenModal && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    animation: 'fadeIn 0.2s ease-out'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '32px',
                        maxWidth: '420px',
                        width: '90%',
                        boxShadow: '0 25px 50px rgba(0, 0, 0, 0.15)',
                        animation: 'slideUp 0.25s ease-out'
                    }}>
                        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                            <div style={{ fontSize: '48px', marginBottom: '12px' }}>🪙</div>
                            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
                                Not Enough Tokens
                            </h3>
                            <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                                You need more tokens to run <strong>{tokenModal.action}</strong>
                            </p>
                        </div>

                        <div style={{
                            background: '#f9fafb',
                            borderRadius: '12px',
                            padding: '16px',
                            marginBottom: '24px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '500', marginBottom: '4px' }}>Required</div>
                                <div style={{ fontSize: '20px', fontWeight: '700', color: '#dc2626' }}>{tokenModal.cost} tokens</div>
                            </div>
                            <div style={{ width: '1px', height: '40px', background: '#e5e7eb' }} />
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '500', marginBottom: '4px' }}>Your Balance</div>
                                <div style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>{tokenModal.available} tokens</div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <button
                                onClick={() => {
                                    setTokenModal(null);
                                    router.push('/billing');
                                }}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                                    border: 'none',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    transition: 'transform 0.1s, box-shadow 0.1s',
                                }}
                                onMouseOver={(e) => { e.target.style.transform = 'scale(1.02)'; e.target.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.3)'; }}
                                onMouseOut={(e) => { e.target.style.transform = 'scale(1)'; e.target.style.boxShadow = 'none'; }}
                            >
                                Get More Tokens
                            </button>
                            <button
                                onClick={() => setTokenModal(null)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    color: '#6b7280',
                                    background: 'transparent',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                Maybe Later
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .new-script-page {
                    min-height: 100vh;
                    background: #f9fafb;
                }
                
                .new-script-header {
                    background: white;
                    border-bottom: 1px solid #e5e7eb;
                    padding: 16px 32px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .new-script-step-indicators {
                    background: white;
                    border-bottom: 1px solid #e5e7eb;
                    padding: 16px 32px;
                }
                
                .step-indicators-container {
                    display: flex;
                    gap: 8px;
                    max-width: 800px;
                    margin: 0 auto;
                    justify-content: center;
                }
                
                .step-indicator-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-shrink: 0;
                }
                
                .step-indicator-badge {
                    padding: 6px 12px;
                    font-size: 13px;
                    font-weight: 500;
                    border-radius: 16px;
                    white-space: nowrap;
                    flex-shrink: 0;
                }
                
                .step-indicator-arrow {
                    color: #d1d5db;
                    flex-shrink: 0;
                }
                
                .main-content-container {
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 24px 20px;
                }
                
                .hook-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                    gap: 12px;
                }
                
                .style-buttons-container {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                
                /* Mobile & Tablet Responsiveness */
                @media (max-width: 1024px) {
                    .step-indicators-container {
                        max-width: none;
                        justify-content: flex-start;
                        overflow-x: auto;
                        overflow-y: hidden;
                        padding-bottom: 8px;
                        -webkit-overflow-scrolling: touch;
                        scrollbar-width: thin;
                    }
                    
                    .step-indicators-container::-webkit-scrollbar {
                        height: 4px;
                    }
                    
                    .step-indicators-container::-webkit-scrollbar-thumb {
                        background: #d1d5db;
                        border-radius: 2px;
                    }
                    
                    .main-content-container {
                        max-width: none;
                        margin: 0;
                        padding: 16px 16px 24px 16px;
                    }
                }
                
                @media (max-width: 768px) {
                    .new-script-header {
                        padding: 12px 16px;
                        flex-direction: column;
                        gap: 12px;
                        text-align: center;
                    }
                    
                    .new-script-step-indicators {
                        padding: 12px 16px;
                    }
                    
                    .step-indicators-container {
                        gap: 8px;
                    }
                    
                    .step-indicator-badge {
                        padding: 8px 14px;
                        font-size: 12px;
                    }
                    
                    .main-content-container {
                        padding: 16px 12px 24px 12px;
                    }
                    
                    .hook-grid {
                        grid-template-columns: 1fr;
                        gap: 8px;
                    }
                    
                    .style-buttons-container {
                        gap: 6px;
                    }
                    
                    /* Section mobile responsiveness */
                    .section-header {
                        padding: 12px 16px !important;
                        flex-direction: column !important;
                        align-items: flex-start !important;
                        gap: 8px !important;
                    }
                    
                    .section-content {
                        padding: 16px !important;
                    }
                }
                
                @media (max-width: 480px) {
                    .new-script-header h1 {
                        font-size: 18px !important;
                    }
                    
                    .main-content-container {
                        padding: 12px 8px 20px 8px;
                    }
                    
                    .step-indicators-container {
                        gap: 4px;
                        font-size: 12px;
                    }
                    
                    .section-header {
                        padding: 10px 12px !important;
                    }
                    
                    .section-content {
                        padding: 12px !important;
                    }
                }
            `}} />

            <div className="new-script-page">
                {/* Header */}
                <div className="new-script-header">
                    <h1 style={{ fontSize: '20px', fontWeight: '600', color: '#111827', margin: 0 }}>
                        {finalScript ? 'Refine your script' : 'New script'}
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {tokenBalance !== null && (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                background: tokenBalance > 10 ? '#f0fdf4' : tokenBalance > 0 ? '#fffbeb' : '#fef2f2',
                                border: `1px solid ${tokenBalance > 10 ? '#bbf7d0' : tokenBalance > 0 ? '#fde68a' : '#fecaca'}`,
                                borderRadius: '20px',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: tokenBalance > 10 ? '#16a34a' : tokenBalance > 0 ? '#d97706' : '#dc2626'
                            }}>
                                <span>🪙</span>
                                <span>{tokenBalance} tokens</span>
                            </div>
                        )}
                        <button
                            onClick={() => router.push('/scripts')}
                            style={{
                                padding: '8px 16px',
                                fontSize: '14px',
                                color: '#6b7280',
                                background: 'transparent',
                                border: '1px solid #e5e7eb',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            {finalScript ? 'Done' : 'Cancel'}
                        </button>
                    </div>
                </div>

                {/* Progress Header (Only show if not final) */}
                {!finalScript && (
                    <div className="new-script-step-indicators">
                        <div className="step-indicators-container">
                            {['Topic', 'Research', 'Hook', 'Style', 'Script'].map((step, i) => {
                                const stepKey = step.toLowerCase();
                                const isCompleted = completedSteps[stepKey];
                                return (
                                    <div key={step} className="step-indicator-item">
                                        <div 
                                            className="step-indicator-badge"
                                            style={{
                                                background: isCompleted ? '#dbeafe' : '#f3f4f6',
                                                color: isCompleted ? '#1d4ed8' : '#6b7280',
                                                border: isCompleted ? '1px solid #93c5fd' : '1px solid #e5e7eb'
                                            }}
                                        >
                                            {isCompleted ? '✓' : ''} {step}
                                        </div>
                                        {i < 4 && <span className="step-indicator-arrow">→</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Main Content */}
                <div className="main-content-container">
                    {error && (
                        <div style={{
                            padding: '12px 16px',
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            borderRadius: '8px',
                            color: '#dc2626',
                            marginBottom: '24px'
                        }}>
                            {error}
                        </div>
                    )}

                    {/* STEP 1: Topic */}
                    {!finalScript && (
                        <Section
                            icon="✏️"
                            title="Topic"
                            subtitle="What do you want to make a video about?"
                            isCompleted={completedSteps.topic}
                        >
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '8px' }}>
                                    Video Title / Topic
                                </label>
                                <input
                                    type="text"
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                    placeholder="E.g., The psychology behind why people procrastinate"
                                    disabled={completedSteps.topic}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        background: completedSteps.topic ? '#f9fafb' : 'white'
                                    }}
                                />
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '8px' }}>
                                    Target Language
                                </label>
                                <select
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    disabled={completedSteps.topic}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        background: completedSteps.topic ? '#f9fafb' : 'white'
                                    }}
                                >
                                    {languages.map(lang => (
                                        <option key={lang} value={lang}>{lang}</option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '8px' }}>
                                    Script Source / AI Instructions (Optional)
                                </label>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Paste a transcript or specific instructions for Gemini here..."
                                    disabled={completedSteps.topic}
                                    style={{
                                        width: '100%',
                                        minHeight: '150px',
                                        padding: '12px',
                                        fontSize: '14px',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        resize: 'vertical',
                                        outline: 'none',
                                        fontFamily: 'inherit',
                                        background: completedSteps.topic ? '#f9fafb' : 'white'
                                    }}
                                />
                            </div>
                            {!completedSteps.topic && (
                                <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={handleSaveTopic}
                                        disabled={loading.research || !topic.trim()}
                                        style={{
                                            padding: '10px 20px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: loading.research || !topic.trim() ? '#9ca3af' : '#2563eb',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: loading.research || !topic.trim() ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        {loading.research ? 'Researching...' : 'Save & Continue'}
                                    </button>
                                </div>
                            )}
                        </Section>
                    )}

                    {/* STEP 2: Research */}
                    {completedSteps.topic && !finalScript && (
                        <Section
                            icon="🔬"
                            title="Review the research"
                            subtitle="AI-generated research based on your topic"
                            isCompleted={completedSteps.research}
                        >
                            {research && (
                                <>
                                    <div
                                        style={{
                                            maxHeight: '600px',
                                            overflowY: 'auto',
                                            padding: '4px'
                                        }}
                                    >
                                        <ResearchDisplay
                                            data={research}
                                            language={language}
                                        />
                                    </div>
                                    {!completedSteps.research && (
                                        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                                            <button
                                                onClick={handleApproveResearch}
                                                disabled={loading.hooks}
                                                style={{
                                                    padding: '10px 20px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    color: 'white',
                                                    background: loading.hooks ? '#9ca3af' : '#2563eb',
                                                    border: 'none',
                                                    borderRadius: '6px',
                                                    cursor: loading.hooks ? 'not-allowed' : 'pointer'
                                                }}
                                            >
                                                {loading.hooks ? 'Generating Hooks...' : 'Continue'}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </Section>
                    )}

                    {/* STEP 3: Select Hook */}
                    {completedSteps.research && hooks.length > 0 && !finalScript && (
                        <Section
                            icon="🎣"
                            title="Pick your favorite hook"
                            subtitle="Select the hook that best captures attention"
                            isCompleted={completedSteps.hook}
                        >
                            <div className="hook-grid">
                                {hooks.map((hook) => (
                                    <div
                                        key={hook.id}
                                        onClick={() => handleSelectHook(hook)}
                                        style={{
                                            padding: '16px',
                                            background: selectedHook?.id === hook.id ? '#eff6ff' : 'white',
                                            border: '2px solid',
                                            borderColor: selectedHook?.id === hook.id ? '#2563eb' : '#e5e7eb',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            direction: language === 'Arabic' ? 'rtl' : 'ltr',
                                            textAlign: language === 'Arabic' ? 'right' : 'left'
                                        }}
                                    >
                                        <div style={{ fontSize: '14px', fontWeight: '500', color: '#111827', marginBottom: '8px' }}>
                                            "{hook.text}"
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                                            <strong>{hook.type}</strong>
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#9ca3af' }}>
                                            {hook.reasoning}
                                        </div>
                                        {hook.retention_score && (
                                            <div style={{ marginTop: '8px', fontSize: '11px', color: '#059669' }}>
                                                📈 {hook.retention_score}% retention
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* STEP 4: Choose Style */}
                    {completedSteps.hook && !finalScript && (
                        <Section
                            icon="🎨"
                            title="Choose a style"
                            subtitle="Select the writing style for your script"
                            isCompleted={completedSteps.style}
                        >
                            {/* Predefined Styles */}
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ 
                                    display: 'block', 
                                    fontSize: '12px', 
                                    fontWeight: '600', 
                                    color: '#4b5563', 
                                    marginBottom: '12px' 
                                }}>
                                    Quick Presets
                                </label>
                                <div className="style-buttons-container">
                                    {styles.map((s) => (
                                        <button
                                            key={s}
                                            onClick={() => handleSelectStyle(s)}
                                            style={{
                                                padding: '10px 20px',
                                                fontSize: '14px',
                                                fontWeight: '500',
                                                border: '2px solid',
                                                borderColor: style === s && !stylePrompt ? '#2563eb' : '#e5e7eb',
                                                background: style === s && !stylePrompt ? '#eff6ff' : 'white',
                                                color: style === s && !stylePrompt ? '#2563eb' : '#374151',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Custom Styles Dropdown */}
                            {userStyles.length > 0 && (
                                <div style={{ paddingBottom: '24px' }}>
                                    <label style={{ 
                                        display: 'flex', 
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '12px', 
                                        fontWeight: '600', 
                                        color: '#4b5563', 
                                        marginBottom: '10px'
                                    }}>
                                        <span style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: '700' }}>
                                            My Custom Styles
                                        </span>
                                    </label>
                                    <div style={{ position: 'relative' }}>
                                        <select
                                            value={stylePrompt ? style : ''}
                                            onChange={(e) => {
                                                const selectedId = e.target.value;
                                                if (selectedId) {
                                                    const customStyle = userStyles.find(s => s.id === selectedId);
                                                    if (customStyle) {
                                                        handleSelectStyle(
                                                            customStyle.name, 
                                                            customStyle.system_instruction || customStyle.prompt
                                                        );
                                                    }
                                                }
                                            }}
                                            style={{
                                                width: '100%',
                                                padding: '14px 40px 14px 16px',
                                                fontSize: '14px',
                                                fontWeight: '500',
                                                border: '2px solid',
                                                borderColor: stylePrompt ? '#7c3aed' : '#e9d5ff',
                                                background: stylePrompt ? 'linear-gradient(135deg, #faf5ff, #f3e8ff)' : 'white',
                                                color: stylePrompt ? '#6b21a8' : '#6b7280',
                                                borderRadius: '12px',
                                                cursor: 'pointer',
                                                outline: 'none',
                                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                                boxShadow: stylePrompt 
                                                    ? '0 4px 12px rgba(124, 58, 237, 0.15), 0 0 0 4px rgba(124, 58, 237, 0.05)' 
                                                    : '0 1px 3px rgba(0, 0, 0, 0.05)',
                                                appearance: 'none',
                                                WebkitAppearance: 'none',
                                                MozAppearance: 'none'
                                            }}
                                            onMouseEnter={(e) => {
                                                if (!stylePrompt) {
                                                    e.target.style.borderColor = '#c084fc';
                                                    e.target.style.boxShadow = '0 4px 12px rgba(124, 58, 237, 0.1)';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (!stylePrompt) {
                                                    e.target.style.borderColor = '#e9d5ff';
                                                    e.target.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
                                                }
                                            }}
                                        >
                                            <option value="">Select a custom style...</option>
                                            {userStyles.map((customStyle) => (
                                                <option key={customStyle.id} value={customStyle.id}>
                                                    {customStyle.name}
                                                </option>
                                            ))}
                                        </select>
                                        {/* Custom Dropdown Arrow */}
                                        <div style={{
                                            position: 'absolute',
                                            right: '14px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            pointerEvents: 'none',
                                            color: stylePrompt ? '#7c3aed' : '#9ca3af'
                                        }}>
                                           
                                        </div>
                                    </div>
                                    {stylePrompt && (
                                        <div style={{
                                            marginTop: '12px',
                                            padding: '12px 16px',
                                            background: 'linear-gradient(135deg, #faf5ff, #f3e8ff)',
                                            border: '1px solid #e9d5ff',
                                            borderRadius: '10px',
                                            fontSize: '13px',
                                            color: '#6b21a8',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            boxShadow: '0 2px 8px rgba(124, 58, 237, 0.08)',
                                            animation: 'slideIn 0.3s ease-out'
                                        }}>
                                            <div style={{
                                                width: '20px',
                                                height: '20px',
                                                borderRadius: '50%',
                                                background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0
                                            }}>
                                                <i className="fa-solid fa-check" style={{ fontSize: '10px', color: 'white' }}></i>
                                            </div>
                                            <span style={{ flex: 1 }}>
                                                Using custom style: <strong>{style}</strong>
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Section>
                    )}

                    {/* STEP 5: Write Script */}
                    {completedSteps.style && (
                        <Section
                            icon="📝"
                            title="Write the script"
                            subtitle="Generate and refine your viral video script"
                            isCompleted={completedSteps.script || !!finalScript}
                            actions={finalScript && (
                                <div style={{
                                    background: '#f3f4f6',
                                    borderRadius: '8px',
                                    padding: '4px',
                                    display: 'flex',
                                    gap: '2px'
                                }}>
                                    <button
                                        onClick={() => setViewMode('editor')}
                                        style={{
                                            padding: '6px 14px',
                                            borderRadius: '6px',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            border: 'none',
                                            cursor: 'pointer',
                                            background: viewMode === 'editor' ? 'white' : 'transparent',
                                            color: viewMode === 'editor' ? '#111827' : '#6b7280',
                                            boxShadow: viewMode === 'editor' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                                            transition: 'all 0.1s'
                                        }}
                                    >
                                        Editor
                                    </button>
                                    <button
                                        onClick={() => setViewMode('preview')}
                                        style={{
                                            padding: '6px 14px',
                                            borderRadius: '6px',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            border: 'none',
                                            cursor: 'pointer',
                                            background: viewMode === 'preview' ? 'white' : 'transparent',
                                            color: viewMode === 'preview' ? '#111827' : '#6b7280',
                                            boxShadow: viewMode === 'preview' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                                            transition: 'all 0.1s'
                                        }}
                                    >
                                        Preview
                                    </button>
                                </div>
                            )}
                        >
                            {!finalScript && !loading.script && (
                                <div style={{ textAlign: 'center', padding: '40px' }}>
                                    <button
                                        onClick={handleGenerateScript}
                                        style={{
                                            padding: '14px 28px',
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            color: 'white',
                                            background: '#2563eb',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Get first draft
                                    </button>
                                </div>
                            )}

                            {loading.script && (
                                <div style={{ textAlign: 'center', padding: '60px', color: '#6b7280' }}>
                                    <div style={{ fontSize: '32px', marginBottom: '16px' }}>✨</div>
                                    <div style={{ fontSize: '16px', fontWeight: '500' }}>AI is crafting your script...</div>
                                    <div style={{ fontSize: '14px', marginTop: '8px', color: '#9ca3af' }}>This may take 30-60 seconds</div>
                                </div>
                            )}

                            {finalScript && (
                                <>
                                    <ScriptRefinement
                                        scriptId={scriptId}
                                        initialContent={finalScript}
                                        topic={topic}
                                        language={language}
                                        viewMode={viewMode}
                                        onViewModeChange={setViewMode}
                                        onUpdate={(newContent) => setFinalScript(newContent)}
                                    />

                                    <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                        <button
                                            onClick={handleFinish}
                                            style={{
                                                padding: '12px 24px',
                                                fontSize: '14px',
                                                fontWeight: '600',
                                                color: 'white',
                                                background: '#16a34a',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Save & Finish
                                        </button>
                                    </div>
                                </>
                            )}
                        </Section>
                    )}
                </div>
            </div>
        </Layout>
    );
}

// ═══════════════════════════════════════════════════════════════
// Section Component
// ═══════════════════════════════════════════════════════════════
function Section({ icon, title, subtitle, isCompleted, actions, children }) {
    return (
        <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            marginBottom: '16px',
            overflow: 'hidden'
        }}>
            <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: isCompleted ? '#f0fdf4' : '#fafafa'
            }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {icon && <span style={{ fontSize: '18px' }}>{icon}</span>}
                        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', margin: 0 }}>
                            {title}
                        </h3>
                        {isCompleted && <span style={{ color: '#16a34a', fontSize: '14px' }}>✓</span>}
                    </div>
                    {subtitle && (
                        <p style={{ fontSize: '13px', color: '#6b7280', margin: icon ? '4px 0 0 26px' : '4px 0 0 0' }}>
                            {subtitle}
                        </p>
                    )}
                </div>
                {actions && (
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        {actions}
                    </div>
                )}
            </div>
            <div className="section-content" style={{ padding: '20px' }}>
                {children}
            </div>
        </div>
    );
}
