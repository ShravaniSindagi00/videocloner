"use client";

import React, { useState } from "react";
import Layout from "@/components/Layout";
import Button from "@/components/ui/Button";
import { toast } from "sonner";
import { apiUtil } from "@/lib/api/apiUtil";

/* ---------------- Comparison Panel ---------------- */

const ComparisonPanel = ({ title, data, accent }) => {
  const [tab, setTab] = useState("transcript");

  const elapsed = data?.elapsedMs
    ? (data.elapsedMs / 1000).toFixed(2) + "s"
    : "-";

  const wordCount = data?.transcript
    ? data.transcript.trim().split(/\s+/).length
    : 0;

  const copyContent = () => {
    const text =
      tab === "transcript"
        ? data?.transcript || ""
        : JSON.stringify(data, null, 2);

    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="panel">

      <div className="panel-header" style={{ borderTopColor: accent }}>
        <div className="title">{title}</div>

        <div className="meta">
          <span className="badge">{data?.ok ? "SUCCESS" : "FAILED"}</span>
          <span className="badge">{elapsed}</span>
          <span className="badge">{wordCount} words</span>
        </div>
      </div>

      <div className="tabbar">
        <div className="tabs">
          <button
            className={tab === "transcript" ? "active" : ""}
            onClick={() => setTab("transcript")}
          >
            Transcript
          </button>

          <button
            className={tab === "json" ? "active" : ""}
            onClick={() => setTab("json")}
          >
            Raw JSON
          </button>
        </div>

        <button className="copy" onClick={copyContent}>
          Copy
        </button>
      </div>

      <div className="content">
        {tab === "transcript" ? (
          <div className="transcript">
            {data?.transcript || "No transcript available"}
          </div>
        ) : (
          <pre className="json">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </div>

      <style jsx>{`

        .panel{
          display:flex;
          flex-direction:column;

          background:white;

          border-radius:16px;
          border:1px solid #e2e8f0;

          overflow:hidden;

          box-shadow:
            0 1px 2px rgba(0,0,0,.04),
            0 8px 24px rgba(0,0,0,.06);

          min-height:520px;
        }

        .panel-header{
          border-top:5px solid;
          padding:18px 20px;
          background:#f8fafc;
        }

        .title{
          font-size:15px;
          font-weight:700;
          color:#0f172a;
        }

        .meta{
          display:flex;
          gap:8px;
          margin-top:8px;
        }

        .badge{
          background:#e2e8f0;
          font-size:11px;
          padding:4px 8px;
          border-radius:6px;
          color:#334155;
        }

        .tabbar{
          display:flex;
          justify-content:space-between;
          align-items:center;

          padding:12px 16px;
          border-bottom:1px solid #e2e8f0;
        }

        .tabs{
          display:flex;
          gap:8px;
        }

        .tabs button{
          border:none;
          background:#f1f5f9;
          padding:6px 12px;
          border-radius:8px;
          font-size:12px;
          cursor:pointer;
        }

        .tabs button.active{
          background:#0f172a;
          color:white;
        }

        .copy{
          border:1px solid #e2e8f0;
          background:white;
          padding:6px 12px;
          font-size:12px;
          border-radius:8px;
          cursor:pointer;
        }

        .content{
          flex:1;
          overflow:auto;
          padding:18px;
        }

        .transcript{
          font-size:14px;
          line-height:1.8;

          color:#334155;

          background:#f8fafc;

          padding:18px;
          border-radius:10px;

          border:1px solid #e2e8f0;

          white-space:pre-wrap;
        }

        .json{
          font-size:12px;

          background:#020617;
          color:#e2e8f0;

          padding:18px;

          border-radius:10px;

          overflow:auto;

          border:1px solid #1e293b;
        }

      `}</style>
    </div>
  );
};

/* ---------------- Console ---------------- */

const Console = ({ logs }) => {
  if (!logs?.length) return null;

  return (
    <div className="console">

      <div className="console-header">
        Pipeline Logs
      </div>

      <div className="console-body">
        {logs.map((l, i) => (
          <div key={i} className="line">
            {l}
          </div>
        ))}
      </div>

      <style jsx>{`

        .console{
          margin-top:36px;

          border-radius:14px;
          border:1px solid #1e293b;

          background:#020617;

          overflow:hidden;

          max-height:280px;
        }

        .console-header{
          padding:12px 16px;
          background:#1e293b;
          font-size:12px;
          font-weight:600;
          color:#94a3b8;
        }

        .console-body{
          padding:16px;

          overflow:auto;
          height:220px;

          font-family:monospace;
          font-size:12px;

          color:#22c55e;
        }

        .line{
          margin-bottom:4px;
        }

      `}</style>
    </div>
  );
};

/* ---------------- Page ---------------- */

export default function TranscriptComparePage() {

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runComparison = async () => {

    if (!url.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const data = await apiUtil.post("/api/transcripts/compare", {
        url: url.trim()
      });

      setResult(data);

      if (data.success) {
        toast.success("Analysis complete");
      } else {
        toast.error(data.error || "Pipeline error");
      }

    } catch {
      toast.error("Network error");
    }

    setLoading(false);
  };

  return (
    <Layout currentView="transcripts">

      <div className="page">

        <div className="container">

          <header className="header">

            <h1>AI Transcription Benchmark</h1>

            <p>
              Compare Supadata and Whisper pipelines for social video transcription.
            </p>

          </header>

          <div className="inputbar">

            <input
              placeholder="Paste YouTube / TikTok / Instagram URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />

            <Button
              onClick={runComparison}
              disabled={loading || !url.trim()}
            >
              {loading ? "Running..." : "Run Benchmark"}
            </Button>

          </div>

          {result && (
            <>
              <div className="grid">

                <ComparisonPanel
                  title="Supadata Standard"
                  data={result.supadata}
                  accent="#3b82f6"
                />

                <ComparisonPanel
                  title="Whisper Vision Bridge"
                  data={result.whisper}
                  accent="#8b5cf6"
                />

              </div>

              <Console logs={result.whisper?.logs} />
            </>
          )}

        </div>

      </div>

      <style jsx>{`

        .page{
          min-height:100vh;
          background:#f1f5f9;
        }

        .container{
          max-width:1400px;
          margin:0 auto;
          padding:60px 28px;
        }

        .header{
          text-align:center;
          margin-bottom:40px;
        }

        h1{
          font-size:34px;
          font-weight:800;
          color:#1e293b;
        }

        p{
          margin-top:6px;
          color:#64748b;
        }

        .inputbar{
          display:flex;
          gap:12px;

          max-width:760px;
          margin:0 auto 50px auto;
        }

        input{
          flex:1;
          padding:14px 16px;

          border-radius:12px;
          border:1px solid #e2e8f0;

          font-size:14px;
        }

        .grid{
          display:grid;

          grid-template-columns:1fr 1fr;

          gap:28px;
          margin-bottom:40px;
        }

        @media (max-width:900px){

          .grid{
            grid-template-columns:1fr;
          }

          .inputbar{
            flex-direction:column;
          }

        }

      `}</style>

    </Layout>
  );
}
