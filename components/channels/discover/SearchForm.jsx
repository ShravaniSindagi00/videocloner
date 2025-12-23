export default function SearchForm({ query, setQuery, handleSearch, loading }) {
    return (
        <div className="flex flex-col gap-6 w-full">
            <div className="bg-white border border-gray-200 rounded-xl transition focus-within:border-blue-500 w-full">
                <textarea
                    className="w-full h-48 text-[15px] p-5 text-gray-900 bg-transparent outline-none resize-none rounded-lg placeholder:text-gray-400"
                    style={{ padding: '20px' }}
                    placeholder="What do you want to make content about? The more detail you provide..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSearch();
                        }
                    }}
                />
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-gray-700 gap-4 h-12">
                <div className="flex items-center gap-2 flex-wrap text-lg sm:text-xl">
                    <span className="font-medium">Try:</span>
                    <button
                        onClick={() =>
                            setQuery("Plant care troubleshooting guides for indoor gardening enthusiasts")
                        }
                        className="text-gray-800 hover:bg-gray-200 rounded px-4 py-2 transition text-md sm:text-lg"
                    >
                        Plant care troubleshooting guides for indoor gardening enthusiasts
                    </button>
                </div>
                <button
                    onClick={handleSearch}
                    disabled={loading}
                    style={{ height: "45px", width: "150px" }}
                    className={`
            inline-flex items-center justify-center gap-2
            px-8 py-3
            text-md sm:text-lg font-semibold text-white
            rounded-md
            bg-blue-500 hover:bg-blue-600
            shadow-md
            transition
            focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1
            disabled:opacity-50 disabled:cursor-not-allowed
            active:scale-[0.97]
            sm:w-auto
            ${loading ? "cursor-wait" : ""}
          `}
                >
                    {loading && <i className="fa-solid fa-spinner fa-spin text-sm"></i>}
                    Discover
                </button>
            </div>
        </div>
    );
}
