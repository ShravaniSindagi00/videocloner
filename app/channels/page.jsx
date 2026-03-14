'use client';

import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';
import ChannelsComponent from '@/components/Channels';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { creatorsApi } from '@/lib/api/creators';

const CREATORS_PAGE_SIZE = 20;

export default function ChannelsPage() {
  const [creators, setCreators] = useState([]);
  const [loadingCreators, setLoadingCreators] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: CREATORS_PAGE_SIZE,
    total: 0,
    totalPages: 0,
    hasMore: false,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const [confirmDialog, setConfirmDialog] = useState({ open: false, id: null, name: '' });

  const formatCreators = (list) => list.map(c => ({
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

  const fetchCreators = useCallback(async (page = 1, append = false) => {
    try {
      if (!append) {
        setLoadingCreators(true);
      } else {
        setIsLoadingMore(true);
      }

      const data = await creatorsApi.list({ page, limit: CREATORS_PAGE_SIZE });
      const pagedCreators = Array.isArray(data) ? data : (data.creators || []);
      const formattedCreators = formatCreators(pagedCreators);

      setCreators(prev => {
        if (!append) return formattedCreators;

        const existingIds = new Set(prev.map((creator) => creator.id));
        const nextCreators = formattedCreators.filter((creator) => !existingIds.has(creator.id));
        return [...prev, ...nextCreators];
      });
      setPagination(
        data.pagination || {
          page,
          limit: CREATORS_PAGE_SIZE,
          total: append ? page * CREATORS_PAGE_SIZE : formattedCreators.length,
          totalPages: formattedCreators.length > 0 ? 1 : 0,
          hasMore: false,
        }
      );
    } catch (error) {
      console.error('Error loading creators:', error);
    } finally {
      setLoadingCreators(false);
      setIsLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      fetchCreators(1, false);
    }
  }, [user, authLoading, fetchCreators]);

  const handleLoadMore = () => {
    if (!user?.id || loadingCreators || isLoadingMore || !pagination.hasMore) {
      return;
    }

    fetchCreators(pagination.page + 1, true);
  };

  const handleRemoveChannel = (id) => {
    const creator = creators.find(c => c.id === id);
    setConfirmDialog({ open: true, id, name: creator?.name || 'this channel' });
  };

  const executeRemoveChannel = async (id) => {
    setConfirmDialog({ open: false, id: null, name: '' });
    try {
      await creatorsApi.remove(id);
      {
        const remainingCreators = creators.filter(c => c.id !== id);
        const nextTotal = Math.max(0, pagination.total - 1);
        const fallbackTotalPages = nextTotal > 0 ? Math.ceil(nextTotal / pagination.limit) : 0;
        setCreators(remainingCreators);
        setPagination(prev => ({
          ...prev,
          total: nextTotal,
          totalPages: fallbackTotalPages,
          hasMore: prev.page < fallbackTotalPages,
        }));
        toast.success('Channel removed successfully');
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
        isLoadingMore={isLoadingMore}
        pagination={pagination}
        onLoadMore={handleLoadMore}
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
