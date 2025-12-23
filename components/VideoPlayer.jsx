export default function VideoPlayer({ video, useStandardImg, analysis, analysisLoading }) {
    return (
        <div className="flex flex-col gap-4">
            <div className="bg-black rounded-xl overflow-hidden shadow-lg relative" style={{ aspectRatio: video.platform === 'tiktok' || video.platform === 'instagram' ? '9/16' : '16/9' }}>
                {video.platform === 'youtube' || video.platform === 'instagram' ? (
                    <iframe
                        width="100%"
                        height="100%"
                        src={video.platform === 'youtube' ? `https://www.youtube.com/embed/${video.id}` : video.videoUrl}
                        frameBorder="0"
                        allowFullScreen
                        style={{ aspectRatio: '16/9', borderRadius: '12px' }}
                    />
                ) : (
                    // Placeholder for non-embeddable TikTok/Instagram play - usually needs custom player or embed code which is complex.
                    // For now, allow opening original link or showing thumbnail.
                    <div className="relative w-full h-full group cursor-pointer" onClick={() => {
                        let url = '';
                        if (video.platform === 'instagram') {
                            // Instagram format: https://www.instagram.com/reel/<code>/
                            url = `https://www.instagram.com/reel/${video.id}/`;
                        } else if (video.platform === 'tiktok') {
                            // TikTok format: https://www.tiktok.com/@username/video/<id>
                            url = `https://www.tiktok.com/@${video.channelTitle}/video/${video.id}`;
                        }
                        if (url) window.open(url, '_blank');
                    }}>
                        <img
                            src={useStandardImg ? `/api/image-proxy?url=${encodeURIComponent(video.thumbnail)}` : video.thumbnail}
                            className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity"
                            referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                                <i className="fa-solid fa-play text-white text-2xl ml-1"></i>
                            </div>
                        </div>
                        <div className="absolute bottom-4 left-4 text-white text-xs bg-black/50 px-2 py-1 rounded">
                            Play in new tab <i className="fa-solid fa-external-link-alt ml-1"></i>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}