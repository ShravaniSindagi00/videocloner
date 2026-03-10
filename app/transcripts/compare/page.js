"use client";

import React, { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { toast } from 'sonner';

function formatDuration(ms) {
  if (typeof ms !== 'number') return '-';
  return `${(ms / 1000).toFixed(1)}s`;
}

function countWords(text = '') {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function TranscriptPanel({ title, data, accent }) {
  const transcript = data?.transcript || '';
  const statusText = data?.ok ? 'Success' : 'Failed';
  const statusClass = data?.ok ? 'statusOk' : 'statusFail';

  return (
    <div className="panel">
      <div className="panelHeader">
        <div className="titleWrap">
          <span className="dot" style={{ background: accent }} />
          <h2>{title}</h2>
          <span className={`status ${statusClass}`}>{statusText}</span>
        </div>
        {data?.ok ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              navigator.clipboard.writeText(transcript);
              toast.success(`${title} transcript copied`);
            }}
          >
            Copy
          </Button>
        ) : null}
      </div>

      {data?.ok ? (
        <>
          <div className="meta">
            <span>Source: <strong>{data.source || 'unknown'}</strong></span>
            <span>Time: <strong>{formatDuration(data.elapsedMs)}</strong></span>
            <span>Words: <strong>{countWords(transcript)}</strong></span>
          </div>
          <pre className="transcriptText">{transcript || 'No transcript returned.'}</pre>
        </>
      ) : (
        <>
          <div className="meta">
            <span>Source: <strong>{data?.source || 'n/a'}</strong></span>
            <span>Time: <strong>{formatDuration(data?.elapsedMs)}</strong></span>
            <span>Words: <strong>0</strong></span>
          </div>
          <div className="errorBox">{data?.error || `${title} transcript failed`}</div>
        </>
      )}
      <div className="rawWrap">
        <div className="rawTitle">Raw Output</div>
        <pre className="rawText">{JSON.stringify(data || {}, null, 2)}</pre>
      </div>
    </div>
  );
}

export default function TranscriptComparePage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const canRun = url.trim().length > 0 && !loading;

  const comparisonMeta = useMemo(() => {
    const supaWords = countWords(result?.supadata?.transcript || '');
    const whisperWords = countWords(result?.whisper?.transcript || '');
    if (!result?.supadata?.ok || !result?.whisper?.ok) return null;
    return {
      supaWords,
      whisperWords,
      delta: Math.abs(supaWords - whisperWords),
    };
  }, [result]);

  const runComparison = async () => {
    if (!canRun) return;

    setLoading(true);
    setResult(null);
    setError('');

    try {
      const res = await fetch('/api/transcripts/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Comparison failed');
      }

      setResult(data);
    } catch (e) {
      setError(e.message || 'Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout currentView="transcripts">
      <div className="container">
        <div className="header">
          <h1>Transcript Compare Lab</h1>
          <p>Paste one video link and compare Supadata pipeline vs Whisper side by side.</p>
        </div>

        <div className="controls">
          <Input
            placeholder="Paste YouTube / Instagram / TikTok video URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Button onClick={runComparison} disabled={!canRun}>
            {loading ? 'Running...' : 'Run Comparison'}
          </Button>
        </div>

        {error ? <div className="errorBox">{error}</div> : null}

        {comparisonMeta ? (
          <div className="summary">
            <span>Supadata words: <strong>{comparisonMeta.supaWords}</strong></span>
            <span>Whisper words: <strong>{comparisonMeta.whisperWords}</strong></span>
            <span>Word delta: <strong>{comparisonMeta.delta}</strong></span>
          </div>
        ) : null}

        <div className="grid">
          <TranscriptPanel title="Supadata" data={result?.supadata} accent="#2563eb" />
          <TranscriptPanel title="Whisper" data={result?.whisper} accent="#16a34a" />
        </div>

        {result ? (
          <div className="combinedRaw">
            <div className="rawTitle">Full API Response</div>
            <pre className="rawText">{JSON.stringify(result, null, 2)}</pre>
          </div>
        ) : null}
      </div>

      <style jsx>{`
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 32px 20px 48px;
        }
        .header h1 {
          margin: 0;
          font-size: 30px;
          line-height: 1.2;
          color: #0f172a;
        }
        .header p {
          margin: 8px 0 0;
          color: #64748b;
          font-size: 14px;
        }
        .controls {
          margin-top: 20px;
          display: flex;
          gap: 12px;
          align-items: center;
          min-width: 0;
        }
        .summary {
          margin-top: 16px;
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          font-size: 13px;
          color: #334155;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 10px 12px;
          border-radius: 10px;
        }
        .grid {
          margin-top: 16px;
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
          min-width: 0;
        }
        .panel {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: #ffffff;
          min-height: 360px;
          display: flex;
          flex-direction: column;
          min-width: 0;
          overflow: hidden;
        }
        .panelHeader {
          padding: 14px 16px;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .titleWrap {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .dot {
          width: 9px;
          height: 9px;
          border-radius: 9999px;
        }
        .titleWrap h2 {
          margin: 0;
          font-size: 16px;
          color: #0f172a;
        }
        .status {
          font-size: 11px;
          font-weight: 700;
          border-radius: 9999px;
          padding: 2px 8px;
          border: 1px solid transparent;
        }
        .statusOk {
          color: #166534;
          background: #dcfce7;
          border-color: #86efac;
        }
        .statusFail {
          color: #991b1b;
          background: #fee2e2;
          border-color: #fecaca;
        }
        .meta {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          padding: 10px 16px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 12px;
          color: #475569;
        }
        .transcriptText {
          margin: 0;
          padding: 14px 16px;
          white-space: pre-wrap;
          word-break: break-word;
          overflow-wrap: anywhere;
          font-size: 14px;
          line-height: 1.6;
          color: #1e293b;
          overflow: auto;
          overflow-x: hidden;
          flex: 1;
          min-width: 0;
          max-width: 100%;
        }
        .rawWrap {
          border-top: 1px solid #e2e8f0;
          padding: 12px 16px 14px;
          background: #f8fafc;
          min-width: 0;
        }
        .rawTitle {
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #64748b;
          margin-bottom: 8px;
          font-weight: 700;
        }
        .rawText {
          margin: 0;
          white-space: pre-wrap;
          word-break: break-word;
          overflow-wrap: anywhere;
          font-size: 12px;
          line-height: 1.5;
          color: #334155;
          max-height: 180px;
          overflow: auto;
          overflow-x: hidden;
          min-width: 0;
          max-width: 100%;
        }
        .errorBox {
          margin-top: 12px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #991b1b;
          padding: 12px;
          border-radius: 10px;
          font-size: 14px;
        }
        .combinedRaw {
          margin-top: 16px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #f8fafc;
          padding: 12px 16px;
          min-width: 0;
          overflow: hidden;
        }
        @media (min-width: 980px) {
          .grid {
            grid-template-columns: 1fr 1fr;
          }
        }
        @media (max-width: 640px) {
          .controls {
            flex-direction: column;
            align-items: stretch;
          }
        }
      `}</style>
    </Layout>
  );
}
