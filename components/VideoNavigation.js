export default function VideoNavigation({ activeSection, setActiveSection }) {
    return (
        <div className="video-detail-nav sticky top-0 bg-[#f9fafb] z-10 pt-4">
            <span className="text-sm text-gray-500 mr-2 self-center">Jump to:</span>
            <button
                className={`nav-pill ${activeSection === 'actions' ? 'active-pill' : ''}`}
                onClick={() => setActiveSection('actions')}
            >
                <i className="fa-solid fa-wand-magic-sparkles"></i> Actions
            </button>
            <button
                className={`nav-pill ${activeSection === 'metrics' ? 'active-pill' : ''}`}
                onClick={() => setActiveSection('metrics')}
            >
                <i className="fa-solid fa-chart-simple"></i> Metrics
            </button>
            <button
                className={`nav-pill ${activeSection === 'description' ? 'active-pill' : ''}`}
                onClick={() => setActiveSection('description')}
            >
                <i className="fa-regular fa-file-lines"></i> Description
            </button>
            <button
                className={`nav-pill ${activeSection === 'transcript' ? 'active-pill' : ''}`}
                onClick={() => setActiveSection('transcript')}
            >
                <i className="fa-solid fa-microphone"></i> Transcript
            </button>
            {/* Add other tabs if needed */}
        </div>
    );
}