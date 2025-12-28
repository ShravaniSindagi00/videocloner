'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';
import { getPostsForMonth, savePost, updatePost, deletePost, getPostsForDate } from '@/lib/calendar';
import { getHolidaysForMonth, getHolidayForDate, getContentIdeas } from '@/lib/holidays';

export default function CalendarPage() {
    return (
        <Suspense fallback={<CalendarLoading />}>
            <CalendarContent />
        </Suspense>
    );
}

function CalendarLoading() {
    return (
        <Layout currentView="calendar">
            <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 32px', textAlign: 'center' }}>
                <div style={{ fontSize: '18px', color: '#6b7280' }}>Loading calendar...</div>
            </div>
        </Layout>
    );
}

function CalendarContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [posts, setPosts] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [region, setRegion] = useState('UAE');
    const [showHolidays, setShowHolidays] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [selectedDate, setSelectedDate] = useState(null);
    const [editingPost, setEditingPost] = useState(null);
    const [styles, setStyles] = useState([]);

    useEffect(() => {
        // Check for draft data from other pages
        const draftParam = searchParams.get('draft');
        if (draftParam) {
            try {
                const draft = JSON.parse(decodeURIComponent(draftParam));
                setSelectedDate(draft.scheduledDate ? new Date(draft.scheduledDate) : new Date());
                setEditingPost({
                    title: draft.title || '',
                    content: draft.content || '',
                    platform: (draft.platform && draft.platform !== 'all') ? draft.platform : 'youtube',
                    scheduledDate: draft.scheduledDate || new Date().toISOString().split('T')[0],
                    scheduledTime: draft.scheduledTime || '12:00',
                    script: draft.script || '' // Pass script if available
                });
                setIsCreating(true);
                // Clear the param
                router.replace('/calendar');
            } catch (e) {
                console.error('Error parsing draft:', e);
            }
        }
    }, [searchParams]);

    useEffect(() => {
        const savedRegion = Storage.get('sa_calendar_region', 'UAE');
        const savedShowHolidays = Storage.get('sa_calendar_show_holidays', true);
        setRegion(savedRegion);
        setShowHolidays(savedShowHolidays);

        const savedStyles = Storage.get('sa_styles', []);
        setStyles(savedStyles);

        loadMonthData();
    }, [currentDate, region, showHolidays]);

    const loadMonthData = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const monthPosts = getPostsForMonth(year, month);
        setPosts(monthPosts);

        if (showHolidays) {
            const monthHolidays = getHolidaysForMonth(year, month, region);
            setHolidays(monthHolidays);
        } else {
            setHolidays([]);
        }
    };

    const getDaysInMonth = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        const days = [];

        // Add empty cells for days before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null);
        }

        // Add actual days
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(day);
        }

        return days;
    };

    const handlePrevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
    };

    const handleDateClick = (day) => {
        if (!day) return;
        const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        setSelectedDate(clickedDate);
        setIsCreating(true);
        setEditingPost(null);
    };

    const handleSavePost = (postData) => {
        if (editingPost) {
            updatePost(editingPost.id, postData);
        } else {
            savePost(postData);
        }
        setIsCreating(false);
        setEditingPost(null);
        setSelectedDate(null);
        loadMonthData();
    };

    const handleEditPost = (post) => {
        setEditingPost(post);
        setSelectedDate(new Date(post.scheduledDate));
        setIsCreating(true);
    };

    const handleDeletePost = (postId) => {
        if (confirm('Delete this post?')) {
            deletePost(postId);
            loadMonthData();
        }
    };

    const handleRegionChange = (newRegion) => {
        setRegion(newRegion);
        Storage.set('sa_calendar_region', newRegion);
    };

    const handleToggleHolidays = () => {
        const newValue = !showHolidays;
        setShowHolidays(newValue);
        Storage.set('sa_calendar_show_holidays', newValue);
    };

    const getPostsForDay = (day) => {
        if (!day) return [];
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        return getPostsForDate(date);
    };

    const getHolidayForDay = (day) => {
        if (!day) return null;
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        return getHolidayForDate(date, region);
    };

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const platformIcons = {
        youtube: { icon: 'fa-youtube', color: '#dc2626' },
        instagram: { icon: 'fa-instagram', color: '#db2777' },
        tiktok: { icon: 'fa-tiktok', color: '#000000' }
    };

    return (
        <Layout currentView="calendar">
            <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                            Content Calendar
                        </h1>
                        <p style={{ fontSize: '15px', color: '#6b7280' }}>
                            Plan and schedule your content across platforms
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        {/* Region Selector */}
                        <select
                            value={region}
                            onChange={(e) => handleRegionChange(e.target.value)}
                            style={{
                                padding: '10px 16px',
                                fontSize: '14px',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                background: 'white',
                                color: '#374151',
                                fontWeight: '500'
                            }}
                        >
                            <option value="UAE">🇦🇪 UAE</option>
                            <option value="KSA">🇸🇦 KSA</option>
                        </select>

                        {/* Toggle Holidays */}
                        <button
                            onClick={handleToggleHolidays}
                            style={{
                                padding: '10px 16px',
                                fontSize: '14px',
                                fontWeight: '600',
                                borderRadius: '8px',
                                border: '1px solid #e5e7eb',
                                background: showHolidays ? '#eff6ff' : 'white',
                                color: showHolidays ? '#2563eb' : '#6b7280',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className={`fa-solid fa-${showHolidays ? 'calendar-check' : 'calendar'}`}></i>
                            {showHolidays ? 'Holidays On' : 'Holidays Off'}
                        </button>

                        {/* New Post Button */}
                        <button
                            onClick={() => { setIsCreating(true); setSelectedDate(new Date()); setEditingPost(null); }}
                            style={{
                                padding: '10px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: '#2563eb',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <i className="fa-solid fa-plus"></i> New Post
                        </button>
                    </div>
                </div>

                {/* Calendar */}
                <div style={{
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    overflow: 'hidden'
                }}>
                    {/* Calendar Header */}
                    <div style={{
                        padding: '20px 24px',
                        borderBottom: '1px solid #e5e7eb',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#111827' }}>
                            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                        </h2>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                onClick={handlePrevMonth}
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '8px',
                                    border: '1px solid #e5e7eb',
                                    background: 'white',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#6b7280'
                                }}
                            >
                                <i className="fa-solid fa-chevron-left"></i>
                            </button>
                            <button
                                onClick={() => setCurrentDate(new Date())}
                                style={{
                                    padding: '0 16px',
                                    height: '36px',
                                    borderRadius: '8px',
                                    border: '1px solid #e5e7eb',
                                    background: 'white',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    color: '#374151'
                                }}
                            >
                                Today
                            </button>
                            <button
                                onClick={handleNextMonth}
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '8px',
                                    border: '1px solid #e5e7eb',
                                    background: 'white',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#6b7280'
                                }}
                            >
                                <i className="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>

                    {/* Day Names */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(7, 1fr)',
                        borderBottom: '1px solid #e5e7eb',
                        background: '#f9fafb'
                    }}>
                        {dayNames.map(day => (
                            <div
                                key={day}
                                style={{
                                    padding: '12px',
                                    textAlign: 'center',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    color: '#6b7280',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Calendar Grid */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(7, 1fr)',
                        gridAutoRows: '140px'
                    }}>
                        {getDaysInMonth().map((day, index) => {
                            const dayPosts = getPostsForDay(day);
                            const holiday = getHolidayForDay(day);
                            const isToday = day &&
                                new Date().getDate() === day &&
                                new Date().getMonth() === currentDate.getMonth() &&
                                new Date().getFullYear() === currentDate.getFullYear();

                            return (
                                <div
                                    key={index}
                                    onClick={() => handleDateClick(day)}
                                    style={{
                                        border: '1px solid #f3f4f6',
                                        padding: '8px',
                                        cursor: day ? 'pointer' : 'default',
                                        background: day ? (isToday ? '#eff6ff' : 'white') : '#fafafa',
                                        position: 'relative',
                                        overflow: 'hidden',
                                        transition: 'background 0.15s'
                                    }}
                                    onMouseEnter={(e) => day && (e.currentTarget.style.background = isToday ? '#dbeafe' : '#f9fafb')}
                                    onMouseLeave={(e) => day && (e.currentTarget.style.background = isToday ? '#eff6ff' : 'white')}
                                >
                                    {day && (
                                        <>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                                                <span style={{
                                                    fontSize: '14px',
                                                    fontWeight: isToday ? '700' : '500',
                                                    color: isToday ? '#2563eb' : '#374151'
                                                }}>
                                                    {day}
                                                </span>
                                                {holiday && (
                                                    <div
                                                        title={holiday.name}
                                                        style={{
                                                            width: '8px',
                                                            height: '8px',
                                                            borderRadius: '50%',
                                                            background: holiday.color
                                                        }}
                                                    ></div>
                                                )}
                                            </div>

                                            {holiday && (
                                                <div style={{
                                                    fontSize: '10px',
                                                    fontWeight: '600',
                                                    color: holiday.color,
                                                    marginBottom: '4px',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap'
                                                }}>
                                                    {holiday.name}
                                                </div>
                                            )}

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                {dayPosts.slice(0, 2).map(post => (
                                                    <div
                                                        key={post.id}
                                                        onClick={(e) => { e.stopPropagation(); handleEditPost(post); }}
                                                        style={{
                                                            padding: '4px 6px',
                                                            borderRadius: '4px',
                                                            background: '#f3f4f6',
                                                            fontSize: '11px',
                                                            fontWeight: '500',
                                                            color: '#374151',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        <i
                                                            className={`fa-brands ${platformIcons[post.platform]?.icon}`}
                                                            style={{ color: platformIcons[post.platform]?.color, fontSize: '10px' }}
                                                        ></i>
                                                        {post.title}
                                                    </div>
                                                ))}
                                                {dayPosts.length > 2 && (
                                                    <div style={{ fontSize: '10px', color: '#9ca3af', fontWeight: '500' }}>
                                                        +{dayPosts.length - 2} more
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Post Creation/Edit Modal */}
                {isCreating && (
                    <PostModal
                        post={editingPost}
                        selectedDate={selectedDate}
                        styles={styles}
                        onSave={handleSavePost}
                        onClose={() => { setIsCreating(false); setEditingPost(null); setSelectedDate(null); }}
                        onDelete={editingPost ? () => handleDeletePost(editingPost.id) : null}
                        holiday={selectedDate ? getHolidayForDate(selectedDate, region) : null}
                    />
                )}
            </div>
        </Layout>
    );
}

function PostModal({ post, selectedDate, styles, onSave, onClose, onDelete, holiday }) {
    const [formData, setFormData] = useState({
        title: post?.title || '',
        platform: post?.platform || 'youtube',
        scheduledDate: post?.scheduledDate || selectedDate?.toISOString().split('T')[0] || '',
        scheduledTime: post?.scheduledTime || '12:00',
        status: post?.status || 'draft',
        content: post?.content || '',
        styleId: post?.styleId || '',
        notes: post?.notes || ''
    });

    const [showIdeas, setShowIdeas] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.title || !formData.scheduledDate) {
            alert('Please fill in title and date');
            return;
        }
        onSave(formData);
    };

    const applyStyle = (styleId) => {
        const style = styles.find(s => s.id === styleId);
        if (style) {
            setFormData(prev => ({ ...prev, styleId, content: style.prompt }));
        }
    };

    const contentIdeas = holiday ? getContentIdeas(holiday) : [];

    return (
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
                maxWidth: '600px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'auto'
            }}>
                {/* Modal Header */}
                <div style={{
                    padding: '24px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
                        {post ? 'Edit Post' : 'New Post'}
                    </h3>
                    <button
                        onClick={onClose}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'transparent',
                            color: '#9ca3af',
                            cursor: 'pointer',
                            fontSize: '18px'
                        }}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                {/* Holiday Banner */}
                {holiday && (
                    <div style={{
                        padding: '16px 24px',
                        background: '#fef3c7',
                        borderBottom: '1px solid #fde68a',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#92400e', marginBottom: '4px' }}>
                                📅 {holiday.name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#78350f' }}>
                                {holiday.note || 'Special occasion'}
                            </div>
                        </div>
                        <button
                            onClick={() => setShowIdeas(!showIdeas)}
                            style={{
                                padding: '6px 12px',
                                fontSize: '12px',
                                fontWeight: '600',
                                background: '#fbbf24',
                                color: '#78350f',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            {showIdeas ? 'Hide' : 'Content Ideas'}
                        </button>
                    </div>
                )}

                {/* Content Ideas */}
                {showIdeas && holiday && (
                    <div style={{ padding: '16px 24px', background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#92400e', marginBottom: '8px' }}>
                            💡 Suggested Topics:
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {contentIdeas.map((idea, i) => (
                                <button
                                    key={i}
                                    onClick={() => setFormData(prev => ({ ...prev, title: idea }))}
                                    style={{
                                        padding: '8px 12px',
                                        background: 'white',
                                        border: '1px solid #fde68a',
                                        borderRadius: '6px',
                                        fontSize: '13px',
                                        color: '#78350f',
                                        cursor: 'pointer',
                                        textAlign: 'left'
                                    }}
                                >
                                    • {idea}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {/* Title */}
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Title *
                            </label>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                placeholder="Enter post title..."
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none'
                                }}
                            />
                        </div>

                        {/* Platform */}
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Platform
                            </label>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                {['youtube', 'instagram', 'tiktok'].map(platform => (
                                    <button
                                        key={platform}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, platform }))}
                                        style={{
                                            flex: 1,
                                            padding: '12px',
                                            border: formData.platform === platform ? '2px solid #2563eb' : '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            background: formData.platform === platform ? '#eff6ff' : 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: '4px'
                                        }}
                                    >
                                        <i className={`fa-brands fa-${platform}`} style={{ fontSize: '20px', color: formData.platform === platform ? '#2563eb' : '#6b7280' }}></i>
                                        <span style={{ fontSize: '12px', fontWeight: '500', color: formData.platform === platform ? '#2563eb' : '#6b7280', textTransform: 'capitalize' }}>
                                            {platform}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Date & Time */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Date *
                                </label>
                                <input
                                    type="date"
                                    value={formData.scheduledDate}
                                    onChange={(e) => setFormData(prev => ({ ...prev, scheduledDate: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none'
                                    }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Time
                                </label>
                                <input
                                    type="time"
                                    value={formData.scheduledTime}
                                    onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Status */}
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Status
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    background: 'white'
                                }}
                            >
                                <option value="draft">Draft</option>
                                <option value="scheduled">Scheduled</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        {/* Style */}
                        {styles.length > 0 && (
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                    Apply Style
                                </label>
                                <select
                                    value={formData.styleId}
                                    onChange={(e) => applyStyle(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        fontSize: '14px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '8px',
                                        outline: 'none',
                                        background: 'white'
                                    }}
                                >
                                    <option value="">None</option>
                                    {styles.map(style => (
                                        <option key={style.id} value={style.id}>{style.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Content */}
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Content
                            </label>
                            <textarea
                                value={formData.content}
                                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                                placeholder="Write your content here..."
                                rows={4}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    resize: 'vertical',
                                    fontFamily: 'inherit'
                                }}
                            />
                        </div>

                        {/* Notes */}
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                                Notes
                            </label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                placeholder="Add any notes or reminders..."
                                rows={2}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    fontSize: '14px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    outline: 'none',
                                    resize: 'vertical',
                                    fontFamily: 'inherit'
                                }}
                            />
                        </div>
                    </div>

                    {/* Footer */}
                    <div style={{
                        marginTop: '24px',
                        paddingTop: '20px',
                        borderTop: '1px solid #e5e7eb',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <div>
                            {onDelete && (
                                <button
                                    type="button"
                                    onClick={onDelete}
                                    style={{
                                        padding: '10px 16px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#dc2626',
                                        background: '#fee2e2',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                type="button"
                                onClick={onClose}
                                style={{
                                    padding: '10px 16px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#374151',
                                    background: 'white',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                style={{
                                    padding: '10px 20px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: 'white',
                                    background: '#2563eb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                Save Post
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
