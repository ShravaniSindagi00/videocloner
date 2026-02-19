'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { KeywordExtractor } from '@/lib/keyword-extractor';

/**
 * KeywordPanel - Shows keyword suggestions based on script/topic
 * Appears after script generation with a "Get Keywords" button
 */
export default function KeywordPanel({
    scriptText,
    title,
    onKeywordsSelected,
    style = {}
}) {
    const [keywords, setKeywords] = useState([]);
    const [selectedKeywords, setSelectedKeywords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [manualTopic, setManualTopic] = useState('');
    const [showPanel, setShowPanel] = useState(false);

    const fetchKeywords = async () => {
        setLoading(true);
        setError(null);
        setKeywords([]);
        setSelectedKeywords([]);

        try {
            let topics = [];

            // If we have a script, use AI to extract contextual topics
            if (scriptText && scriptText.length > 100) {
                try {
                    const extractRes = await fetch('/api/keywords/extract', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ scriptText })
                    });

                    if (extractRes.ok) {
                        const extractData = await extractRes.json();
                        if (extractData.topics && extractData.topics.length > 0) {
                            topics = extractData.topics;
                        }
                    }
                } catch (e) {
                    console.warn('AI extraction failed, falling back to rule-based:', e);
                }
            }

            // Add manual topic if provided (prioritize user input)
            if (manualTopic && manualTopic.trim()) {
                topics = [manualTopic.trim(), ...topics.filter(t => t !== manualTopic.trim())];
            }

            // Fallback to rule-based extraction if AI didn't work
            if (topics.length === 0) {
                topics = KeywordExtractor.combineTopics(manualTopic, scriptText, title);
            }

            if (topics.length === 0) {
                setError('Could not extract topics. Please enter a topic manually.');
                setLoading(false);
                return;
            }

            // Fetch YouTube autocomplete suggestions for each topic
            const allSuggestions = [];

            for (const topic of topics.slice(0, 4)) { // Limit to 4 API calls
                const res = await fetch(`/api/keywords/suggest?q=${encodeURIComponent(topic)}`);
                if (res.ok) {
                    const data = await res.json();
                    allSuggestions.push(...(data.suggestions || []));
                }
            }

            // Dedupe and limit
            const uniqueKeywords = [...new Set(allSuggestions)]
                .filter(k => k.length > 2)
                .slice(0, 15);

            setKeywords(uniqueKeywords);
            setShowPanel(true);

        } catch (err) {
            console.error('Keyword fetch error:', err);
            setError('Failed to fetch keywords. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const toggleKeyword = (keyword) => {
        setSelectedKeywords(prev =>
            prev.includes(keyword)
                ? prev.filter(k => k !== keyword)
                : [...prev, keyword]
        );
    };

    const handleCopy = () => {
        if (selectedKeywords.length === 0) return;
        navigator.clipboard.writeText(selectedKeywords.join(', '));
        // Simple feedback
        toast.success('Keywords copied to clipboard!');
    };

    const handleAddToTags = () => {
        if (selectedKeywords.length === 0) return;
        onKeywordsSelected?.(selectedKeywords);
        toast.success('Keywords added! Check your tags/SEO section.');
    };

    const styles = {
        container: {
            marginTop: '24px',
            padding: '20px',
            backgroundColor: '#f8fafc',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            ...style
        },
        header: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
        },
        title: {
            fontSize: '16px',
            fontWeight: '600',
            color: '#1e293b',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        },
        inputRow: {
            display: 'flex',
            gap: '12px',
            marginBottom: '16px'
        },
        input: {
            flex: 1,
            padding: '10px 14px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '14px',
            outline: 'none'
        },
        button: {
            padding: '10px 20px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px'
        },
        buttonDisabled: {
            opacity: 0.6,
            cursor: 'not-allowed'
        },
        keywordGrid: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '16px'
        },
        keyword: (selected) => ({
            padding: '8px 14px',
            borderRadius: '20px',
            border: selected ? '2px solid #3b82f6' : '1px solid #e2e8f0',
            backgroundColor: selected ? '#eff6ff' : 'white',
            color: selected ? '#1d4ed8' : '#475569',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.15s'
        }),
        actions: {
            display: 'flex',
            gap: '12px',
            paddingTop: '12px',
            borderTop: '1px solid #e2e8f0'
        },
        actionButton: {
            padding: '8px 16px',
            borderRadius: '6px',
            border: '1px solid #e2e8f0',
            backgroundColor: 'white',
            color: '#475569',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
        },
        primaryAction: {
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none'
        },
        error: {
            color: '#dc2626',
            fontSize: '13px',
            marginTop: '8px'
        },
        hint: {
            color: '#64748b',
            fontSize: '12px',
            marginTop: '8px'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={styles.title}>
                    <i className="fa-solid fa-key"></i>
                    Keyword Suggestions
                </div>
                {keywords.length > 0 && (
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {selectedKeywords.length} of {keywords.length} selected
                    </span>
                )}
            </div>

            <div style={styles.inputRow}>
                <input
                    type="text"
                    placeholder="Enter main topic (optional) - e.g., 'AI video editing'"
                    value={manualTopic}
                    onChange={(e) => setManualTopic(e.target.value)}
                    style={styles.input}
                />
                <button
                    onClick={fetchKeywords}
                    disabled={loading || (!scriptText && !manualTopic)}
                    style={{
                        ...styles.button,
                        ...(loading ? styles.buttonDisabled : {})
                    }}
                >
                    {loading ? (
                        <>
                            <i className="fa-solid fa-spinner fa-spin"></i>
                            Fetching...
                        </>
                    ) : (
                        <>
                            <i className="fa-solid fa-magnifying-glass"></i>
                            Get Keywords
                        </>
                    )}
                </button>
            </div>

            {error && <div style={styles.error}>{error}</div>}

            {keywords.length === 0 && !loading && !error && (
                <div style={styles.hint}>
                    <i className="fa-solid fa-lightbulb" style={{ marginRight: '6px' }}></i>
                    Enter a topic or generate a script first, then click "Get Keywords" to see SEO suggestions.
                </div>
            )}

            {keywords.length > 0 && (
                <>
                    <div style={styles.keywordGrid}>
                        {keywords.map((keyword, index) => (
                            <div
                                key={index}
                                style={styles.keyword(selectedKeywords.includes(keyword))}
                                onClick={() => toggleKeyword(keyword)}
                            >
                                {selectedKeywords.includes(keyword) && (
                                    <i className="fa-solid fa-check" style={{ marginRight: '4px', fontSize: '10px' }}></i>
                                )}
                                {keyword}
                            </div>
                        ))}
                    </div>

                    <div style={styles.actions}>
                        <button
                            style={styles.actionButton}
                            onClick={handleCopy}
                            disabled={selectedKeywords.length === 0}
                        >
                            <i className="fa-regular fa-copy"></i>
                            Copy Selected
                        </button>
                        <button
                            style={{
                                ...styles.actionButton,
                                ...(selectedKeywords.length > 0 ? styles.primaryAction : {})
                            }}
                            onClick={handleAddToTags}
                            disabled={selectedKeywords.length === 0}
                        >
                            <i className="fa-solid fa-tags"></i>
                            Add to Tags
                        </button>
                        <button
                            style={styles.actionButton}
                            onClick={() => setSelectedKeywords(keywords)}
                        >
                            Select All
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
