'use client';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useState } from 'react';
import BlueprintWizard from './BlueprintWizard';
import SceneBreakdownTable from './SceneBreakdownTable';

export default function BlueprintStudio({
  initialVideoUrl = '',
  initialNiche = '',
  onAnalysisComplete,
}) {
  // Mode: 'wizard' or 'manual'
  const [mode, setMode] = useState(initialVideoUrl ? 'manual' : 'wizard');

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    videoUrl: initialVideoUrl,
    niche: initialNiche,
    audience: '',
  });
  const [jobId, setJobId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [scriptTopic, setScriptTopic] = useState('');
  const [generatedScript, setGeneratedScript] = useState(null);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);

  // Handle video selection from wizard
  const handleWizardVideoSelect = (videoUrl, niche) => {
    setFormData({
      videoUrl,
      niche: niche || formData.niche,
      audience: formData.audience,
    });
    setMode('manual');
  };

  const startAnalysis = async () => {
    if (!formData.videoUrl) return;
    setStep(2);
    setError(null);
    setLogs(['Initializing...']);

    try {
      const videoIds = formData.videoUrl.split(',').map(s => {
        let url = s.trim();

        // Detection helper
        const isTiktok = url.includes('tiktok.com');
        const isInstagram = url.includes('instagram.com');
        const isYoutube =
          url.includes('youtube.com') || url.includes('youtu.be');

        if (isYoutube) {
          url = url
            .replace('https://youtu.be/', '')
            .replace('http://youtu.be/', '')
            .replace('https://www.youtube.com/watch?v=', '')
            .replace('http://www.youtube.com/watch?v=', '')
            .replace('https://www.youtube.com/shorts/', '')
            .replace('http://www.youtube.com/shorts/', '')
            .replace('https://youtube.com/shorts/', '')
            .replace('https://youtube.com/watch?v=', '');
          url = url.split('?')[0].split('&')[0];
          return { id: url, platform: 'youtube' };
        }

        if (isTiktok) {
          // Extract TikTok video ID or pass full URL if needed
          // Usually: https://www.tiktok.com/@user/video/123456789
          return { id: url, platform: 'tiktok' };
        }

        if (isInstagram) {
          // Extract Instagram ID or pass full URL
          // Usually: https://www.instagram.com/reels/ABCD/
          return { id: url, platform: 'instagram' };
        }

        return { id: url, platform: 'youtube' }; // Fallback
      });

      const res = await fetch('/api/blueprint/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoIds: videoIds, // Send normalized objects (fixed key mismatch)
          niche: formData.niche,
          context: { audience: formData.audience },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setJobId(data.job.id);
        pollStatus(data.job.id);
      } else {
        setError(data.error);
        setStep(1);
      }
    } catch (e) {
      setError(e.message);
      setStep(1);
    }
  };

  const pollStatus = async id => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/blueprint/status/${id}`);
        const data = await res.json();
        if (data.success) {
          const {
            status,
            progress,
            logs: newLogs,
            result: jobResult,
          } = data.job;
          setProgress(progress);
          setLogs(newLogs.map(l => l.message));
          if (status === 'ready') {
            clearInterval(interval);
            setResult(jobResult);
            setStep(3);

            onAnalysisComplete?.(jobResult);
          } else if (status === 'failed') {
            clearInterval(interval);
            setError(data.job.error || 'Job failed');
            setStep(1);
          }
        }
      } catch (e) {
        console.error('Polling error', e);
      }
    }, 1500);
  };

  const generateScript = async () => {
    setIsGeneratingScript(true);
    try {
      const res = await fetch('/api/script/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blueprint: result,
          topic: scriptTopic || 'Same Topic',
          niche: formData.niche,
          audience: formData.audience,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedScript(data.script);
        setStep(4);
      }
    } catch (e) {
      console.error(e);
      setError('Failed to generate script');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleSceneUpdate = (sceneNum, updates) => {
    if (!result) return;
    const newScenes = result.scenes.map(s =>
      s.sceneNumber === sceneNum ? { ...s, ...updates } : s
    );
    setResult({ ...result, scenes: newScenes });
  };

  return (
    <div
      className='view-container'
      style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto' }}
    >
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1
          style={{
            fontSize: 32,
            fontWeight: 700,
            display: 'flex',
            gap: 16,
            alignItems: 'center',
            color: '#111827',
            marginBottom: 8,
          }}
        >
          <span
            style={{
              background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
              width: 52,
              height: 52,
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 22,
              boxShadow: '0 8px 24px rgba(168,85,247,0.25)',
            }}
          >
            <i className='fa-solid fa-wand-magic-sparkles' />
          </span>
          Blueprint Studio
        </h1>
        <p style={{ fontSize: 14, color: '#6b7280', marginLeft: 68 }}>
          Reverse-engineer viral structures into actionable scripts
        </p>
      </div>

      {/* Mode Toggle - Only show when on step 1 */}
      {step === 1 && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 24,
            justifyContent: 'center',
          }}
        >
          <button
            onClick={() => setMode('wizard')}
            style={{
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: '600',
              background:
                mode === 'wizard'
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : '#f3f4f6',
              color: mode === 'wizard' ? 'white' : '#6b7280',
              border: 'none',
              borderRadius: '10px 0 0 10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
            }}
          >
            <i className='fa-solid fa-wand-sparkles'></i>
            AI Wizard
          </button>
          <button
            onClick={() => setMode('manual')}
            style={{
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: '600',
              background:
                mode === 'manual'
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : '#f3f4f6',
              color: mode === 'manual' ? 'white' : '#6b7280',
              border: 'none',
              borderRadius: '0 10px 10px 0',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
            }}
          >
            <i className='fa-solid fa-sliders'></i>
            Manual Entry
          </button>
        </div>
      )}

      {/* Wizard Mode */}
      {step === 1 && mode === 'wizard' && (
        <BlueprintWizard
          onSelectVideo={handleWizardVideoSelect}
          onSwitchToManual={() => setMode('manual')}
        />
      )}

      {/* Step 1: Manual Input Form */}
      {step === 1 && mode === 'manual' && (
        <div
          style={{
            background: '#fff',
            borderRadius: 16,
            border: '1px solid #e5e7eb',
            padding: 40,
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            maxWidth: 800,
            margin: '0 auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 32,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: 16,
              }}
            >
              <i className='fa-solid fa-gear' />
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
                Configuration
              </h3>
              <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>
                Set up your viral analysis parameters
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                <i
                  className='fa-solid fa-link mr-2'
                  style={{ color: '#6366f1' }}
                ></i>
                Source Video URL (YouTube, TikTok, or Instagram)
              </label>
              <Input
                placeholder='https://...'
                value={formData.videoUrl}
                onChange={e =>
                  setFormData({ ...formData, videoUrl: e.target.value })
                }
              />
              <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>
                Paste one or multiple URLs (comma-separated)
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 16,
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#374151',
                    marginBottom: 8,
                  }}
                >
                  Niche
                </label>
                <Input
                  placeholder='e.g. Tech Review, Fitness'
                  value={formData.niche}
                  onChange={e =>
                    setFormData({ ...formData, niche: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#374151',
                    marginBottom: 8,
                  }}
                >
                  Target Audience
                </label>
                <Input
                  placeholder='e.g. Beginners, Prosumers'
                  value={formData.audience}
                  onChange={e =>
                    setFormData({ ...formData, audience: e.target.value })
                  }
                />
              </div>
            </div>

            {error && (
              <div
                style={{
                  padding: 12,
                  background: '#fef2f2',
                  border: '1px solid #fee2e2',
                  borderRadius: 8,
                  color: '#991b1b',
                  fontSize: 13,
                }}
              >
                <i className='fa-solid fa-circle-exclamation mr-2'></i>
                {error}
              </div>
            )}

            <Button
              onClick={startAnalysis}
              disabled={!formData.videoUrl}
              variant='primary'
              fullWidth
              icon='fa-solid fa-play'
            >
              Analyze Structure
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Processing */}
      {step === 2 && (
        <div
          style={{
            background: '#fff',
            borderRadius: 16,
            border: '1px solid #e5e7eb',
            padding: 48,
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            maxWidth: 600,
            margin: '0 auto',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 80,
              height: 80,
              margin: '0 auto 24px',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '4px solid #f3f4f6',
              }}
            ></div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '4px solid transparent',
                borderTopColor: '#a855f7',
                animation: 'spin 1s linear infinite',
              }}
            ></div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 700,
                color: '#7c3aed',
              }}
            >
              {progress}%
            </div>
          </div>

          <h3
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: '#111827',
              marginBottom: 8,
            }}
          >
            Analyzing Viral DNA...
          </h3>
          <p
            style={{
              fontSize: 13,
              color: '#6b7280',
              minHeight: 20,
              transition: 'all 0.3s',
            }}
          >
            {logs[logs.length - 1] || 'Initializing...'}
          </p>

          <div
            style={{
              width: '100%',
              maxWidth: 400,
              height: 4,
              background: '#f3f4f6',
              borderRadius: 4,
              overflow: 'hidden',
              margin: '24px auto 0',
            }}
          >
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #a855f7 0%, #6366f1 100%)',
                width: `${progress}%`,
                transition: 'width 0.5s ease-out',
                borderRadius: 4,
              }}
            ></div>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 380px',
              gap: 24,
            }}
          >
            {/* Video Info Card */}
            <div
              style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid #e5e7eb',
                padding: 32,
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  marginBottom: 16,
                }}
              >
                <i className='fa-solid fa-dna mr-2'></i>Video DNA Analysis
              </h3>
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{ fontSize: 11, color: '#9ca3af', marginBottom: 4 }}
                >
                  SOURCE
                </div>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: '#111827',
                    marginBottom: 8,
                  }}
                >
                  {result.sourceVideo.title}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Badge variant='default' size='sm'>
                    {result.scenes.length} Scenes
                  </Badge>
                  <Badge variant='default' size='sm'>
                    {result.sourceVideo.duration}s Duration
                  </Badge>
                  {result.heatmap && (
                    <Badge variant='success' size='sm'>
                      Retention Data
                    </Badge>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: 16,
                  background:
                    'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
                  border: '1px solid #e9d5ff',
                  borderRadius: 12,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#7c3aed',
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    marginBottom: 4,
                  }}
                >
                  DETECTED FORMULA
                </div>
                <div
                  style={{ fontSize: 14, fontWeight: 700, color: '#6b21a8' }}
                >
                  {result.structureTemplate?.name || 'Standard Hook-Retain-CTA'}
                </div>
              </div>
            </div>

            {/* Action Card */}
            <div
              style={{
                background: 'linear-gradient(135deg, #020617, #1e293b)',
                color: '#fff',
                borderRadius: 16,
                padding: 28,
                boxShadow: '0 20px 40px rgba(15,23,42,.2)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <h3
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#e2e8f0',
                  marginBottom: 20,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <i className='fa-solid fa-wand-sparkles'></i>Generate Script
              </h3>
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#cbd5e1',
                    marginBottom: 8,
                  }}
                >
                  Remix Topic
                </label>
                <Input
                  placeholder='e.g. My new video topic'
                  value={scriptTopic}
                  onChange={e => setScriptTopic(e.target.value)}
                />
              </div>
              <button
                onClick={generateScript}
                disabled={!scriptTopic || isGeneratingScript}
                style={{
                  background:
                    'linear-gradient(90deg, #a855f7 0%, #6366f1 100%)',
                  color: '#fff',
                  padding: '12px 20px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  border: 'none',
                  cursor:
                    !scriptTopic || isGeneratingScript
                      ? 'not-allowed'
                      : 'pointer',
                  opacity: !scriptTopic || isGeneratingScript ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                {isGeneratingScript ? (
                  <i className='fa-solid fa-spinner fa-spin'></i>
                ) : (
                  <i className='fa-solid fa-wand-magic-sparkles'></i>
                )}
                {isGeneratingScript ? 'Generating...' : 'Generate Script'}
              </button>
              <button
                style={{
                  background: 'transparent',
                  color: '#94a3b8',
                  padding: '8px',
                  fontSize: 12,
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <i className='fa-solid fa-download mr-2'></i>Export Analysis
              </button>
            </div>
          </div>

          {/* Scene Breakdown */}
          <SceneBreakdownTable
            scenes={result.scenes}
            onUpdateScene={handleSceneUpdate}
          />

          {/* Retention Heatmap */}
          {result.heatmap && (
            <div
              style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid #e5e7eb',
                padding: 32,
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
            >
              <h3
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  marginBottom: 20,
                }}
              >
                <i className='fa-solid fa-chart-area mr-2'></i>Retention
                Interest Proxy
              </h3>
              <div
                style={{
                  height: 80,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 2,
                }}
              >
                {result.heatmap.map((val, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      background:
                        'linear-gradient(180deg, #a855f7 0%, #6366f1 100%)',
                      height: `${val * 100}%`,
                      borderRadius: '2px 2px 0 0',
                      transition: 'height 0.3s',
                    }}
                  ></div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 4: Generated Script */}
      {step === 4 && generatedScript && (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              border: '1px solid #e5e7eb',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: 24,
                borderBottom: '1px solid #e5e7eb',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#111827' }}>
                Generated Script
              </h3>
              <Badge variant='purple' size='md'>
                {scriptTopic}
              </Badge>
            </div>
            <div style={{ padding: 32 }}>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: 13,
                  lineHeight: 1.8,
                  whiteSpace: 'pre-wrap',
                  background: '#f8fafc',
                  padding: 24,
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  color: '#1e293b',
                }}
              >
                {generatedScript}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 12,
              marginTop: 20,
            }}
          >
            <Button variant='ghost' onClick={() => setStep(3)}>
              <i className='fa-solid fa-arrow-left mr-2'></i>Back to Blueprint
            </Button>
            <Button variant='success'>
              <i className='fa-solid fa-save mr-2'></i>Save to Projects
            </Button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
