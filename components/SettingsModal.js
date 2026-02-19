'use client'

import { useState, useEffect } from 'react'
import posthog from 'posthog-js'
import { toast } from 'sonner'

export default function SettingsModal({ isOpen, onClose, settings, onSave }) {
  const [viralThreshold, setViralThreshold] = useState(settings.viralThreshold)
  const [viralMinViews, setViralMinViews] = useState(settings.viralMinViews)

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSave = () => {
    if (viralThreshold < 1.0 || viralThreshold > 10.0) {
      toast.warning('Viral threshold must be between 1.0 and 10.0')
      return
    }

    // Track settings updated event
    posthog.capture('settings_updated', {
      viral_threshold: viralThreshold,
      viral_min_views: viralMinViews,
      threshold_changed: viralThreshold !== settings.viralThreshold,
      min_views_changed: viralMinViews !== settings.viralMinViews,
    })

    onSave({ viralThreshold, viralMinViews })
    toast.success('Settings updated. Analytics have been recalculated.')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Viral Threshold (multiplier)</label>
            <input
              type="number"
              min="1"
              max="10"
              step="0.1"
              value={viralThreshold}
              onChange={(e) => setViralThreshold(parseFloat(e.target.value))}
            />
            <small>
              Videos with views above this multiplier of median are considered
              viral
            </small>
          </div>
          <div className="form-group">
            <label>Minimum Views for Viral</label>
            <input
              type="number"
              min="0"
              value={viralMinViews}
              onChange={(e) => setViralMinViews(parseInt(e.target.value))}
            />
            <small>
              Minimum view count required for a video to be considered viral
            </small>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
