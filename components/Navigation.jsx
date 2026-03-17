'use client'

import { Suspense, useState, useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Storage } from '@/lib/storage'
import { apiUtil } from '@/lib/api/apiUtil'

const DASHBOARD_VIEWS = [
  'dashboard',
  'trend-radar',
  'videos',
  'outliers',
  'channels',
  'daily-ideas',
  'keywords',
  'audit',
  'optimize',
  'audience-insights',
]

const SHOW_CHANNELS_NAV = process.env.NEXT_PUBLIC_SHOW_CHANNELS_NAV === 'true'
const SHOW_KEYWORDS_NAV = process.env.NEXT_PUBLIC_SHOW_KEYWORDS_NAV === 'true'
const SHOW_AUDIT_NAV = process.env.NEXT_PUBLIC_SHOW_AUDIT_NAV === 'true'
const SHOW_MORE_TOOLS_NAV = process.env.NEXT_PUBLIC_SHOW_MORE_TOOLS_NAV === 'true'
const SHOW_MY_SOCIAL_NAV = process.env.NEXT_PUBLIC_SHOW_MY_SOCIAL_NAV === 'true'

// Navigation item configuration - ALL items now have colors for consistency
const CORE_NAV_ITEMS = [
  { id: 'dashboard', icon: 'fa-house', label: 'Home', color: '#6366f1' },
  SHOW_CHANNELS_NAV
    ? {
      id: 'channels',
      icon: 'fa-user-group',
      label: 'Channels',
      color: '#3b82f6',
    }
    : null,
  { id: 'videos', icon: 'fa-video', label: 'Videos', color: '#22c55e' },
  {
    id: 'watchlist',
    icon: 'fa-binoculars',
    label: 'Watchlist',
    color: '#f59e0b',
  },
  { id: 'chat', icon: 'fa-clapperboard', label: 'Content Studio', color: '#6366f1' },
  { id: 'scripts', icon: 'fa-file-lines', label: 'Scripts', color: '#6366f1' },
  SHOW_KEYWORDS_NAV
    ? { id: 'keywords', icon: 'fa-key', label: 'Keywords', color: '#8b5cf6' }
    : null,
].filter(Boolean)

// Channel Audit with nested Optimize
const AUDIT_SECTION = {
  parent: {
    id: 'audit',
    icon: 'fa-clipboard-check',
    label: 'Channel Audit',
    color: '#3b82f6',
  },
  children: [
    {
      id: 'audience-insights',
      icon: 'fa-users-viewfinder',
      label: 'Audience Insights',
      color: '#10b981',
    },
    {
      id: 'optimize',
      icon: 'fa-wand-magic-sparkles',
      label: 'Optimize',
      color: '#db2777',
    },
  ],
}

const MORE_TOOLS_ITEMS = [
  {
    id: 'outliers',
    icon: 'fa-chart-line',
    label: 'Outliers',
    color: '#ef4444',
  },
  {
    id: 'trend-radar',
    icon: 'fa-tower-broadcast',
    label: 'Trend Radar',
    color: '#06b6d4',
  },
  {
    id: 'daily-ideas',
    icon: 'fa-lightbulb',
    label: 'Daily Ideas',
    color: '#eab308',
  },
  {
    id: 'predict',
    icon: 'fa-wand-sparkles',
    label: 'Predict',
    color: '#8b5cf6',
  },
  {
    id: 'blueprint-studio',
    icon: 'fa-wand-magic-sparkles',
    label: 'Blueprint Studio',
    color: '#a855f7',
  },
  { id: 'drafts', icon: 'fa-inbox', label: 'Drafts', color: '#f97316' },
  {
    id: 'calendar',
    icon: 'fa-calendar-days',
    label: 'Calendar',
    color: '#14b8a6',
  },
  { id: 'feeds', icon: 'fa-rss', label: 'RSS Feeds', color: '#f59e0b' },
  {
    id: 'transcripts',
    icon: 'fa-microphone-lines',
    label: 'Transcriber Lab',
    color: '#6366f1',
  },
  {
    id: 'caption-generator',
    icon: 'fa-closed-captioning',
    label: 'Caption Generator',
    color: '#3b82f6',
  },
  { id: 'brand-kit', icon: 'fa-palette', label: 'Brand Kit', color: '#ec4899' },
]

const MORE_TOOLS_VISIBLE_ITEMS = MORE_TOOLS_ITEMS.filter(
  (item) => item.id === 'scripts' || item.id === 'caption-generator' || SHOW_MORE_TOOLS_NAV
)

const PROFILE_ITEMS = [
  SHOW_MY_SOCIAL_NAV
    ? { id: 'my-social', icon: 'fa-link', label: 'My Social', color: '#3b82f6' }
    : null,
  { id: 'my-style', icon: 'fa-pen-nib', label: 'My Style', color: '#8b5cf6' },
  { id: 'referrals', icon: 'fa-gift', label: 'Referrals', color: '#f59e0b' },
  { id: 'billing', icon: 'fa-credit-card', label: 'Billing', color: '#eab308' },
].filter(Boolean)

function NavItem({ item, nested = false, isActive, isCollapsed, onNavigate }) {
  return (
    <motion.button
      className={`nav-item ${isActive(item.id) ? 'active' : ''} ${nested ? 'nav-item-nested' : ''}`}
      onClick={() => onNavigate(item.id)}
      title={isCollapsed ? item.label : ''}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
    >
      <motion.i
        className={`fa-solid ${item.icon} nav-icon`}
        whileHover={{ scale: 1.15, rotate: 5 }}
        transition={{ duration: 0.2 }}
      />
      <span>{item.label}</span>
    </motion.button>
  )
}

function AccordionTrigger({ label, icon, isOpen, onClick }) {
  return (
    <motion.button
      className={`nav-item nav-accordion-trigger ${isOpen ? 'open' : ''}`}
      onClick={onClick}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
    >
      <motion.i
        className={`fa-solid ${icon} nav-icon`}
        whileHover={{ scale: 1.15 }}
        transition={{ duration: 0.2 }}
      />
      <span>{label}</span>
      <motion.i
        className="fa-solid fa-chevron-down nav-accordion-icon"
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.2 }}
      />
    </motion.button>
  )
}

function NavigationContent({
  currentView,
  onNavigate,
  onOpenSettings,
  isCollapsed,
  onToggle,
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeView = searchParams?.get('view') || null

  const [moreToolsOpen, setMoreToolsOpen] = useState(() =>
    Storage.get('nav_more_tools_open', false),
  )
  const [auditOpen, setAuditOpen] = useState(() =>
    Storage.get('nav_audit_open', false),
  )
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  useEffect(() => {
    Storage.set('nav_more_tools_open', moreToolsOpen)
  }, [moreToolsOpen])
  useEffect(() => {
    Storage.set('nav_audit_open', auditOpen)
  }, [auditOpen])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileOpen])

  const handleNavigation = (view) => {
    // Close mobile sidebar immediately when navigation item is clicked
    setIsMobileOpen(false)

    if (DASHBOARD_VIEWS.includes(view)) {
      if (pathname !== '/') {
        router.push(`/?view=${view}`)
      } else {
        onNavigate?.(view)
      }
      return
    }

    const routes = {
      chat: '/content-studio/new',
      videos: '/video',
      scripts: '/scripts',
      watchlist: '/watchlist',
      'my-social': '/my-social',
      'my-style': '/my-style',
      referrals: '/referrals',
      calendar: '/calendar',
      predict: '/predict',
      drafts: '/drafts',
      feeds: '/feeds',
      'brand-kit': '/brand-kit',
      'blueprint-studio': '/blueprint-studio',
      transcripts: '/transcripts',
      'caption-generator': '/caption-generator',
      billing: '/billing',
    }

    if (routes[view]) {
      router.push(routes[view])
      return
    }

    onNavigate?.(view)
  }

  const isActive = (view) => {
    if (pathname === '/') {
      return currentView === view
    }

    const routeMap = {
      'new-chat': '/new-chat',
      videos: '/video',
      channels: '/channels',
      scripts: '/scripts',
      watchlist: '/watchlist',
      'my-social': '/my-social',
      'my-style': '/my-style',
      referrals: '/referrals',
      calendar: '/calendar',
      predict: '/predict',
      drafts: '/drafts',
      feeds: '/feeds',
      'brand-kit': '/brand-kit',
      'blueprint-studio': '/blueprint-studio',
      transcripts: '/transcripts',
      'caption-generator': '/caption-generator',
      billing: '/billing',
    }

    // Special handling for audience-insights which is a query param on home
    if (view === 'audience-insights') {
      return (
        activeView === 'audience-insights' ||
        currentView === 'audience-insights'
      )
    }

    // Special handling for audit if url has view=audit
    if (view === 'audit') {
      return activeView === 'audit' || currentView === 'audit'
    }

    return (
      pathname === routeMap[view] ||
      (routeMap[view] && pathname.startsWith(routeMap[view] + '/'))
    )
  }

  return (
    <>
      {/* Mobile Hamburger Button */}
      <button
        className="mobile-hamburger"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        aria-label="Toggle menu"
        style={{
          display: 'none',
          position: 'fixed',
          top: '16px',
          left: '16px',
          zIndex: 1001,
          width: '44px',
          height: '44px',
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          cursor: 'pointer',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          transition: 'all 0.2s',
        }}
      >
        <i
          className={`fa-solid ${isMobileOpen ? 'fa-times' : 'fa-bars'}`}
          style={{ fontSize: '18px', color: '#111827' }}
        />
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setIsMobileOpen(false)}
          style={{
            display: 'none',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 999,
            animation: 'fadeIn 0.2s ease',
          }}
        />
      )}

      <nav
        className={`sidebar-nav ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
      >
        {/* Header */}
        <div className="nav-header">
          <div className="nav-brand">
            <img
              src="/logos/1x/Asset 2.png"
              srcSet="/logos/1x/Asset 2.png 1x, /logos/2x/Asset 2@2x.png 2x, /logos/3x/Asset 2@3x.png 3x"
              alt="Emulaince"
              className="nav-logo-text nav-logo nav-logo-image"
            />
          </div>
          <button
            className="nav-toggle-btn"
            onClick={onToggle}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <i className="fa-solid fa-chevron-left" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="nav-items">
          {/* Core Items */}
          {CORE_NAV_ITEMS.map((item) => (
            <NavItem
              key={item.id}
              item={item}
              isActive={isActive}
              isCollapsed={isCollapsed}
              onNavigate={handleNavigation}
            />
          ))}

          {/* Channel Audit with nested Optimize */}
          {SHOW_AUDIT_NAV && (
            <>
              <AccordionTrigger
                label={AUDIT_SECTION.parent.label}
                icon={AUDIT_SECTION.parent.icon}
                isOpen={auditOpen}
                onClick={() => {
                  if (!auditOpen) {
                    handleNavigation('audit') // Navigate to audit when opening
                  }
                  setAuditOpen(!auditOpen)
                }}
              />
              <AnimatePresence>
                {auditOpen && (
                  <motion.div
                    className="nav-accordion-content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeInOut' }}
                  >
                    {AUDIT_SECTION.children.map((item) => (
                      <NavItem
                        key={item.id}
                        item={item}
                        nested
                        isActive={isActive}
                        isCollapsed={isCollapsed}
                        onNavigate={handleNavigation}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          {/* Divider */}
          <div className="nav-divider" />

          {/* More Tools Accordion */}
          <AccordionTrigger
            label="More Tools"
            icon="fa-toolbox"
            isOpen={moreToolsOpen}
            onClick={() => setMoreToolsOpen(!moreToolsOpen)}
          />
          <AnimatePresence>
            {moreToolsOpen && (
              <motion.div
                className="nav-accordion-content"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              >
                {MORE_TOOLS_VISIBLE_ITEMS.map((item) => (
                  <NavItem
                    key={item.id}
                    item={item}
                    nested
                    isActive={isActive}
                    isCollapsed={isCollapsed}
                    onNavigate={handleNavigation}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="nav-divider" />

          {/* Profile Items */}
          {PROFILE_ITEMS.map((item) => (
            <NavItem
              key={item.id}
              item={item}
              isActive={isActive}
              isCollapsed={isCollapsed}
              onNavigate={handleNavigation}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="nav-footer">
          <motion.button
            className="nav-item"
            onClick={async () => {
              try {
                await apiUtil.post('/api/auth/logout')
                router.push('/sign-in')
              } catch (err) {
                console.error('Logout failed', err)
              }
            }}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
          >
            <i
              className="fa-solid fa-right-from-bracket nav-icon"
            />
            <span>Log Out</span>
          </motion.button>
          <motion.button
            className="nav-item"
            onClick={onOpenSettings}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
          >
            <i className="fa-solid fa-gear nav-icon" />
            <span>Settings</span>
          </motion.button>
        </div>
      </nav>
    </>
  )
}

export default function Navigation(props) {
  return (
    <Suspense fallback={<NavigationSkeleton {...props} />}>
      <NavigationContent {...props} />
    </Suspense>
  )
}

function NavigationSkeleton({ isCollapsed, onToggle, onOpenSettings }) {
  return (
    <nav className={`sidebar-nav ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="nav-header">
        <div className="nav-brand">
          <img
            src="/logos/1x/Asset 2.png"
            srcSet="/logos/1x/Asset 2.png 1x, /logos/2x/Asset 2@2x.png 2x, /logos/3x/Asset 2@3x.png 3x"
            alt="Emulaince"
            className="nav-logo-text nav-logo nav-logo-image"
          />
        </div>
        <button className="nav-toggle-btn" onClick={onToggle}>
          <i className="fa-solid fa-chevron-left" />
        </button>
      </div>
      <div className="nav-items">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="nav-item-skeleton" />
        ))}
      </div>
      <div className="nav-footer">
        <button className="nav-item" onClick={onOpenSettings}>
          <i className="fa-solid fa-gear" />
          <span>Settings</span>
        </button>
      </div>
    </nav>
  )
}
