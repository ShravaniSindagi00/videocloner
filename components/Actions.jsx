import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Actions({ video, analysis, analysisLoading, transcriptText, transcriptLoading, fetchTranscript, onGenerateBrief }) {
    const router = useRouter();
    const [showRemixModal, setShowRemixModal] = useState(false);
    const [remixPrompt, setRemixPrompt] = useState('');

    const handleRemix = (targetTranscript) => {
        const finalTranscript = targetTranscript || transcriptText || analysis?.fullText;
        console.log('Actions: handleRemix called with transcript:', !!finalTranscript);
        
        // Save video title as topic
        const videoTitle = video?.title || video?.snippet?.title || 'Untitled Script';
        localStorage.setItem('remix_topic', videoTitle);

        if (finalTranscript) {
            localStorage.setItem('remix_script', finalTranscript);
            router.push('/scripts/new');
        } else {
            console.warn('No analysis text available to remix');
            router.push('/scripts/new');
        }
    };

    const [selectedStyleId, setSelectedStyleId] = useState('');
    const [savedStyles, setSavedStyles] = useState([]);

    const onRemixClick = () => {
        const styles = localStorage.getItem('sa_styles');
        if (styles) {
            try {
                setSavedStyles(JSON.parse(styles));
            } catch (e) {
                console.error('Failed to parse styles', e);
            }
        }
        setShowRemixModal(true);
    };

    const confirmRemix = async () => {
        let finalPrompt = remixPrompt;
        if (selectedStyleId) {
            const style = savedStyles.find(s => s.id === selectedStyleId);
            if (style) {
                finalPrompt += `\n\nStyle/Tone Instruction:\n${style.prompt}`;
            }
        }
        console.log('Actions: confirmRemix saving remix_prompt:', !!finalPrompt);
        localStorage.setItem('remix_prompt', finalPrompt);

        // Ensure transcript is fetched if missing
        let targetTranscript = transcriptText;
        console.log('Actions: confirmRemix checking transcript status:', { hasProp: !!transcriptText });
        
        if (!targetTranscript || targetTranscript.includes("could not be loaded") || targetTranscript.includes("Error loading transcript")) {
            if (fetchTranscript) {
                console.log('Actions: calling fetchTranscript...');
                const fetched = await fetchTranscript();
                console.log('Actions: fetchTranscript returned:', !!fetched);
                if (fetched) targetTranscript = fetched;
            }
        }
        
        console.log('Actions: proceeding to handleRemix with transcript:', !!targetTranscript);
        handleRemix(targetTranscript);
        setShowRemixModal(false);
    };

    return (
        <div id="section-actions">
            <div style={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '24px'
            }}>
                <h3 style={{
                    fontSize: '1.125rem',
                    fontWeight: 600,
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'inherit' // ensuring it inherits or sets default color if needed
                }}>
                    <i className="fa-solid fa-wand-magic-sparkles" style={{ color: '#7c3aed' }}></i> Actions
                </h3>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '12px'
                }}>
                    <ActionButton
                        icon="fa-solid fa-bolt"
                        text="Remix idea"
                        onClick={onRemixClick}
                    />
                    {/* Hiding buttons for now per user request
                    <ActionButton
                        icon="fa-regular fa-folder"
                        text="Add to project"
                    />
                    <ActionButton
                        icon="fa-solid fa-file-pen"
                        text="Generate Brief"
                        onClick={onGenerateBrief}
                    />
                    <ActionButton
                        icon="fa-solid fa-layer-group"
                        text="Save to vault"
                    />
                    <ActionButton
                        icon="fa-solid fa-align-left"
                        text="Create prompt"
                    />
                    */}
                </div>
            </div>

            {showRemixModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    zIndex: 100,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                    backdropFilter: 'blur(4px)',
                    WebkitBackdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        backgroundColor: 'white',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '28rem',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        overflow: 'hidden'
                    }}>
                        <div style={{ padding: '24px' }}>
                            <h3 style={{
                                fontSize: '1.25rem',
                                fontWeight: '700',
                                marginBottom: '8px',
                                color: '#111827'
                            }}>Remix this idea</h3>
                            <p style={{
                                color: '#6b7280',
                                marginBottom: '16px',
                                fontSize: '0.875rem'
                            }}>How would you like to transform this content?</p>

                            {savedStyles.length > 0 && (
                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4b5563', marginBottom: '4px' }}>
                                        Apply My Style (Optional)
                                    </label>
                                    <select
                                        value={selectedStyleId}
                                        onChange={(e) => setSelectedStyleId(e.target.value)}
                                        style={{
                                            width: '100%',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            padding: '8px',
                                            fontSize: '14px',
                                            outline: 'none',
                                            backgroundColor: '#f9fafb'
                                        }}
                                    >
                                        <option value="">No specific style</option>
                                        {savedStyles.map(style => (
                                            <option key={style.id} value={style.id}>
                                                {style.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <textarea
                                style={{
                                    width: '100%',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    outline: 'none',
                                    resize: 'none',
                                    color: '#374151',
                                    backgroundColor: '#f9fafb',
                                    height: '128px'
                                }}
                                placeholder="E.g., Make it funnier, convert to a tweet, summarize key points..."
                                value={remixPrompt}
                                onChange={(e) => setRemixPrompt(e.target.value)}
                                autoFocus
                            />

                            <div style={{
                                display: 'flex',
                                gap: '12px',
                                marginTop: '24px',
                                justifyContent: 'flex-end'
                            }}>
                                <button
                                    onClick={() => setShowRemixModal(false)}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: '12px',
                                        color: '#4b5563',
                                        fontWeight: '500',
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        transition: 'background-color 0.2s'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmRemix}
                                    disabled={transcriptLoading}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: '12px',
                                        backgroundColor: transcriptLoading ? '#9ca3af' : '#5b21b6',
                                        color: 'white',
                                        fontWeight: '500',
                                        border: 'none',
                                        cursor: transcriptLoading ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 10px 15px -3px rgba(124, 58, 237, 0.2)',
                                        transition: 'background-color 0.2s',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px'
                                    }}
                                    onMouseEnter={(e) => !transcriptLoading && (e.currentTarget.style.backgroundColor = '#6d28d9')}
                                    onMouseLeave={(e) => !transcriptLoading && (e.currentTarget.style.backgroundColor = '#5b21b6')}
                                >
                                    {transcriptLoading && <i className="fa-solid fa-circle-notch fa-spin"></i>}
                                    {transcriptLoading ? 'Fetching transcript...' : 'Remix'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function ActionButton({ icon, text, onClick }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                backgroundColor: isHovered ? 'rgba(109, 40, 217, 0.08)' : 'white',
                border: `1px solid ${isHovered ? '#7c3aed' : '#e5e7eb'}`,
                borderRadius: '8px',
                padding: '16px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                width: '100%'
            }}
        >
            <div style={{ fontSize: '24px', color: '#7c3aed' }}>
                <i className={icon}></i>
            </div>
            <div style={{
                fontSize: '13px',
                fontWeight: 500,
                color: '#374151'
            }}>
                {text}
            </div>
        </button>
    );
}