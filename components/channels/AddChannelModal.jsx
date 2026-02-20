'use client';

import Modal from '@/components/ui/Modal';
import AddChannelView from '@/components/AddChannelView';
import useCredits from '@/hooks/useCredits';

/**
 * AddChannelModal Component
 * Reuses the AddChannelView logic inside a consistent modal
 */
export default function AddChannelModal({
    isOpen,
    onClose,
    onAddChannel,
    isAdding
}) {
    const { balance } = useCredits();

    const tokenPill = balance !== null && (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 12px',
            background: 'rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: '20px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#059669',
        }}>
            <i className="fa-solid fa-coins" style={{ color: '#f59e0b' }} />
            <span>{balance} tokens</span>
        </div>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Add New Competitor"
            size="lg"
            headerExtra={tokenPill}
        >
            <div style={{ margin: '-24px' }}> {/* Counteract modal padding for full-width tabs */}
                <AddChannelView
                    onAddChannel={onAddChannel}
                    onBack={onClose}
                    isAdding={isAdding}
                    minimal={true}
                />
            </div>
        </Modal>
    );
}
