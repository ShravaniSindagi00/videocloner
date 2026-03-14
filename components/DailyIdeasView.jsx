'use client'

import { useState, useEffect } from 'react'
import DailyIdeaCard from './DailyIdeaCard'
import { toast } from 'sonner'
import { saveIdea } from '@/lib/idea-inbox'
import { useKeywordAnalyzer } from '@/hooks/useKeywordAnalyzer'
import ResearchResults from './keywords/ResearchResults'
import NicheOnboarding from './NicheOnboarding'
import { UserProfile } from '@/lib/user-profile'

export default function DailyIdeasView({ videos, creators }) {
  const [ideas, setIdeas] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const { analyze, loading: searchLoading } = useKeywordAnalyzer()

  const [loadingIdeas, setLoadingIdeas] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [userProfile, setUserProfile] = useState(null)
  const [userTier, setUserTier] = useState('new')

  // Check if onboarding needed on mount
  useEffect(() => {
    // If user has videos or creators (watchlist), skip onboarding even if no profile
    const hasData =
      (videos && videos.length > 0) || (creators && creators.length > 0)

    if (hasData) {
      // User has data - determine tier and generate ideas
      const tier = UserProfile.getUserTier(
        videos && videos.length > 0,
        creators && creators.length > 0,
      )
      setUserTier(tier)

      // Get or create a profile based on their data
      let profile = UserProfile.get()
      if (!profile) {
        // Auto-create profile for signed-in users
        profile = {
          niche: 'auto',
          nicheLabel: 'Based on your channel',
          interests: [],
          autoDetected: true,
        }
        UserProfile.set(profile)
      }
      setUserProfile(profile)

      generateSmartIdeas(profile, tier)
    } else if (UserProfile.needsOnboarding()) {
      // No data and no profile - show onboarding
      setShowOnboarding(true)
    } else {
      // Has profile but no data - use profile for Tier C
      const profile = UserProfile.get()
      setUserProfile(profile)
      setUserTier('new')
      generateSmartIdeas(profile, 'new')
    }
  }, [videos, creators])

  // Trending topics (can be enhanced with real API later)
  const trendingTopics = [
    'AI Tools',
    'Productivity',
    'Side Hustles',
    '2026 Trends',
  ]

  const handleOnboardingComplete = () => {
    setShowOnboarding(false)
    const profile = UserProfile.get()
    setUserProfile(profile)

    const tier = UserProfile.getUserTier(
      videos && videos.length > 0,
      creators && creators.length > 0,
    )
    setUserTier(tier)

    generateSmartIdeas(profile, tier)
  }

  const generateSmartIdeas = async (profile, tier) => {
    if (!profile) return

    setLoadingIdeas(true)
    try {
      // Build context based on tier
      let pastPerformers = []
      let competitorOutliers = []

      if (tier === 'established' && videos && videos.length > 0) {
        // Get user's top performing videos
        pastPerformers = videos
          .sort((a, b) => (b.views || 0) - (a.views || 0))
          .slice(0, 5)
          .map((v) => ({
            title: v.title,
            views: v.views || 0,
          }))
      } else if (tier === 'watchlist' && videos && videos.length > 0) {
        // Get competitor outliers
        competitorOutliers = videos
          .filter((v) => v.metrics && parseFloat(v.metrics.multiplier) > 1.5)
          .sort(
            (a, b) =>
              parseFloat(b.metrics.multiplier) -
              parseFloat(a.metrics.multiplier),
          )
          .slice(0, 5)
          .map((v) => ({
            title: v.title,
            creator:
              creators?.find((c) => c.id === v.creatorId)?.name || 'Competitor',
          }))
      }

      // Import and call smart generator
      const { generateSmartIdeas: generateIdeas } =
        await import('@/lib/content-idea-generator')

      const response = await generateIdeas({
        tier,
        niche: profile.niche,
        nicheLabel: profile.nicheLabel || profile.niche,
        interests: profile.interests || [],
        pastPerformers,
        competitorOutliers,
        trendingTopics,
      })

      if (response.success && response.ideas) {
        setIdeas(
          response.ideas.map((idea, idx) => ({
            id: idea.id || `smart-${idx}`,
            title: idea.title,
            description: idea.description,
            source: idea.source || 'AI Generated',
            type: idea.type,
            originalVideoId: null,
          })),
        )
      }
    } catch (e) {
      console.error('Failed to generate smart ideas:', e)
    } finally {
      setLoadingIdeas(false)
    }
  }

  const handleSave = (idea) => {
    // Prepare content for Idea Inbox
    const content = `${idea.title}\n\n${idea.description}`

    // Save to persistent storage
    saveIdea({
      content: content,
      platform: 'youtube', // These are YouTube ideas
      category: 'Daily Ideas',
    })

    setIdeas(ideas.filter((i) => i.id !== idea.id))

    // Visual feedback
    toast.success(`Saved to Drafts!`, {
      description: `You can find this in the "Drafts" section.`
    })
  }

  const handleDismiss = (idea) => {
    setIdeas(ideas.filter((i) => i.id !== idea.id))
  }

  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) return
    const data = await analyze(searchQuery)
    if (data) setSearchResults(data)
  }

  return (
    <>
      {/* Niche Onboarding Modal */}
      {showOnboarding && (
        <NicheOnboarding onComplete={handleOnboardingComplete} />
      )}

      <div className="daily-ideas-container">
        {/* User Context Badge */}
        {userProfile && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginBottom: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 16px',
                background: '#f1f5f9',
                borderRadius: '99px',
                fontSize: '13px',
                color: '#475569',
              }}
            >
              <span>
                Niche:{' '}
                <strong>{userProfile.nicheLabel || userProfile.niche}</strong>
              </span>
              <span style={{ color: '#cbd5e1' }}>|</span>
              <span>
                Mode:{' '}
                <strong
                  style={{
                    color:
                      userTier === 'established'
                        ? '#16a34a'
                        : userTier === 'watchlist'
                          ? '#2563eb'
                          : '#9333ea',
                  }}
                >
                  {userTier === 'established'
                    ? '📊 Your Data'
                    : userTier === 'watchlist'
                      ? '👀 Competitor'
                      : '✨ Niche Trends'}
                </strong>
              </span>
              <button
                onClick={() => {
                  UserProfile.clear()
                  setShowOnboarding(true)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
                title="Change niche"
              >
                <i className="fa-solid fa-pen"></i>
              </button>
            </div>
          </div>
        )}

        {/* Top Section: Prominent Search */}
        <div style={{ marginBottom: '64px', textAlign: 'center' }}>
          <h1
            style={{
              fontSize: '36px',
              fontWeight: '800',
              color: '#111827',
              marginBottom: '16px',
              letterSpacing: '-0.025em',
            }}
          >
            Idea Research
          </h1>
          <p
            style={{ color: '#6b7280', fontSize: '18px', marginBottom: '32px' }}
          >
            Uncover viral opportunities and high-velocity outliers in seconds.
          </p>
          <form onSubmit={handleSearch} className="idea-search-form">
            <div
              style={{
                position: 'absolute',
                left: '24px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                fontSize: '20px',
              }}
            >
              <i className="fa-solid fa-wand-magic-sparkles"></i>
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Describe your video idea or enter a keyword..."
              style={{
                width: '100%',
                padding: '20px 24px 20px 64px',
                background: 'white',
                color: '#111827',
                borderRadius: '24px',
                border: '1px solid #e5e7eb',
                fontSize: '18px',
                fontWeight: '500',
                outline: 'none',
                boxShadow:
                  '0 20px 25px -5px rgba(0,0,0,0.05), 0 10px 10px -5px rgba(0,0,0,0.04)',
                transition: 'all 0.2s',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSearchResults(null)
                }}
                style={{
                  position: 'absolute',
                  right: '110px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                <i className="fa-solid fa-circle-xmark"></i>
              </button>
            )}
            <button
              type="submit"
              disabled={searchLoading}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '16px',
                fontWeight: '700',
                fontSize: '15px',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {searchLoading ? 'Analyzing...' : 'Search'}
            </button>
          </form>
        </div>

        {searchResults ? (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '32px',
              }}
            >
              <button
                onClick={() => setSearchResults(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '12px',
                  color: '#4b5563',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                <i
                  className="fa-solid fa-arrow-left"
                  style={{ marginRight: '8px' }}
                ></i>{' '}
                Back to Daily Ideas
              </button>
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '800',
                  color: '#111827',
                }}
              >
                Results for: {searchResults.keyword}
              </h2>
            </div>
            <ResearchResults data={searchResults} loading={searchLoading} />
          </div>
        ) : (
          <>
            {/* Middle Section: Daily Ideas */}
            <div style={{ marginBottom: '32px' }}>
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '800',
                  color: '#111827',
                  marginBottom: '8px',
                }}
              >
                Daily Ideas
              </h2>
              <p style={{ color: '#6b7280', fontSize: '14px' }}>
                Fresh opportunities based on your competitor&apos;s latest winners.
              </p>
            </div>

            {ideas.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                {ideas.slice(0, 3).map((idea) => (
                  <DailyIdeaCard
                    key={idea.id}
                    idea={idea}
                    onSave={handleSave}
                    onDismiss={handleDismiss}
                  />
                ))}
              </div>
            ) : (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px',
                  background: '#f9fafb',
                  borderRadius: '24px',
                  border: '1px solid #f1f5f9',
                }}
              >
                <i
                  className="fa-solid fa-lightbulb"
                  style={{
                    fontSize: '32px',
                    color: '#9ca3af',
                    marginBottom: '16px',
                  }}
                ></i>
                <h3
                  style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    color: '#374151',
                  }}
                >
                  No daily ideas yet
                </h3>
                <p style={{ color: '#6b7280' }}>
                  Add more channels to get personalized daily suggestions.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
