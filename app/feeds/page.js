'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Layout from '@/components/Layout';
import {
    getFeeds,
    addFeed,
    deleteFeed,
    toggleFeedActive,
    getFeedItems,
    fetchAllFeeds,
    analyzeTrendingTopics
} from '@/lib/rss-feed';
import { generateMakeSeoBlog } from '@/lib/content-repurposing';
import { saveIdea } from '@/lib/idea-inbox';

export default function FeedsPage() {
    const router = useRouter();
    const [feeds, setFeeds] = useState([]);
    const [feedItems, setFeedItems] = useState([]);
    const [trendingTopics, setTrendingTopics] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAddFeed, setShowAddFeed] = useState(false);
    const [activeTab, setActiveTab] = useState('feeds');

    // Add feed form
    const [newFeedUrl, setNewFeedUrl] = useState('');
    const [newFeedName, setNewFeedName] = useState('');
    const [newFeedCategory, setNewFeedCategory] = useState('competitor');

    // Blog Generation State
    const [showBlogModal, setShowBlogModal] = useState(false);
    const [generatedBlog, setGeneratedBlog] = useState(null);
    const [generatingBlog, setGeneratingBlog] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        setFeeds(getFeeds());
        setFeedItems(getFeedItems());
        setTrendingTopics(analyzeTrendingTopics(7));
    };

    const handleAddFeed = () => {
        if (!newFeedUrl || !newFeedName) {
            toast.warning('Please enter both URL and name');
            return;
        }

        addFeed({
            url: newFeedUrl,
            name: newFeedName,
            category: newFeedCategory
        });

        setNewFeedUrl('');
        setNewFeedName('');
        setNewFeedCategory('competitor');
        setShowAddFeed(false);
        loadData();
    };

    const handleDeleteFeed = (feedId) => {
        const feed = feeds.find(f => f.id === feedId);
        toast(`Delete "${feed?.name || 'this feed'}"?`, {
            description: 'Are you sure you want to delete this feed?',
            action: {
                label: 'Delete',
                onClick: () => executeDeleteFeed(feedId)
            }
        });
    };

    const executeDeleteFeed = (feedId) => {
        deleteFeed(feedId);
        loadData();
        toast.success('Feed deleted successfully');
    };

    const handleToggleFeed = (feedId) => {
        toggleFeedActive(feedId);
        loadData();
    };

    const handleFetchAll = async () => {
        setLoading(true);
        await fetchAllFeeds();
        loadData();
        setLoading(false);
        toast.success('All feeds refreshed!');
    };

    const handleSaveIdeaFromItem = (item) => {
        saveIdea({
            content: `${item.title}\n\n${item.contentSnippet || ''}\n\nSource: ${item.link}`,
            platform: 'all',
            category: 'curated',
            tags: ['rss', 'curated']
        });
        toast.success('Saved to Idea Inbox!');
    };

    const handleVideoScript = (item) => {
        // 1. Auto-save to drafts as requested
        saveIdea({
            content: `Script Idea from RSS: ${item.title}\n\nSource: ${item.link}\n\n${item.contentSnippet || ''}`,
            platform: 'youtube', // Default
            category: 'video-script',
            tags: ['rss', 'script-idea']
        });

        // 2. Navigate to Video Cloner (Content Studio)
        const source = encodeURIComponent(item.link || item.contentSnippet || item.title);
        router.push(`/?view=dashboard&source=${source}`);
    };

    const handleGenerateBlog = async (item) => {
        setGeneratingBlog(true);
        try {
            const content = item.contentSnippet || item.title; // Fallback to snippet/title if full content not available
            const result = await generateMakeSeoBlog(item.link || content, item.link ? 'url' : 'text');

            if (result.success) {
                setGeneratedBlog(result.blog);
                setShowBlogModal(true);
            } else {
                toast.error('Failed to generate blog: ' + result.error);
            }
        } catch (e) {
            console.error(e);
            toast.error('Error generating blog');
        } finally {
            setGeneratingBlog(false);
        }
    };

    const saveGeneratedBlog = () => {
        if (!generatedBlog) return;
        saveIdea({
            content: `# ${generatedBlog.title}\n\n${generatedBlog.content}\n\nMeta: ${generatedBlog.metaDescription}`,
            platform: 'blog',
            category: 'blog-post',
            tags: ['seo', 'ai-generated', ...(generatedBlog.tags || [])]
        });
        toast.success('Blog post saved to Drafts!');
        setShowBlogModal(false);
    };

    const categoryColors = {
        competitor: '#dc2626',
        news: '#2563eb',
        industry: '#7c3aed',
        general: '#6b7280'
    };

    return (
        <Layout currentView="feeds">
            <div style={{ padding: '40px 32px', maxWidth: '1400px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ marginBottom: '32px' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                        📰 RSS Feed Curator
                    </h1>
                    <p style={{ fontSize: '15px', color: '#6b7280' }}>
                        Monitor competitor content, discover trending topics, and find inspiration
                    </p>
                </div>

                {/* Action Bar */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                    <button
                        onClick={() => setShowAddFeed(true)}
                        style={{
                            padding: '10px 18px',
                            fontSize: '14px',
                            fontWeight: '600',
                            color: 'white',
                            background: '#2563eb',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}
                    >
                        <i className="fa-solid fa-plus"></i>
                        Add Feed
                    </button>
                    <button
                        onClick={handleFetchAll}
                        disabled={loading || feeds.length === 0}
                        style={{
                            padding: '10px 18px',
                            fontSize: '14px',
                            fontWeight: '600',
                            color: '#2563eb',
                            background: 'white',
                            border: '1px solid #2563eb',
                            borderRadius: '8px',
                            cursor: loading || feeds.length === 0 ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            opacity: loading || feeds.length === 0 ? 0.5 : 1
                        }}
                    >
                        <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`}></i>
                        {loading ? 'Refreshing...' : 'Refresh All'}
                    </button>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e5e7eb', marginBottom: '24px' }}>
                    {['feeds', 'items', 'trending'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            style={{
                                padding: '12px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: activeTab === tab ? '#2563eb' : '#6b7280',
                                background: 'transparent',
                                border: 'none',
                                borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
                                cursor: 'pointer',
                                textTransform: 'capitalize'
                            }}
                        >
                            {tab}
                            {tab === 'feeds' && ` (${feeds.length})`}
                            {tab === 'items' && ` (${feedItems.length})`}
                            {tab === 'trending' && ` (${trendingTopics.length})`}
                        </button>
                    ))}
                </div>

                {/* Add Feed Modal */}
                {showAddFeed && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '20px'
                    }}>
                        <div style={{
                            background: 'white',
                            borderRadius: '12px',
                            maxWidth: '500px',
                            width: '100%',
                            padding: '24px'
                        }}>
                            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
                                Add RSS Feed
                            </h3>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                    Feed Name
                                </label>
                                <input
                                    type="text"
                                    value={newFeedName}
                                    onChange={(e) => setNewFeedName(e.target.value)}
                                    placeholder="e.g., TechCrunch Blog"
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px'
                                    }}
                                />
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                    RSS Feed URL
                                </label>
                                <input
                                    type="url"
                                    value={newFeedUrl}
                                    onChange={(e) => setNewFeedUrl(e.target.value)}
                                    placeholder="https://example.com/feed.xml"
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px'
                                    }}
                                />
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                    Category
                                </label>
                                <select
                                    value={newFeedCategory}
                                    onChange={(e) => setNewFeedCategory(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px'
                                    }}
                                >
                                    <option value="competitor">Competitor</option>
                                    <option value="news">News</option>
                                    <option value="industry">Industry</option>
                                    <option value="general">General</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    onClick={() => setShowAddFeed(false)}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        background: 'white',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddFeed}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: 'white',
                                        background: '#2563eb',
                                        border: 'none',
                                        borderRadius: '6px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Add Feed
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Content Area */}
                {activeTab === 'feeds' && (
                    <div>
                        {feeds.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
                                <i className="fa-solid fa-rss" style={{ fontSize: '48px', marginBottom: '16px', display: 'block', opacity: 0.3 }}></i>
                                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                                    No RSS feeds yet
                                </div>
                                <div style={{ fontSize: '14px' }}>
                                    Add competitor blogs and news sources to start monitoring
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '16px' }}>
                                {feeds.map(feed => (
                                    <div
                                        key={feed.id}
                                        style={{
                                            padding: '20px',
                                            background: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                                <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', margin: 0 }}>
                                                    {feed.name}
                                                </h4>
                                                <span style={{
                                                    padding: '4px 8px',
                                                    fontSize: '11px',
                                                    fontWeight: '600',
                                                    color: 'white',
                                                    background: categoryColors[feed.category],
                                                    borderRadius: '4px',
                                                    textTransform: 'capitalize'
                                                }}>
                                                    {feed.category}
                                                </span>
                                                {!feed.isActive && (
                                                    <span style={{
                                                        padding: '4px 8px',
                                                        fontSize: '11px',
                                                        fontWeight: '600',
                                                        color: '#6b7280',
                                                        background: '#f3f4f6',
                                                        borderRadius: '4px'
                                                    }}>
                                                        Paused
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px', wordBreak: 'break-all' }}>
                                                {feed.url}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                                                {feed.itemCount > 0 ? `${feed.itemCount} items` : 'Not fetched yet'} •
                                                Added {new Date(feed.addedAt).toLocaleDateString()}
                                                {feed.lastFetchedAt && ` • Last synced ${new Date(feed.lastFetchedAt).toLocaleDateString()}`}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                onClick={() => handleToggleFeed(feed.id)}
                                                style={{
                                                    padding: '8px 12px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: feed.isActive ? '#6b7280' : '#2563eb',
                                                    background: 'white',
                                                    border: '1px solid #d1d5db',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <i className={`fa-solid fa-${feed.isActive ? 'pause' : 'play'}`} style={{ marginRight: '6px' }}></i>
                                                {feed.isActive ? 'Pause' : 'Resume'}
                                            </button>
                                            <button
                                                onClick={() => handleDeleteFeed(feed.id)}
                                                style={{
                                                    padding: '8px 12px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: '#dc2626',
                                                    background: 'white',
                                                    border: '1px solid #dc2626',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <i className="fa-solid fa-trash"></i>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'items' && (
                    <div>
                        {feedItems.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
                                <i className="fa-solid fa-newspaper" style={{ fontSize: '48px', marginBottom: '16px', display: 'block', opacity: 0.3 }}></i>
                                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                                    No feed items yet
                                </div>
                                <div style={{ fontSize: '14px' }}>
                                    Click &quot;Refresh All&quot; to fetch content from your feeds
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '16px' }}>
                                {feedItems.slice(0, 50).map((item, i) => {
                                    const feed = feeds.find(f => f.id === item.feedId);
                                    return (
                                        <div
                                            key={item.id}
                                            style={{
                                                padding: '16px',
                                                background: 'white',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px'
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                                <span style={{
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    color: categoryColors[feed?.category || 'general'],
                                                }}>
                                                    {feed?.name || 'Unknown Feed'}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                                                    {new Date(item.pubDate).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginBottom: '8px' }}>
                                                <a href={item.link} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                                                    {item.title}
                                                </a>
                                            </h4>
                                            <div style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.5', marginBottom: '12px' }}>
                                                {item.contentSnippet}
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                                {/* Video Script Generation - Temporarily Disabled
                                                <button
                                                    onClick={() => handleVideoScript(item)}
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        color: 'white',
                                                        background: '#2563eb',
                                                        border: 'none',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    <i className="fa-solid fa-video"></i>
                                                    Video Script
                                                </button>
                                                */}
                                                <button
                                                    onClick={() => handleGenerateBlog(item)}
                                                    disabled={generatingBlog}
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        color: '#7c3aed',
                                                        background: '#f3e8ff',
                                                        border: '1px solid #7c3aed',
                                                        borderRadius: '6px',
                                                        cursor: generatingBlog ? 'wait' : 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    <i className={`fa-solid ${generatingBlog ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`}></i>
                                                    {generatingBlog ? 'Generating...' : 'Generate Blog'}
                                                </button>
                                                <button
                                                    onClick={() => handleSaveIdeaFromItem(item)}
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        color: '#4b5563',
                                                        background: 'white',
                                                        border: '1px solid #d1d5db',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    <i className="fa-solid fa-inbox"></i>
                                                    Save Draft
                                                </button>
                                                <a
                                                    href={item.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        color: '#6b7280',
                                                        background: 'transparent',
                                                        border: 'none',
                                                        borderRadius: '6px',
                                                        textDecoration: 'none',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        marginLeft: 'auto',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    Read Original <i className="fa-solid fa-arrow-up-right-from-square"></i>
                                                </a>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'trending' && (
                    <div>
                        {trendingTopics.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
                                <i className="fa-solid fa-fire" style={{ fontSize: '48px', marginBottom: '16px', display: 'block', opacity: 0.3 }}></i>
                                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                                    No trending data yet
                                </div>
                                <div style={{ fontSize: '14px' }}>
                                    Fetch feed items to see trending topics
                                </div>
                            </div>
                        ) : (
                            <div>
                                <div style={{ marginBottom: '16px', fontSize: '14px', color: '#6b7280' }}>
                                    Top keywords from the last 7 days
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                                    {trendingTopics.map((topic, i) => (
                                        <div
                                            key={i}
                                            style={{
                                                padding: '12px 16px',
                                                background: 'white',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px'
                                            }}
                                        >
                                            <div style={{ fontSize: '20px', fontWeight: '700', color: '#2563eb' }}>
                                                #{i + 1}
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827', textTransform: 'capitalize' }}>
                                                    {topic.keyword}
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                                    {topic.mentions} mentions
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
            {/* Generated Blog Modal */}
            {showBlogModal && generatedBlog && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2000,
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '12px',
                        width: '100%',
                        maxWidth: '800px',
                        maxHeight: '90vh',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <div style={{ padding: '20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>✨ AI Generated Blog</h3>
                            <button onClick={() => setShowBlogModal(false)} style={{ border: 'none', background: 'transparent', fontSize: '18px', cursor: 'pointer' }}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div style={{ padding: '24px', overflowY: 'auto' }}>
                            <h1 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '16px', color: '#111827' }}>{generatedBlog.title}</h1>

                            <div style={{ background: '#f0fdf4', padding: '16px', borderRadius: '8px', marginBottom: '24px', border: '1px solid #bbf7d0' }}>
                                <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#166534' }}>SEO Meta Description</h4>
                                <p style={{ margin: 0, fontSize: '14px', color: '#15803d' }}>{generatedBlog.metaDescription}</p>
                            </div>

                            <div style={{ fontSize: '15px', lineHeight: '1.7', color: '#374151', whiteSpace: 'pre-wrap' }}>
                                {generatedBlog.content}
                            </div>

                            <div style={{ marginTop: '24px', display: 'flex', gap: '8px' }}>
                                {generatedBlog.tags?.map(tag => (
                                    <span key={tag} style={{ background: '#f3f4f6', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', color: '#4b5563' }}>#{tag}</span>
                                ))}
                            </div>
                        </div>

                        <div style={{ padding: '20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button
                                onClick={() => setShowBlogModal(false)}
                                style={{
                                    padding: '10px 16px',
                                    borderRadius: '8px',
                                    border: '1px solid #d1d5db',
                                    background: 'white',
                                    color: '#4b5563',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}
                            >
                                Discard
                            </button>
                            <button
                                onClick={saveGeneratedBlog}
                                style={{
                                    padding: '10px 16px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: '#2563eb',
                                    color: 'white',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <i className="fa-solid fa-floppy-disk"></i>
                                Save to Drafts
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
}
