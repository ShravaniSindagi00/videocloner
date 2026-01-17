'use client';

import Badge from '@/components/ui/Badge';
import { extractVideoMeta } from '@/utils/extractVideoMeta';
import { useEffect, useRef, useState } from 'react';
import SceneBreakdownTable from '../SceneBreakdownTable';

export default function BlueprintAccordion({
  videoUrl,
  onComplete,
  autoCollapseOnReady = true,
}) {
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const pollRef = useRef(null);
  const hasStartedRef = useRef(false);
  const hasCompletedRef = useRef(false);

  const normalizeVideoIds = url => {
    let cleaned = url
      .replace('https://youtu.be/', '')
      .replace('https://www.youtube.com/watch?v=', '')
      .replace('https://www.youtube.com/shorts/', '')
      .split('?')[0]
      .split('&')[0];

    return [{ id: cleaned, platform: 'youtube' }];
  };

  const startAnalysis = async () => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    try {
      setStatus('analyzing');
      setLogs(['Initializing analysis…']);
      const res = await fetch('/api/blueprint/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoIds: [
            {
              id: extractVideoMeta(videoUrl)?.url,
              platform: extractVideoMeta(videoUrl)?.platform,
            },
          ],
          niche: '',
          context: {},
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      pollStatus(data.job.id);
    } catch (err) {
      setError(err.message);
      setStatus('failed');
    }
  };

  const pollStatus = jobId => {
    pollRef.current = setInterval(async () => {
      if (hasCompletedRef.current) return;

      try {
        const res = await fetch(`/api/blueprint/status/${jobId}`);
        const data = await res.json();
        if (!data.success) return;

        const { status, progress, logs, result } = data.job;

        setProgress(progress || 0);
        setLogs(logs?.map(l => l.message) || []);

        if (status === 'ready') {
          hasCompletedRef.current = true;
          clearInterval(pollRef.current);

          setResult(result);
          setStatus('ready');

          if (autoCollapseOnReady) {
            setIsExpanded(false); // 👈 only once
          }

          onComplete?.(result);
        }

        if (status === 'failed') {
          hasCompletedRef.current = true;
          clearInterval(pollRef.current);
          setError(data.job.error || 'Analysis failed');
          setStatus('failed');
        }
      } catch (e) {
        console.error('Blueprint polling error', e);
      }
    }, 1500);
  };

  useEffect(() => {
    if (!videoUrl) return;
    startAnalysis();

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [videoUrl]);

  const headerText = () => {
    if (status === 'analyzing') return `Analyzing video… ${progress}%`;
    if (status === 'ready')
      return `Blueprint ready • ${result?.scenes?.length || 0} scenes`;
    if (status === 'failed') return 'Analysis failed';
    return 'Preparing analysis';
  };

  return (
    <div
      style={{
        width: '100%',
        border: '1px solid #e5e7eb',
        borderRadius: 16,
        background: '#fff',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        onClick={() => setIsExpanded(p => !p)}
        style={{
          padding: '16px 20px',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          background: '#f9fafb',
          fontWeight: 600,
        }}
      >
        <span>🧠 {headerText()}</span>
        <span>{isExpanded ? '▾' : '▸'}</span>
      </div>

      {/* Body */}
      {isExpanded && (
        <div style={{ padding: 20 }}>
          {status === 'analyzing' && (
            <>
              <div
                style={{
                  height: 6,
                  background: '#e5e7eb',
                  borderRadius: 4,
                  overflow: 'hidden',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg,#6366f1,#a855f7)',
                    transition: 'width .3s',
                  }}
                />
              </div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>
                {logs[logs.length - 1] || 'Working…'}
              </div>
            </>
          )}

          {status === 'failed' && (
            <div style={{ color: '#b91c1c' }}>{error}</div>
          )}

          {status === 'ready' && result && (
            <>
              <div style={{ marginBottom: 12 }}>
                <strong>{result.sourceVideo?.title}</strong>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <Badge size='sm'>{result.scenes.length} Scenes</Badge>
                  <Badge size='sm'>{result.sourceVideo.duration}s</Badge>
                </div>
              </div>

              <SceneBreakdownTable
                scenes={result.scenes}
                onUpdateScene={() => {}}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
