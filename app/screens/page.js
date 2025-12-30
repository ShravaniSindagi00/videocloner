'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import ScriptGenerator from '@/components/Scripts/ScriptGenerator';
import ScriptViewer from '@/components/Scripts/ScriptViewer';

export default function ScreensPage() {
    const [generatedScript, setGeneratedScript] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleGenerated = (data) => {
        setGeneratedScript(data);
    };

    const handleReset = () => {
        setGeneratedScript(null);
    };

    return (
        <Layout currentView="scripts">
            <div style={{ background: '#ffffff', minHeight: '100vh', padding: '24px', position: 'relative' }}>
                {isLoading && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                            <div className="animate-spin" style={{ width: '48px', height: '48px', borderRadius: '50%', border: '4px solid #f1f5f9', borderTopColor: '#2563eb' }}></div>
                            <p style={{ color: '#4b5563', fontWeight: '600' }}>AI is crafting your script...</p>
                        </div>
                    </div>
                )}

                {!generatedScript ? (
                    <ScriptGenerator
                        onGenerated={handleGenerated}
                        loading={isLoading}
                        setLoading={setIsLoading}
                    />
                ) : (
                    <ScriptViewer
                        content={generatedScript}
                        onReset={handleReset}
                    />
                )}
            </div>

            <style jsx global>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                .animate-spin {
                    animation: spin 1s linear infinite;
                }
            `}</style>
        </Layout>
    );
}
