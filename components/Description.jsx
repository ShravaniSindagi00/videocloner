export default function Description({ video, analysis }) {
    return (
        <div id="section-description">
            <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-regular fa-file-lines text-blue-600"></i> Description</h3>

                {analysis?.analysis?.summary && (
                    <div className="summary-box mb-4">
                        {analysis.analysis.summary}
                    </div>
                )}
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                    {video.description || 'No description available.'}
                </div>
            </div>
        </div>
    );
}