'use client';
import { useState } from 'react';

export default function BrandDealPipeline({ deals, onDealUpdate }) {
    const [draggedDeal, setDraggedDeal] = useState(null);

    const stages = [
        { id: 'proposed', label: 'Proposed', color: 'gray', icon: 'fa-lightbulb' },
        { id: 'negotiating', label: 'Negotiating', color: 'blue', icon: 'fa-handshake' },
        { id: 'approved', label: 'Approved', color: 'purple', icon: 'fa-circle-check' },
        { id: 'paid', label: 'Paid', color: 'green', icon: 'fa-money-bill-wave' }
    ];

    const handleDragStart = (deal) => {
        setDraggedDeal(deal);
    };

    const handleDrop = (stage) => {
        if (draggedDeal && onDealUpdate) {
            onDealUpdate(draggedDeal.id, { ...draggedDeal, stage });
        }
        setDraggedDeal(null);
    };

    const getDealsForStage = (stageId) => {
        return deals.filter(d => d.stage === stageId);
    };

    const getColorClasses = (color) => {
        const colors = {
            gray: { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-300', badge: 'bg-gray-200' },
            blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-300', badge: 'bg-blue-100' },
            purple: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-300', badge: 'bg-purple-100' },
            green: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-300', badge: 'bg-green-100' }
        };
        return colors[color] || colors.gray;
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {stages.map(stage => {
                const stageDeals = getDealsForStage(stage.id);
                const colors = getColorClasses(stage.color);

                return (
                    <div
                        key={stage.id}
                        className="bg-white border border-gray-200 rounded-xl p-4"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(stage.id)}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <i className={`fa-solid ${stage.icon} ${colors.text}`}></i>
                                <h4 className="text-gray-900 font-bold text-sm">{stage.label}</h4>
                            </div>
                            <span className={`${colors.badge} ${colors.text} px-2 py-1 rounded text-xs font-bold`}>
                                {stageDeals.length}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {stageDeals.length === 0 ? (
                                <div className="text-center py-8 text-gray-400 text-sm">
                                    <i className="fa-solid fa-inbox text-2xl mb-2 opacity-30"></i>
                                    <p>No deals</p>
                                </div>
                            ) : (
                                stageDeals.map(deal => (
                                    <div
                                        key={deal.id}
                                        draggable
                                        onDragStart={() => handleDragStart(deal)}
                                        className="bg-gray-50 border border-gray-200 rounded-lg p-4 cursor-move hover:border-gray-300 hover:shadow-sm transition-all group"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h5 className="text-gray-900 font-semibold text-sm flex-1">{deal.brand}</h5>
                                            <i className="fa-solid fa-grip-vertical text-gray-400 group-hover:text-gray-500"></i>
                                        </div>
                                        <p className="text-gray-600 text-xs mb-3">{deal.description}</p>
                                        <div className="flex justify-between items-center">
                                            <span className="text-green-600 font-bold text-lg">
                                                ${(deal.amount || 0).toLocaleString()}
                                            </span>
                                            <span className="text-gray-500 text-xs">{deal.date}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
