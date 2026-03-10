import { useState } from 'react';
import { useRouter } from 'next/navigation';
import useAuth from '@/hooks/useAuth';

export default function Actions({ video }) {
    const router = useRouter();
    const { user } = useAuth();

    const buildVideoUrl = () => {
        if (video?.videoUrl) return video.videoUrl;
        if (video?.url) return video.url;

        if (video?.platform === 'youtube' && video?.id) {
            return `https://youtube.com/watch?v=${video.id}`;
        }

        if (video?.platform === 'instagram' && video?.id) {
            return `https://www.instagram.com/reel/${video.id}/`;
        }

        if (video?.platform === 'tiktok' && video?.id) {
            const handle = video?.authorHandle || video?.channelHandle || video?.channelTitle;
            if (handle) {
                return `https://www.tiktok.com/@${String(handle).replace(/^@/, '')}/video/${video.id}`;
            }
            return `https://www.tiktok.com/video/${video.id}`;
        }

        return null;
    };
    
    const handleAskAi = async () => {
        if (!user) {
            router.push('/sign-in');
            return;
        }

        const videoUrl = buildVideoUrl();
        const videoTitle = video?.title || video?.snippet?.title || '';

        if (!videoUrl) {
            console.warn('No video URL available for Ask AI', video);
            return;
        }

        const params = new URLSearchParams({
            videoUrl,
            type: 'video',
            videoTitle,
        });

        try {
            const res = await fetch(`/api/chats?userId=${user.id}&type=video&videoUrl=${encodeURIComponent(videoUrl)}`);
            const data = await res.json();

            if (data.chats && data.chats.length > 0) {
                router.push(`/content-studio/${data.chats[0].id}`);
            } else {
                router.push(`/content-studio/new?${params.toString()}`);
            }
        } catch (err) {
            console.error('Failed to handle remix chat flow', err);
            router.push(`/content-studio/new?${params.toString()}`);
        }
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
                        icon="fa-solid fa-wand-magic-sparkles"
                        text="Ask AI"
                        onClick={handleAskAi}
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
