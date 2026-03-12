'use client'

import React, { useState } from 'react'
import Badge from '@/components/ui/Badge'

const SCENE_TYPE_COLORS = {
  hook: { bg: '#fdf2f8', color: '#be185d', border: '#fbcfe8' },
  payoff: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  conflict: { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
  content: { bg: '#f3f4f6', color: '#4b5563', border: '#d1d5db' },
  cta: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  context: { bg: '#fefce8', color: '#a16207', border: '#fef08a' },
}

export default function SceneBreakdownTable({ scenes, onUpdateScene }) {
  const [editingId, setEditingId] = useState(null)
  const [showLowConfidenceOnly, setShowLowConfidenceOnly] = useState(false)

  const getConfidenceLevel = (score) => {
    if (score >= 0.8) return 'high'
    if (score >= 0.6) return 'medium'
    return 'low'
  }

  const filteredScenes = showLowConfidenceOnly
    ? scenes.filter((s) => (s.confidence || 0) < 0.8)
    : scenes

  const handleSave = (id, updates) => {
    onUpdateScene(id, { ...updates, userEdited: true })
    setEditingId(null)
  }

  return (
    <div className="blueprint-scene-breakdown">
      {/* Header */}
      <div
        style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb',
          background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: 14,
            }}
          >
            <i className="fa-solid fa-film" />
          </div>
          <div>
            <h3
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: '#111827',
                marginBottom: 2,
              }}
            >
              Scene Breakdown
            </h3>
            <p style={{ fontSize: 11, color: '#6b7280', margin: 0 }}>
              Timeline analysis with retention insights
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Badge variant="warning" size="sm" icon="fa-solid fa-flask">
            MOCK DATA
          </Badge>
          <label
            style={{
              fontSize: 12,
              color: '#6b7280',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={showLowConfidenceOnly}
              onChange={(e) => setShowLowConfidenceOnly(e.target.checked)}
              style={{ width: 14, height: 14, cursor: 'pointer' }}
            />
            Needs Review
            {scenes.some((s) => (s.confidence || 0) < 0.6) && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#ef4444',
                  animation: 'pulse 2s infinite',
                }}
              />
            )}
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="blueprint-scene-table-wrapper">
        <table className="blueprint-scene-table">
          <thead>
            <tr
              style={{
                background: '#f9fafb',
                borderBottom: '2px solid #e5e7eb',
              }}
            >
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  width: 50,
                }}
              >
                #
              </th>
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  width: 80,
                }}
              >
                Time
              </th>
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  width: 120,
                }}
              >
                Type
              </th>
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Description / Script
              </th>
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  width: 280,
                }}
              >
                Why It Works
              </th>
              <th
                style={{
                  padding: '12px 16px',
                  textAlign: 'center',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  width: 100,
                }}
              >
                Confidence
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredScenes.map((scene, idx) => {
              const confidenceLevel = getConfidenceLevel(scene.confidence)
              const isEditing = editingId === scene.sceneNumber
              const typeColor =
                SCENE_TYPE_COLORS[scene.type] || SCENE_TYPE_COLORS.content

              return (
                <SceneRow
                  key={scene.sceneNumber}
                  scene={scene}
                  idx={idx}
                  confidenceLevel={confidenceLevel}
                  typeColor={typeColor}
                  isEditing={isEditing}
                  onEdit={() => setEditingId(scene.sceneNumber)}
                  onSave={handleSave}
                  onCancel={() => setEditingId(null)}
                />
              )
            })}
          </tbody>
        </table>
      </div>

      {filteredScenes.length === 0 && (
        <div
          style={{
            padding: 48,
            textAlign: 'center',
            color: '#9ca3af',
            fontSize: 13,
          }}
        >
          <i
            className="fa-solid fa-check-circle"
            style={{ fontSize: 32, marginBottom: 12, color: '#10b981' }}
          ></i>
          <div style={{ fontWeight: 600 }}>All scenes verified!</div>
          <div style={{ fontSize: 11, marginTop: 4 }}>
            Great work on the review
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  )
}

function SceneRow({
  scene,
  idx,
  confidenceLevel,
  typeColor,
  isEditing,
  onEdit,
  onSave,
  onCancel,
}) {
  const [editValues, setEditValues] = useState({
    type: scene.type,
    description: scene.description || scene.transcript,
    whyItWorks: scene.whyItWorks,
  })

  const SCENE_TYPES = [
    'hook',
    'content',
    'conflict',
    'payoff',
    'cta',
    'context',
  ]

  if (isEditing) {
    return (
      <tr style={{ background: '#faf5ff' }}>
        <td
          style={{
            padding: 16,
            color: '#6b7280',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {scene.sceneNumber}
        </td>
        <td
          style={{
            padding: 16,
            color: '#6b7280',
            fontSize: 11,
            fontFamily: 'monospace',
          }}
        >
          {scene.timestamp}
        </td>
        <td style={{ padding: 16 }}>
          <select
            value={editValues.type}
            onChange={(e) =>
              setEditValues({ ...editValues, type: e.target.value })
            }
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #d1d5db',
              fontSize: 12,
            }}
          >
            {SCENE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.toUpperCase()}
              </option>
            ))}
          </select>
        </td>
        <td style={{ padding: 16 }}>
          <textarea
            value={editValues.description}
            onChange={(e) =>
              setEditValues({ ...editValues, description: e.target.value })
            }
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 6,
              border: '1px solid #d1d5db',
              fontSize: 12,
              fontFamily: 'inherit',
              resize: 'vertical',
              minHeight: 60,
            }}
          />
        </td>
        <td style={{ padding: 16 }}>
          <input
            value={editValues.whyItWorks}
            onChange={(e) =>
              setEditValues({ ...editValues, whyItWorks: e.target.value })
            }
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #d1d5db',
              fontSize: 12,
            }}
          />
        </td>
        <td style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
            <button
              onClick={() => onSave(scene.sceneNumber, editValues)}
              style={{
                padding: '6px 12px',
                background: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Save
            </button>
            <button
              onClick={onCancel}
              style={{
                padding: '6px 12px',
                background: '#e5e7eb',
                color: '#374151',
                border: 'none',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </td>
      </tr>
    )
  }

  const confidenceColor =
    confidenceLevel === 'high'
      ? '#10b981'
      : confidenceLevel === 'medium'
        ? '#f59e0b'
        : '#ef4444'
  const borderLeftColor =
    confidenceLevel === 'high'
      ? '#10b981'
      : confidenceLevel === 'medium'
        ? '#f59e0b'
        : '#ef4444'

  return (
    <tr
      style={{
        borderBottom: '1px solid #f3f4f6',
        borderLeft: `4px solid ${borderLeftColor}`,
        transition: 'all 0.15s',
        cursor: 'default',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = '#f9fafb')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <td
        style={{
          padding: '16px',
          fontWeight: 700,
          color: '#374151',
          fontSize: 14,
        }}
      >
        {scene.sceneNumber}
      </td>
      <td style={{ padding: '16px' }}>
        <div
          style={{
            fontFamily: 'monospace',
            fontSize: 12,
            fontWeight: 600,
            color: '#6366f1',
            background: '#eff6ff',
            padding: '4px 8px',
            borderRadius: 6,
            display: 'inline-block',
          }}
        >
          {scene.timestamp}
        </div>
        <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>
          {scene.durationSeconds}s
        </div>
      </td>
      <td style={{ padding: '16px' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '6px 12px',
            borderRadius: 8,
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            background: typeColor.bg,
            color: typeColor.color,
            border: `1px solid ${typeColor.border}`,
          }}
        >
          {scene.type}
        </span>
      </td>
      <td style={{ padding: '16px' }}>
        <div
          style={{
            fontSize: 13,
            color: '#111827',
            fontWeight: 500,
            marginBottom: 6,
            lineHeight: 1.5,
          }}
        >
          {scene.description || (
            <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>
              No description
            </span>
          )}
        </div>
        <div
          style={{
            fontSize: 11,
            color: '#6b7280',
            fontStyle: 'italic',
            background: '#f9fafb',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: '2px solid #e5e7eb',
          }}
        >
          &quot;{scene.transcript}&quot;
        </div>
      </td>
      <td style={{ padding: '16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'start',
            gap: 8,
            padding: 12,
            background: '#eff6ff',
            borderRadius: 8,
            border: '1px solid #bfdbfe',
          }}
        >
          <i
            className="fa-solid fa-lightbulb"
            style={{ color: '#2563eb', fontSize: 12, marginTop: 2 }}
          ></i>
          <span style={{ fontSize: 11, color: '#1e40af', lineHeight: 1.6 }}>
            {scene.whyItWorks || (
              <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                Standard delivery pattern
              </span>
            )}
          </span>
        </div>
        {scene.metrics?.peakRetention > 0.9 && (
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 10,
              color: '#059669',
              fontWeight: 600,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#10b981',
                animation: 'pulse 2s infinite',
              }}
            />
            High Retention Spike
          </div>
        )}
      </td>
      <td style={{ padding: '16px' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <i
              className={`fa-solid ${confidenceLevel === 'high' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
              style={{ color: confidenceColor, fontSize: 16 }}
            ></i>
            <span
              style={{ fontSize: 13, fontWeight: 700, color: confidenceColor }}
            >
              {Math.round(scene.confidence * 100)}%
            </span>
          </div>
          <button
            onClick={onEdit}
            style={{
              padding: '4px 10px',
              background: 'transparent',
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              color: '#6b7280',
              fontSize: 10,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f3f4f6'
              e.currentTarget.style.borderColor = '#9ca3af'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.borderColor = '#e5e7eb'
            }}
          >
            <i className="fa-solid fa-pen-to-square"></i>
            Edit
          </button>
        </div>
      </td>
    </tr>
  )
}
