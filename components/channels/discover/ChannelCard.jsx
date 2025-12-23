import { formatNumber } from '@/lib/utils';

export default function ChannelCard({ channel }) {
    return (
        <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-gray-300 transition">
            <div className="flex justify-between items-start mb-2">
                <div className="flex gap-3 items-start flex-1">
                    <img
                        src={channel.avatar}
                        alt={channel.name}
                        className="w-11 h-11 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                    />

                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm mb-0.5">
                            {channel.name}
                        </h3>

                        <div className="text-xs text-gray-500 flex gap-2 flex-wrap">
                            <span>{formatNumber(channel.followers)} followers</span>
                            <span>•</span>
                            <span>{formatNumber(channel.views)} views</span>
                            <span>•</span>
                            <span>{channel.outliers} outliers</span>
                        </div>
                    </div>
                </div>

                <input
                    type="checkbox"
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded"
                />
            </div>

            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                {channel.bio}
            </p>

            <div className="flex flex-wrap gap-2">
                {channel.topics?.map((topic, idx) => (
                    <span
                        key={idx}
                        className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded font-medium"
                    >
                        {topic}
                    </span>
                ))}
            </div>
        </div>
    );
}
