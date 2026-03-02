'use client'

import { useState, useEffect } from 'react'
import Navigation from './Navigation'
import SettingsModal from './SettingsModal'
import IdeaInbox from './IdeaInbox'
import ContentIdeaWidget from './ContentIdeaWidget'
import { OnboardingWizard, useOnboarding } from './onboarding'

const SHOW_IDEA_INBOX = false
const SHOW_CONTENT_IDEAS = false

export default function Layout({ children, currentView, onNavigate }) {
  const { shouldShow: showOnboarding, resetOnboarding } = useOnboarding()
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
    <div className="app-container">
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
    </div>
  )
}
