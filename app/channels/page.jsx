'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';
import ChannelsComponent from '@/components/Channels';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function ChannelsPage() {
  const [creators, setCreators] = useState([]);
  const [loadingCreators, setLoadingCreators] = useState(true);
  const { user, loading: authLoading } = useAuth();
  const [confirmDialog, setConfirmDialog] = useState({ open: false, id: null, name: '' });

  const fetchCreators = async (userId) => {
    try {
      setLoadingCreators(true);
      const res = await fetch(`/api/creators?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        const formattedCreators = data.map(c => ({
          id: c.id,
          name: c.name,
          platform: c.platform,
          handle: c.handle,
          subscriberCount: c.subscriber_count,
          avatar: c.avatar_url,
          description: c.description,
          importStatus: c.import_status,
          importedCount: c.imported_count
        }));
        setCreators(formattedCreators);
      }
    } catch (error) {
      console.error('Error loading creators:', error);
    } finally {
      setLoadingCreators(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchCreators(user.id);
    }
  }, [user, authLoading]);

  const handleRemoveChannel = (id) => {
    const creator = creators.find(c => c.id === id);
    setConfirmDialog({ open: true, id, name: creator?.name || 'this channel' });
  };

  const executeRemoveChannel = async (id) => {
    setConfirmDialog({ open: false, id: null, name: '' });
    try {
      const res = await fetch(`/api/creators?id=${id}&userId=${user.id}`, { method: 'DELETE' });
      if (res.ok) {
        setCreators(prev => prev.filter(c => c.id !== id));
        toast.success('Channel removed successfully');
      } else {
        toast.error('Failed to remove channel');
      }
    } catch (error) {
      console.error('Error removing channel:', error);
      toast.error('Error removing channel');
    }
  };

  return (
    <Layout currentView="drafts">
      <ChannelsComponent
        creators={creators}
        isLoading={authLoading || loadingCreators}
        onAddChannel={() => { }}
        onRemoveChannel={handleRemoveChannel}
      />

      <ConfirmDialog
        open={confirmDialog.open}
        title={`Remove "${confirmDialog.name}"?`}
        description="Are you sure you want to remove this channel? This will delete all its data from your watchlist."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        confirmColor="#ef4444"
        icon="fa-trash"
        onConfirm={() => executeRemoveChannel(confirmDialog.id)}
        onCancel={() => setConfirmDialog({ open: false, id: null, name: '' })}
      />
    </Layout>
  );
}
