import ChannelCard from './ChannelCard';

export default function SearchResults({ results, query, setHasSearched, onAdd, onFindSimilar, addedChannels = {} }) {
    return (
        <div>
            {/* Results header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-1">
                    <button
                        onClick={() => setHasSearched(false)}
                        className="text-gray-400 hover:text-gray-600 transition-colors md:hidden"
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                    </button>

                    <h1 className="text-3xl font-semibold text-gray-900">
                        {results.length > 0
                            ? query.length > 40
                                ? "Search Results"
                                : query
                            : "No results found"}
                    </h1>
                </div>

                <p className="text-gray-500 text-base">
                    {results.length} channels in watchlist
                </p>
            </div>

            {/* Results */}
            {results.length > 0 ? (
                <div className="flex flex-col gap-3">
                    {results.map((channel) => (
                        <ChannelCard
                            key={channel.id}
                            channel={channel}
                            onAdd={onAdd}
                            isAdded={addedChannels[channel.id]}
                            onFindSimilar={() => onFindSimilar(channel)}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                        No channels found
                    </h3>
                    <p className="text-gray-500 text-center max-w-md">
                        We couldn't find any channels matching{" "}
                        <strong>{query}</strong>.
                    </p>
                </div>
            )}
        </div>
    );
}
