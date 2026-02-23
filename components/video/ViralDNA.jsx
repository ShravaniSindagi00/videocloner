'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ViralAnalysis } from '@/lib/viralAnalysis';
import { Storage } from '@/lib/storage';

export default function ViralDNA({ video, analysis }) {
    const router = useRouter();
    const [pacingAnalysis, setPacingAnalysis] = useState(null);
    const [loadingPacing, setLoadingPacing] = useState(false);

    // Real hook analysis
    const hookAnalysis = useMemo(() => {
        return ViralAnalysis.analyzeHook(video.title, video.description);
    }, [video.title, video.description]);

    // Real viral ingredients
    const ingredients = useMemo(() => {
        return ViralAnalysis.analyzeViralIngredients(video);
    }, [video]);

    // Summary
    const viralSummary = useMemo(() => {
        return ViralAnalysis.generateViralSummary(video, ingredients);
    }, [video, ingredients]);

    // Load Pacing Analysis (Manual Trigger)
    const handleAnalyzePacing = async () => {
        const cacheKey = `viral_pacing_${video.id}`;

        // 1. Check Cache First
        const cachedResult = Storage.get(cacheKey, null);
        if (cachedResult) {
            console.log('[ViralDNA] Using cached pacing analysis');
            setPacingAnalysis(cachedResult);
            return;
        }

        setLoadingPacing(true);

        try {
            // 2. Determine Text Source
            let textToAnalyze = analysis?.fullText || video?.transcript;

            // 3. If missing, try Fetch (Fallback)
            if (!textToAnalyze) {
                try {
                    // Use unified social transcript API
                    // If video.platform is missing, try to detect from URL or default to youtube
                    const platform = video.platform || (video.id.length === 11 ? 'youtube' : 'tiktok');
                    const url = video.url || (platform === 'youtube' ? `https://youtube.com/watch?v=${video.id}` : video.id);

                    const res = await fetch('/api/social/transcript', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ videoId: video.id, url, platform })
                    });
                    const data = await res.json();
                    if (data.success && data.transcript) {
                        textToAnalyze = data.transcript;
                    }
                } catch (err) {
                    console.warn("Could not fetch transcript for pacing:", err);
                }
            }

            // 4. Final Text Check
            if (!textToAnalyze) {
                textToAnalyze = video?.description || video?.snippet?.description || "";
            }

            if (!textToAnalyze || textToAnalyze.length < 50) {
                toast.warning("Not enough text content found to analyze pacing.");
                setLoadingPacing(false);
                return;
            }

            // 5. Run AI Analysis
            const result = await ViralAnalysis.analyzePacing(textToAnalyze);
            if (result) {
                setPacingAnalysis(result);
                Storage.set(cacheKey, result);
            }
        } catch (e) {
            console.error("Pacing analysis failed", e);
        } finally {
            setLoadingPacing(false);
        }
    };

    // Handle "Replicate This"
    const handleReplicate = () => {
        const replicationData = ViralAnalysis.extractReplicationData(video);
        const newDraft = {
            id: `draft-${Date.now()}`,
            title: `Inspired by: ${video.title.substring(0, 30)}...`,
            content: '',
            status: 'idea',
            createdAt: new Date().toISOString(),
            replicatedFrom: {
                videoId: video.id,
                videoTitle: video.title,
                patterns: replicationData
            },
            aiSuggestions: {
                titlePatterns: replicationData.titleStructure,
                emotionalTriggers: replicationData.emotionalTriggers,
                recommendedDay: replicationData.publishDay,
                recommendedHour: replicationData.publishHour
            }
        };
        const existingDrafts = Storage.get('sa_drafts', []);
        Storage.set('sa_drafts', [newDraft, ...existingDrafts]);
        router.push('/drafts');
    };

    return (
        <>
            {/* Responsive CSS */}
            <style jsx>{`
                .viral-dna-container {
                    background: #fff;
                    border-radius: 16px;
                    border: 1px solid #e5e7eb;
                    padding: 32px;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                    position: relative;
                    overflow: hidden;
                }
                
                .viral-dna-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 32px;
                    position: relative;
                    z-index: 1;
                }
                
                .viral-dna-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 32px;
                    position: relative;
                    z-index: 1;
                }
                
                @media (max-width: 767px) {
                    .viral-dna-container {
                        padding: 20px;
                        margin: 0 -10px;
                        border-radius: 12px;
                    }
                    
                    .viral-dna-header {
                        flex-direction: column;
                        gap: 16px;
                        margin-bottom: 24px;
                        text-align: center;
                    }
                    
                    .viral-dna-header h2 {
                        font-size: 20px !important;
                    }
                    
                    .viral-dna-grid {
                        grid-template-columns: 1fr;
                        gap: 20px;
                    }
                    
                    .viral-summary-card {
                        padding: 16px !important;
                        margin-bottom: 20px !important;
                    }
                    
                    .pacing-card, .hook-card, .ingredients-section {
                        padding: 20px !important;
                    }
                    
                    .hook-card h3 {
                        font-size: 16px !important;
                    }
                    
                    .hook-score {
                        font-size: 28px !important;
                    }
                }
            `}</style>
            
            <div className="viral-dna-container">
                {/* Background Blob */}
                <div style={{ position: 'absolute', top: -128, right: -128, width: 256, height: 256, background: 'rgba(109, 40, 217, 0.08)', borderRadius: '50%', filter: 'blur(80px)', opacity: 0.6, pointerEvents: 'none' }} />

                {/* Header */}
                <div className="viral-dna-header">
                <div>
                    <h2 style={{ fontSize: 24, fontWeight: 700, display: 'flex', gap: 12, alignItems: 'center', color: '#111827' }}>
                        <span style={{ background: 'rgba(109, 40, 217, 0.15)', width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', fontSize: 18 }}>
                            <i className="fa-solid fa-dna" />
                        </span>
                        Viral DNA Decoder
                    </h2>
                    <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4, marginLeft: 56 }}>
                        AI-powered analysis of viral patterns (Real-time)
                    </p>
                </div>
                <button onClick={handleReplicate} style={{ background: 'linear-gradient(90deg,#5b21b6,#7c3aed)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-copy" /> Replicate This
                </button>
            </div>

            {/* Why It Went Viral Summary */}
            <div className="viral-summary-card" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', border: '1px solid #bbf7d0', borderRadius: 12, padding: 20, marginBottom: 24, position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 16 }}>
                        <i className="fa-solid fa-lightbulb" />
                    </div>
                    <div>
                        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#166534' }}>Why This Went Viral</h3>
                        <p style={{ fontSize: 12, color: '#16a34a' }}>{viralSummary.headline}</p>
                    </div>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {viralSummary.reasons.map((reason, idx) => (
                        <li key={idx} style={{ fontSize: 13, color: '#166534' }}>{reason}</li>
                    ))}
                </ul>
            </div>

            {/* Content Grid */}
            <div className="viral-dna-grid">

                {/* Left Column: Pacing + Hook */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

                    {/* Pacing Analysis (Real AI) */}
                    <div className="pacing-card" style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 12, padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'flex-end' }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#334155' }}>
                                <i className="fa-solid fa-heart-pulse" /> Content Pacing
                            </h3>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>Energy Flow</span>
                        </div>

                        {loadingPacing ? (
                            <div style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>
                                <i className="fa-solid fa-circle-notch fa-spin"></i> Analyzing Transcript Sentiment...
                            </div>
                        ) : pacingAnalysis ? (
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, height: 140, alignItems: 'flex-end' }}>
                                {pacingAnalysis.segments?.map((seg, i) => (
                                    <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                                        <div style={{
                                            height: `${seg.energy * 10}%`,
                                            background: i === 0 ? '#f43f5e' : i === pacingAnalysis.segments.length - 1 ? '#7c3aed' : '#8b5cf6',
                                            borderRadius: '4px 4px 0 0',
                                            marginBottom: 8
                                        }}></div>
                                        <div style={{ fontSize: 10, fontWeight: 600, color: '#475569' }}>{seg.name}</div>
                                        <div style={{ fontSize: 9, color: '#94a3b8' }}>{seg.energy}/10</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div style={{ padding: 20, textAlign: 'center', background: '#f1f5f9', borderRadius: 8 }}>
                                <div style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                                    Unlock pacing insights with AI
                                </div>
                                <button
                                    onClick={handleAnalyzePacing}
                                    style={{
                                        background: '#5b21b6',
                                        color: 'white',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: '6px',
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        boxShadow: '0 2px 4px rgba(59,130,246,0.3)'
                                    }}
                                >
                                    <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: 4 }}></i> Analyze Pacing
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Hook Score Card */}
                    <div className="hook-card" style={{ background: 'linear-gradient(135deg, #020617, #1e293b)', color: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 20px 40px rgba(15,23,42,.2)', position: 'relative', overflow: 'hidden' }}>
                        <h3 style={{ fontFamily: 'serif', fontSize: 18, fontStyle: 'italic', lineHeight: 1.4, marginBottom: 20, color: '#e2e8f0' }}>
                            "{video.title.length > 60 ? video.title.substring(0, 60) + '...' : video.title}"
                        </h3>
                        <div style={{ display: 'flex', gap: 24, alignItems: 'center', borderTop: '1px solid rgba(255,255,255,.1)', paddingTop: 16 }}>
                            <div>
                                <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}>HOOK SCORE</div>
                                <div className="hook-score" style={{ fontSize: 36, fontWeight: 700, background: hookAnalysis.score >= 70 ? 'linear-gradient(90deg,#4ade80,#10b981)' : hookAnalysis.score >= 50 ? 'linear-gradient(90deg,#fbbf24,#f59e0b)' : 'linear-gradient(90deg,#f87171,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                    {hookAnalysis.score}
                                </div>
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>BREAKDOWN</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {hookAnalysis.breakdown.slice(0, 4).map((item, idx) => (
                                        <span key={idx} style={{ fontSize: 10, padding: '3px 8px', borderRadius: 4, background: item.score.includes('+') ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)', color: item.score.includes('+') ? '#6ee7b7' : '#fca5a5' }}>
                                            {item.factor} {item.score}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Viral Ingredients */}
                <div className="ingredients-section" style={{ display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#6b7280', marginBottom: 16 }}>
                        <i className="fa-solid fa-flask" /> Viral Ingredients
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {ingredients.map((ingredient, i) => (
                            <div key={i} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16, display: 'flex', gap: 16 }}>
                                <div style={{ width: 40, height: 40, borderRadius: '50%', background: `${ingredient.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: ingredient.color, fontSize: 16, flexShrink: 0 }}>
                                    <i className={`fa-solid ${ingredient.icon}`} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{ingredient.title}</h4>
                                    <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>{ingredient.description || ingredient.name}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
        </>
    );
}