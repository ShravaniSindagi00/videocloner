export default function Transcript({ analysis, analysisLoading }) {
    return (
        <div id="section-transcript">
            <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-microphone text-blue-600"></i> Transcript</h3>
                <div className="description-box bg-gray-50 p-4 rounded text-sm text-gray-700 max-h-96 overflow-y-auto">
                    {analysisLoading ? (
                        <p className="italic text-gray-500">Loading transcript...</p>
                    ) : analysis?.fullText ? (
                        <p>{analysis.fullText}</p>
                    ) : (
                        <p className="italic text-red-500">Transcript not available or analysis pending.</p>
                    )}
                </div>
            </div>
        </div>
    );
}