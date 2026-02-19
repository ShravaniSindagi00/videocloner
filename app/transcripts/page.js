"use client";
import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Layout from '@/components/Layout';
import { toast } from 'sonner';

export default function TranscriberLab() {
    const [url, setUrl] = useState('');
    const [transcript, setTranscript] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [source, setSource] = useState(null);

    const fetchTranscript = async () => {
        if (!url) return;
        setLoading(true);
        setError(null);
        setTranscript('');

        let platform = 'youtube';
        if (url.includes('instagram.com')) platform = 'instagram';
        else if (url.includes('tiktok.com')) platform = 'tiktok';

        try {
            const res = await fetch('/api/social/transcript', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, platform })
            });
            const data = await res.json();
            if (data.success) {
                setTranscript(data.transcript);
                setSource(data.source);
            } else {
                setError(data.error || 'Failed to fetch transcript');
            }
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(transcript);
        toast.success('Copied to clipboard!');
    };

    return (
        <Layout currentView="transcripts">
            <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ marginBottom: '32px' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#111827', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <i className="fa-solid fa-microphone-lines" style={{ color: '#6366f1' }}></i>
                        Transcription Lab
                    </h1>
                    <p style={{ color: '#6b7280', fontSize: '14px' }}>Get the exact spoken words from any social video instantly.</p>
                </div>

                <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '32px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                        <div style={{ flex: 1 }}>
                            <Input
                                placeholder="Paste YouTube, Instagram, or TikTok URL..."
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                            />
                        </div>
                        <Button onClick={fetchTranscript} disabled={loading} variant="primary">
                            {loading ? 'Fetching...' : 'Get Transcript'}
                        </Button>
                    </div>

                    {error && (
                        <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#991b1b', padding: '16px', borderRadius: '8px', marginBottom: '24px', fontSize: '14px' }}>
                            <i className="fa-solid fa-circle-exclamation mr-2"></i> {error}
                        </div>
                    )}

                    {transcript && (
                        <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>
                                    Result ({source})
                                </div>
                                <Button onClick={copyToClipboard} variant="outline" size="sm">
                                    <i className="fa-solid fa-copy mr-2"></i> Copy Text
                                </Button>
                            </div>
                            <div style={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '12px',
                                padding: '24px',
                                maxHeight: '400px',
                                overflowY: 'auto',
                                fontSize: '15px',
                                lineHeight: 1.8,
                                color: '#1e293b',
                                whiteSpace: 'pre-wrap'
                            }}>
                                {transcript}
                            </div>
                            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
                                <Button variant="ghost" fullWidth>
                                    <i className="fa-solid fa-wand-magic-sparkles mr-2"></i> Create Script from this
                                </Button>
                                <Button variant="ghost" fullWidth>
                                    <i className="fa-solid fa-chart-line mr-2"></i> Analyze Viral Patterns
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                <style jsx>{`
                    @keyframes fadeIn {
                        from { opacity: 0; transform: translateY(10px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                `}</style>
            </div>
        </Layout>
    );
}
