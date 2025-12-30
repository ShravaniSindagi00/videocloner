'use client';
import { formatNumber } from '@/lib/utils';
import { useMemo } from 'react';

export default function MetricGrid({ videos, creators }) {

    const stats = useMemo(() => {
        let totalViews = 0;
        let totalFollowers = 0;
        let totalContent = videos.length;

        videos.forEach(v => {
            totalViews += (Number(v.views) || 0);
        });

        creators.forEach(c => {
            totalFollowers += (Number(c.subscriberCount) || 0);
        });

        return { totalViews, totalFollowers, totalContent };
    }, [videos, creators]);

    const metrics = [
        {
            icon: "fa-eye",
            label: "Reach",
            value: formatNumber(stats.totalViews),
            growth: "+10%",
            color: "#10b981",
            bgColor: "#f0fdf4"
        },
        {
            icon: "fa-users",
            label: "Followers",
            value: formatNumber(stats.totalFollowers),
            growth: "+4%",
            color: "#2563eb",
            bgColor: "#eff6ff"
        },
        {
            icon: "fa-layer-group",
            label: "Content",
            value: `${stats.totalContent} Uploads`,
            growth: "+2%",
            color: "#8b5cf6",
            bgColor: "#faf5ff"
        },
        {
            icon: "fa-building-columns",
            label: "Revenue",
            value: "$10,711",
            growth: "+5%",
            color: "#f59e0b",
            bgColor: "#fffbeb"
        }
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {metrics.map((metric, idx) => (
                <div
                    key={idx}
                    className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg hover:border-gray-300 transition-all duration-300 group"
                >
                    <div className="flex items-center gap-3 mb-4">
                        <div
                            className="p-3 rounded-xl group-hover:scale-110 transition-transform"
                            style={{ backgroundColor: metric.bgColor }}
                        >
                            <i
                                className={`fa-solid ${metric.icon} text-xl`}
                                style={{ color: metric.color }}
                            ></i>
                        </div>
                        <span className="text-gray-600 font-semibold text-sm uppercase tracking-wide">{metric.label}</span>
                    </div>
                    <div className="flex items-baseline gap-3">
                        <h3 className="text-4xl font-bold text-gray-900">{metric.value}</h3>
                        <span
                            className="text-sm font-bold px-2.5 py-1 rounded-lg"
                            style={{
                                backgroundColor: `${metric.color}20`,
                                color: metric.color
                            }}
                        >
                            {metric.growth}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}
