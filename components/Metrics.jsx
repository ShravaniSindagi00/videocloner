import { formatNumber } from '@/lib/utils';
export default function Metrics({ video, engPercent }) {
    return (
        <div id="section-metrics">
            {/* Always show metrics if actions is main, or if specifically selected? Use logic from modal or list design */}
            {/* For page view, maybe stacked is better. Let's respect tabs. */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><i className="fa-solid fa-chart-simple text-blue-600"></i> Metrics</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="metric-row m-green">
                        <div className="mr-label font-medium"><i className="fa-solid fa-arrow-trend-up"></i> {video.metrics.multiplier}x outlier score</div>
                    </div>
                    <div className="metric-row m-blue">
                        <div className="mr-content font-medium"><i className="fa-regular fa-eye"></i> {formatNumber(video.views)} views</div>
                    </div>
                    <div className="metric-row m-orange">
                        <div className="mr-label font-medium"><i className="fa-solid fa-fire"></i> {engPercent}% engagement rate</div>
                    </div>
                    <div className="metric-row m-purple">
                        <div className="mr-content font-medium"><i className="fa-regular fa-thumbs-up"></i> {formatNumber(video.likes)} likes</div>
                    </div>
                    <div className="metric-comments-row col-span-full">
                        <i className="fa-regular fa-comment"></i> {formatNumber(video.comments)} comments
                    </div>
                    <div className="metric-row m-gray col-span-full">
                        <i className="fa-solid fa-user-group"></i> {formatNumber(video.subscriberCount)} channel followers
                    </div>
                </div>
            </div>
        </div>
    )
}