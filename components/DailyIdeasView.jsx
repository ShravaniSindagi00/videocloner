'use client';

import { useState, useEffect } from 'react';
import DailyIdeaCard from './DailyIdeaCard';
import { saveIdea } from '@/lib/idea-inbox';
import { useKeywordAnalyzer } from '@/hooks/useKeywordAnalyzer';
import ResearchResults from './keywords/ResearchResults';

export default function DailyIdeasView({ videos, creators }) {
    const [ideas, setIdeas] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null);
    const { analyze, loading: searchLoading } = useKeywordAnalyzer();

    useEffect(() => {
        generateIdeas();
    }, [videos]);

    const generateIdeas = () => {
        if (!videos || videos.length === 0) return;

        // Filter for high performing videos (Outliers)
        const outliers = videos.filter(v =>
            v.outlier ||
            (v.metrics && parseFloat(v.metrics.multiplier) > 2.0)
        ).slice(0, 10);

        const generated = outliers.map(video => {
            const creator = creators.find(c => c.id === video.creatorId);
            const multiplier = video.metrics ? parseFloat(video.metrics.multiplier) : 1.0;

            let prediction = 'Medium';
            if (multiplier > 5.0) prediction = 'Very High';
            else if (multiplier > 2.0) prediction = 'High';

            return {
                id: video.id,
                title: `Create a video about: ${video.title}`,
                description: `This topic is working well for ${creator?.name || 'competitors'}. Try your unique take on it.`,
                source: creator?.name || 'Competitors',
                prediction: prediction,
                originalVideoId: video.id
            };
        });

        setIdeas(generated);
    };

    const handleSave = (idea) => {
        // Prepare content for Idea Inbox
        const content = `${idea.title}\n\n${idea.description}`;

        // Save to persistent storage
        saveIdea({
            content: content,
            platform: 'youtube', // These are YouTube ideas
            category: 'Daily Ideas'
        });

        setIdeas(ideas.filter(i => i.id !== idea.id));

        // Visual feedback
        alert(`✅ Saved to Drafts!\nYou can find this in the "Drafts" section.`);
    };

    const handleDismiss = (idea) => {
        setIdeas(ideas.filter(i => i.id !== idea.id));
    };

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        if (!searchQuery.trim()) return;
        const data = await analyze(searchQuery);
        if (data) setSearchResults(data);
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '60px 24px' }}>
            {/* Top Section: Prominent Search */}
            <div style={{ marginBottom: '64px', textAlign: 'center' }}>
                <h1 style={{ fontSize: '36px', fontWeight: '800', color: '#111827', marginBottom: '16px', letterSpacing: '-0.025em' }}>
                    Idea Research
                </h1>
                <p style={{ color: '#6b7280', fontSize: '18px', marginBottom: '32px' }}>
                    Uncover viral opportunities and high-velocity outliers in seconds.
                </p>
                <form onSubmit={handleSearch} style={{ position: 'relative', maxWidth: '800px', margin: '0 auto' }}>
                    <div style={{ position: 'absolute', left: '24px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '20px' }}>
                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                    </div>
                    <input
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Describe your video idea or enter a keyword..."
                        style={{
                            width: '100%',
                            padding: '20px 24px 20px 64px',
                            background: 'white',
                            color: '#111827',
                            borderRadius: '24px',
                            border: '1px solid #e5e7eb',
                            fontSize: '18px',
                            fontWeight: '500',
                            outline: 'none',
                            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.05), 0 10px 10px -5px rgba(0,0,0,0.04)',
                            transition: 'all 0.2s'
                        }}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setSearchResults(null); }}
                            style={{ position: 'absolute', right: '110px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                        >
                            <i className="fa-solid fa-circle-xmark"></i>
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={searchLoading}
                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: '#2563eb', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '16px', fontWeight: '700', fontSize: '15px', cursor: 'pointer', transition: 'all 0.2s' }}
                    >
                        {searchLoading ? 'Analyzing...' : 'Search'}
                    </button>
                </form>
            </div>

            {searchResults ? (
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
                        <button
                            onClick={() => setSearchResults(null)}
                            style={{ background: '#f1f5f9', border: 'none', padding: '8px 16px', borderRadius: '12px', color: '#4b5563', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
                        >
                            <i className="fa-solid fa-arrow-left" style={{ marginRight: '8px' }}></i> Back to Daily Ideas
                        </button>
                        <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#111827' }}>Results for: {searchResults.keyword}</h2>
                    </div>
                    <ResearchResults data={searchResults} loading={searchLoading} />
                </div>
            ) : (
                <>
                    {/* Middle Section: Daily Ideas */}
                    <div style={{ marginBottom: '32px' }}>
                        <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>
                            Daily Ideas
                        </h2>
                        <p style={{ color: '#6b7280', fontSize: '14px' }}>
                            Fresh opportunities based on your competitor's latest winners.
                        </p>
                    </div>

                    {ideas.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {ideas.slice(0, 3).map(idea => (
                                <DailyIdeaCard
                                    key={idea.id}
                                    idea={idea}
                                    onSave={handleSave}
                                    onDismiss={handleDismiss}
                                />
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '60px', background: '#f9fafb', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
                            <i className="fa-solid fa-lightbulb" style={{ fontSize: '32px', color: '#9ca3af', marginBottom: '16px' }}></i>
                            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#374151' }}>No daily ideas yet</h3>
                            <p style={{ color: '#6b7280' }}>Add more channels to get personalized daily suggestions.</p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
