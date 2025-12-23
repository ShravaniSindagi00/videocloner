import { useRouter } from 'next/navigation';

export default function Actions({ analysis, analysisLoading }) {
    const router = useRouter();

    const handleRemix = () => {
        if (analysis?.fullText) {
            localStorage.setItem('remix_script', analysis.fullText);
            router.push('/screens');
        } else {
            // Fallback or alert if no analysis
            console.warn('No analysis text available to remix');
            router.push('/screens');
        }
    };

    return (
        <div id="section-actions">
            <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-wand-magic-sparkles text-blue-600"></i> Actions</h3>
                <div className="actions-buttons-row">
                    <button className="action-card-btn" onClick={handleRemix}>
                        <div className="ac-icon"><i className="fa-solid fa-bolt"></i></div>
                        <div className="ac-text">Remix idea</div>
                    </button>
                    <button className="action-card-btn">
                        <div className="ac-icon"><i className="fa-regular fa-folder"></i></div>
                        <div className="ac-text">Add to project</div>
                    </button>
                    <button className="action-card-btn">
                        <div className="ac-icon"><i className="fa-solid fa-layer-group"></i></div>
                        <div className="ac-text">Save to vault</div>
                    </button>
                    <button className="action-card-btn">
                        <div className="ac-icon"><i className="fa-solid fa-align-left"></i></div>
                        <div className="ac-text">Create prompt</div>
                    </button>
                </div>
            </div>
        </div>
    )
}