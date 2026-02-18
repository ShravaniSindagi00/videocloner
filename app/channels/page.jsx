'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';
import ChannelsComponent from '@/components/Channels';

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

  const handleRemoveChannel = async (id) => {
    if (confirm('Are you sure you want to remove this channel?')) {
      try {
        const res = await fetch(`/api/creators?id=${id}&userId=${user.id}`, { method: 'DELETE' });
        if (res.ok) {
          setCreators(prev => prev.filter(c => c.id !== id));
        }
      } catch (error) {
        console.error('Error removing channel:', error);
      }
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
