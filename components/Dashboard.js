'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import TrendingWidget from './TrendingWidget'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

// Quick action cards data
const ACTION_CARDS = [
  {
    id: 'channels',
    icon: 'fa-user-group',
    color: '#3b82f6',
    bgGradient: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    title: 'Track Channels',
    description: 'Learn from their success',
    badge: null,
  },
  {
    id: 'videos',
    icon: 'fa-video',
    color: '#22c55e',
    bgGradient: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    title: 'Discover Videos',
    description: 'Extract viral patterns',
    badge: null,
  },
  {
    id: 'content-studio',
    icon: 'fa-wand-magic-sparkles',
    color: '#f59e0b',
    bgGradient: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
    title: 'AI Content Studio',
    description: 'Generate variations',
    badge: 'AI',
  },
  {
    id: 'template-library',
    icon: 'fa-book',
    color: '#8b5cf6',
    bgGradient: 'linear-gradient(135deg, #faf5ff 0%, #ede9fe 100%)',
    title: 'Templates',
    description: '15 pro templates',
    badge: 'NEW',
  },
  {
    id: 'drafts',
    icon: 'fa-inbox',
    color: '#ec4899',
    bgGradient: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)',
    title: 'Draft Board',
    description: 'Ideas to calendar',
    badge: null,
  },
  {
    id: 'calendar',
    icon: 'fa-calendar-days',
    color: '#06b6d4',
    bgGradient: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)',
    title: 'Calendar',
    description: 'Schedule posts',
    badge: null,
  },
]

export default function Dashboard({
  onNavigate,
  onOpenContentStudio,
  onOpenTemplateLibrary,
}) {
  const router = useRouter()
  const [userName, setUserName] = useState('Creator')
  const [greeting, setGreeting] = useState('Hello')

  useEffect(() => {
    // Set greeting based on time of day
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good morning')
    else if (hour < 18) setGreeting('Good afternoon')
    else setGreeting('Good evening')

    // Fetch user
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const data = await res.json()
          const nameToUse =
            data.user?.first_name ||
            (data.user?.fullname ? data.user.fullname.split(' ')[0] : 'Creator')
          setUserName(nameToUse)
        }
      } catch (error) {
        console.error('Failed to fetch user', error)
      }
    }
    fetchUser()
  }, [])

  const handleCardClick = (cardId) => {
    switch (cardId) {
      case 'content-studio':
        onOpenContentStudio?.()
        break
      case 'template-library':
        onOpenTemplateLibrary?.()
        break
      case 'drafts':
        router.push('/drafts')
        break
      case 'calendar':
        router.push('/calendar')
        break
      default:
        onNavigate?.(cardId)
    }
  }

  return (
    <div
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '40px 24px 100px',
      }}
      className="dashboard-container"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{ marginBottom: '40px' }}
      >
        <h1
          style={{
            fontSize: '32px',
            fontWeight: '700',
            color: '#111827',
            marginBottom: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
          className="dashboard-title"
        >
          {greeting}, {userName}
          <span style={{ fontSize: '28px' }}>👋</span>
        </h1>
        <p
          style={{ color: '#6b7280', fontSize: '16px' }}
          className="dashboard-subtitle"
        >
          What would you like to create today?
        </p>
      </motion.div>

      {/* Quick Actions Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="action-cards-row"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '48px',
        }}
      >
        {ACTION_CARDS.map((card) => (
          <motion.div
            key={card.id}
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleCardClick(card.id)}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px 20px',
              cursor: 'pointer',
              border: '1px solid #e5e7eb',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              position: 'relative',
              overflow: 'hidden',
              transition: 'box-shadow 0.2s, border-color 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.08)'
              e.currentTarget.style.borderColor = '#d1d5db'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.04)'
              e.currentTarget.style.borderColor = '#e5e7eb'
            }}
          >
            {/* Badge */}
            {card.badge && (
              <span
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  background: card.badge === 'AI' ? '#fef3c7' : '#dcfce7',
                  color: card.badge === 'AI' ? '#d97706' : '#16a34a',
                  fontSize: '10px',
                  fontWeight: '700',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  textTransform: 'uppercase',
                }}
              >
                {card.badge}
              </span>
            )}

            {/* Icon */}
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: card.bgGradient,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <i
                className={`fa-solid ${card.icon}`}
                style={{ color: card.color, fontSize: '20px' }}
              />
            </div>

            {/* Text */}
            <h3
              style={{
                fontSize: '15px',
                fontWeight: '600',
                color: '#111827',
                marginBottom: '4px',
              }}
            >
              {card.title}
            </h3>
            <p
              style={{
                fontSize: '13px',
                color: '#9ca3af',
                margin: 0,
              }}
            >
              {card.description}
            </p>
          </motion.div>
        ))}
      </motion.div>

      {/* Trending Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <i
              className="fa-solid fa-fire"
              style={{ color: '#ef4444', fontSize: '18px' }}
            />
            <h2
              style={{
                fontSize: '20px',
                fontWeight: '600',
                color: '#111827',
                margin: 0,
              }}
            >
              Trending Now
            </h2>
          </div>
          <button
            onClick={() => onNavigate?.('trend-radar')}
            style={{
              background: 'none',
              border: 'none',
              color: '#2563eb',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            View all{' '}
            <i
              className="fa-solid fa-arrow-right"
              style={{ fontSize: '12px' }}
            />
          </button>
        </div>

        {/* Trending Widget Container */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
            minHeight: '320px',
          }}
        >
          <TrendingWidget />
        </div>
      </motion.div>
    </div>
  )
}
