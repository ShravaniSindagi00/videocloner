'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';
import ChannelsComponent from '@/components/Channels';
import { toast } from 'sonner';

export default function ChannelsPage() {
  const [creators, setCreators] = useState([]);
  const { user, loading: authLoading } = useAuth();

  const fetchCreators = async (userId) => {
    try {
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
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchCreators(user.id);
    }
  }, [user, authLoading]);

  const handleRemoveChannel = (id) => {
    toast('Remove this channel?', {
      description: 'Are you sure you want to remove this channel? This will delete all its data from your watchlist.',
      action: {
        label: 'Remove',
        onClick: () => executeRemoveChannel(id)
      }
    });
  };

  const executeRemoveChannel = async (id) => {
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
        onAddChannel={() => {}} // Handle redirection to discover if needed, or leave for component
        onRemoveChannel={handleRemoveChannel}
      />
    </Layout>
  );
}
