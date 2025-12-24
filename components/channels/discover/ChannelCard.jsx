import { formatNumber } from '@/lib/utils';
import BrandSafetyCard from '@/components/BrandSafetyCard';

export default function ChannelCard({ channel, onAdd, isAdded, onFindSimilar }) {
    return (
        <div className="bg-white border border-gray-100 rounded-2xl p-6 hover:border-gray-300 transition-all shadow-sm hover:shadow-md h-full flex flex-col">
            <div className="flex justify-between items-start mb-4">
                <div className="flex gap-4 items-start">
                    <div className="relative shrink-0">
                        <img
                            src={channel.avatar}
                            alt={channel.name}
                            className="w-14 h-14 rounded-full object-cover border border-gray-100"
                            referrerPolicy="no-referrer"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full">
                            <div className="text-red-600 text-[14px] leading-none">
                                <i className="fa-brands fa-youtube"></i>
                            </div>
                        </div>
                    </div>

                    <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 text-base mb-1 flex items-center gap-2 truncate">
                            {channel.name}
                            {channel.isVerified && <i className="fa-solid fa-circle-check text-blue-500 text-xs"></i>}
                        </h3>

                        <div className="text-sm text-gray-500 flex items-center gap-1.5 font-medium flex-wrap">
                            <span className="text-gray-900 font-semibold">{formatNumber(channel.followers)}</span> followers
                            <span className="text-gray-300">•</span>
                            <span className="text-gray-900 font-semibold">{formatNumber(channel.views)}</span> views
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                    <button
                        onClick={() => onAdd(channel)}
                        disabled={isAdded}
                        className={`h-9 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${isAdded
                            ? 'bg-green-50 text-green-600 border border-green-200 cursor-default'
                            : 'bg-black text-white hover:bg-gray-800 shadow-sm'
                            }`}
                    >
                        {isAdded ? (
                            <><i className="fa-solid fa-check"></i> Added</>
                        ) : (
                            <><i className="fa-solid fa-plus"></i> Add</>
                        )}
                    </button>
                    <button
                        onClick={() => onFindSimilar(channel)}
                        title="Find Similar Channels"
                        className="h-9 w-full px-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-600 transition text-xs font-semibold border border-transparent hover:border-gray-200"
                    >
                        <i className="fa-solid fa-magnifying-glass-chart mr-1"></i> Lookalikes
                    </button>
                </div>
            </div>

            <div className="mb-4">
                <BrandSafetyCard channel={channel} />
            </div>

            <p className="text-gray-600 text-sm mb-5 leading-relaxed line-clamp-2">
                {channel.bio}
            </p>

            <div className="mt-auto">
                {channel.topics && channel.topics.length > 0 && (
                    <div className="flex bg-gray-50/50 p-3 rounded-xl gap-3 items-center overflow-x-auto no-scrollbar">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap shrink-0">
                            Popular topics:
                        </span>
                        <div className="flex gap-2">
                            {channel.topics.map((topic, idx) => (
                                <span
                                    key={idx}
                                    className="bg-blue-50 text-blue-600 text-xs px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap hover:bg-blue-100 transition-colors shrink-0"
                                >
                                    <i className="fa-solid fa-arrow-trend-up text-[10px] opacity-70"></i>
                                    {topic}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
