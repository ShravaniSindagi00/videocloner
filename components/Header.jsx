import Link from "next/link";
export default function Header({ video, daysAgo }) {
    return (
        <div className="mb-8">
            <h1 className="text-2xl font-bold mb-2">{video.title}</h1>
            <div className="flex items-center gap-4 text-gray-600 text-sm">
                <span className="font-medium text-gray-900">@{video.channelTitle}</span>
                {video.platform === 'tiktok' ? <i className="fa-brands fa-tiktok"></i> :
                    video.platform === 'instagram' ? <i className="fa-brands fa-instagram"></i> :
                        <i className="fa-brands fa-youtube" style={{ color: 'red' }}></i>}
                <span>{daysAgo}d ago</span>
                <Link href="/" className="ml-auto text-blue-600 hover:text-blue-800 text-sm font-medium">
                    <i className="fa-solid fa-arrow-left mr-1"></i> Back
                </Link>
            </div>
        </div>
    );
}