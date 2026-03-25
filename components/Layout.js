'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Navigation from './Navigation'
import SettingsModal from './SettingsModal'
import IdeaInbox from './IdeaInbox'
import ContentIdeaWidget from './ContentIdeaWidget'
import { OnboardingWizard, useOnboarding } from './onboarding'
import FreeTrialModal from './FreeTrialModal'
import useSubscription from '@/hooks/useSubscription'
import useAuth from '@/hooks/useAuth'
import { apiUtil } from '@/lib/api/apiUtil'

const SHOW_IDEA_INBOX = false
const SHOW_CONTENT_IDEAS = false

export default function Layout({ children, currentView, onNavigate }) {
  const { shouldShow: showOnboarding, resetOnboarding } = useOnboarding()
  const { user } = useAuth()
  const { isAccessBlocked } = useSubscription()
  const pathname = usePathname()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  // Only evaluate gate after client hydration to avoid SSR mismatch
  const [modalStep, setModalStep] = useState(() =>
    typeof window !== 'undefined' ? (sessionStorage.getItem('expired_modal_step') || 'feed') : 'feed'
  )
  const updateModalStep = (step) => {
    sessionStorage.setItem('expired_modal_step', step)
    setModalStep(step)
  }
  const showExpiredGate = mounted && isAccessBlocked

  useEffect(() => {
    if (mounted && isAccessBlocked && pathname !== '/billing') {
      router.replace('/billing')
    }
    if (mounted && !isAccessBlocked) {
      sessionStorage.removeItem('expired_modal_step')
    }
  }, [mounted, isAccessBlocked, pathname, router])

  const handleSubscribe = async (planName, price) => {
    const { url } = await apiUtil.post('/api/checkout', { planName, price })
    if (url) window.location.href = url
  }
  // Use lazy initializer to read from localStorage
  const [settings, setSettings] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sa_settings')
      if (saved) {
        try {
          return JSON.parse(saved)
        } catch (e) {
          console.error('Error parsing settings:', e)
        }
      }
    }
    return { viralThreshold: 3.0, viralMinViews: 2000 }
  })
  const [showSettings, setShowSettings] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [showIdeaInbox, setShowIdeaInbox] = useState(true) // Always available, starts minimized
  const [isMobile, setIsMobile] = useState(false)

  // Check screen size for responsive behavior
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      // On mobile, always collapse sidebar by default
      if (mobile) {
        setIsCollapsed(true)
      }
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const saveSettings = (newSettings) => {
    setSettings(newSettings)
    if (typeof window !== 'undefined') {
      localStorage.setItem('sa_settings', JSON.stringify(newSettings))
    }
    setShowSettings(false)
  }

  return (
    <div className="app-container" suppressHydrationWarning>
      <Navigation
        currentView={currentView}
        onNavigate={onNavigate}
        onOpenSettings={() => setShowSettings(true)}
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed(!isCollapsed)}
      />
      <div className={`main-content ${isCollapsed ? 'collapsed' : ''}`}>
        {children}
      </div>

      {SHOW_IDEA_INBOX && (
        <IdeaInbox
          isOpen={showIdeaInbox}
          onToggle={() => setShowIdeaInbox(!showIdeaInbox)}
        />
      )}
      {SHOW_CONTENT_IDEAS && <ContentIdeaWidget niche="social media" />}

      {/* Onboarding for first-time users */}
      {showOnboarding && (
        <OnboardingWizard
          onComplete={() => console.log('Onboarding complete!')}
          onSkip={() => console.log('Onboarding skipped')}
        />
      )}

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onSave={saveSettings}
      />

      {showExpiredGate && (
        <FreeTrialModal
          variant="expired"
          userId={user?.id}
          userNiche={user?.niche || 'general'}
          onStartTrial={handleSubscribe}
          step={modalStep}
          onStepChange={updateModalStep}
        />
      )}
    </div>
  )
}
