"use client";
import React, { useState, useRef, useEffect } from 'react';
import Layout from '@/components/Layout';
import Button from '@/components/ui/Button';
import { toast } from 'sonner';
import { creditsApi } from '@/lib/api/credits';
import useAuth from '@/hooks/useAuth';

export default function CaptionGenerator() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [resultVideoUrl, setResultVideoUrl] = useState(null);
  const [captionStyle, setCaptionStyle] = useState('tiktok');
  const [tokenBalance, setTokenBalance] = useState(null);
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  // Fetch token balance
  const fetchBalance = async () => {
    try {
      const data = await creditsApi.getBalance();
      setTokenBalance(data.balance ?? 0);
    } catch (err) {
      console.warn('Failed to fetch token balance:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchBalance();
    }
  }, [user]);

  const captionStyles = [
    { id: 'tiktok', name: 'TikTok Yellow', desc: 'Bold, yellow, black outline' },
    { id: 'clean', name: 'Clean White', desc: 'White text, soft shadow' },
    { id: 'bold', name: 'Bold & Blocky', desc: 'Thick font, strong black border' },
    { id: 'aesthetic', name: 'Aesthetic Pastel', desc: 'Soft pastel colors, modern' },
  ];

  const getVideoDuration = (file) => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        resolve(video.duration);
      };
      video.onerror = () => {
        resolve(0);
      };
      video.src = URL.createObjectURL(file);
    });
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith('video/')) {
        toast.error('Please select a valid video file.');
        return;
      }

      const duration = await getVideoDuration(selectedFile);
      if (duration > 180) {
        toast.error('Video exceeds 3-minute duration limit. Please upload a shorter video.');
        return;
      }

      setFile(selectedFile);
      setResultVideoUrl(null); // Reset on new selection
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      if (!droppedFile.type.startsWith('video/')) {
        toast.error('Please drop a valid video file.');
        return;
      }

      const duration = await getVideoDuration(droppedFile);
      if (duration > 180) {
        toast.error('Video exceeds 3-minute duration limit. Please upload a shorter video.');
        return;
      }

      setFile(droppedFile);
      setResultVideoUrl(null);
    }
  };

  const handleGenerateCaptions = async () => {
    if (!file) {
      toast.error('Please upload a video first.');
      return;
    }

    setLoading(true);
    setStatusText('Uploading video...');

    const formData = new FormData();
    formData.append('video', file);

    try {
      const response = await fetch('/api/caption-generator', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate captions');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      // Read chunks from the SSE stream from our API (which we will build next)
      // Since fetch doesn't naturally do SSE updates for status super easily unless we stream responses,
      // alternative approach is just polling or a single long request.
      // Actually, let's keep it simple for now and just do a single long request.
    } catch (error) {
       console.error("Fetch Error:", error);
       // Ignore this fetch approach, let's just do a normal fetch
    }
  };

  const handleGenerateCaptionsSimple = async () => {
    if (!file) {
      toast.error('Please upload a video first.');
      return;
    }

    setLoading(true);
    setStatusText('Processing video... this may take a few minutes.');

    // Pre-check balance based on duration (Word count estimation is hard, but we can check base+duration)
    try {
      if (tokenBalance !== null) {
        const duration = await getVideoDuration(file);
        const minCost = 2 + Math.ceil(duration / 30);
        if (tokenBalance < minCost) {
           toast.error(`Insufficient tokens. This video requires at least ${minCost} tokens, but you have ${tokenBalance}.`);
           setLoading(false);
           setStatusText('');
           return;
        }
      }
    } catch (e) {
      console.warn("Pre-check failed:", e);
    }

    const formData = new FormData();
    formData.append('video', file);
    formData.append('style', captionStyle);

    try {
      const response = await fetch('/api/caption-generator', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errMessage = 'Failed to generate captions';
        try {
          const errData = await response.json();
          errMessage = errData.error || errMessage;
        } catch (e) {}
        throw new Error(errMessage);
      }

      const data = await response.json();
      if (data.success && data.videoUrl) {
        setResultVideoUrl(data.videoUrl);
        toast.success('Captions generated successfully!');
        fetchBalance(); // Refresh balance after deduction
      } else {
        throw new Error(data.error || 'Failed to process video.');
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };


  return (
    <Layout currentView="caption-generator">
      <div style={{ padding: '40px 20px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
            {tokenBalance !== null && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.2)',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '700',
                color: '#6d28d9',
                animation: 'fadeIn 0.5s ease'
              }}>
                <span style={{ fontSize: '18px' }}>🪙</span>
                <span>{tokenBalance} tokens</span>
              </div>
            )}
          </div>
          <h1 style={{ 
            fontSize: '36px', 
            fontWeight: 900, 
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '16px',
            marginBottom: '12px'
          }}>
            <i className="fa-solid fa-wand-magic-sparkles" style={{ color: '#8b5cf6' }}></i>
            Magic Captions
          </h1>
          <p style={{ color: '#4b5563', fontSize: '16px', fontWeight: 500 }}>
            Transform your content with high-accuracy, designer-styled captions.
          </p>
        </div>

        <div style={{ 
          background: 'rgba(255, 255, 255, 0.8)', 
          backdropFilter: 'blur(20px)',
          borderRadius: '24px', 
          border: '1px solid rgba(139, 92, 246, 0.2)', 
          padding: '40px', 
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' 
        }}>
          {!resultVideoUrl ? (
            <>
              {/* Upload Dropzone */}
              <div 
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="group"
                style={{
                  border: '2px dashed #e2e8f0',
                  borderRadius: '20px',
                  padding: '60px 40px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: file ? 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)' : '#fff',
                  borderColor: file ? '#8b5cf6' : '#e2e8f0',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  marginBottom: '32px',
                  position: 'relative',
                  overflow: 'hidden'
              }}>
                {file ? (
                  <div style={{ animation: 'slideUp 0.4s ease' }}>
                    <div style={{ 
                      width: '64px', 
                      height: '64px', 
                      background: '#8b5cf6', 
                      borderRadius: '50%', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      margin: '0 auto 16px' 
                    }}>
                      <i className="fa-solid fa-check" style={{ fontSize: '24px', color: '#fff' }}></i>
                    </div>
                    <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#1e1b4b' }}>File Ready!</h3>
                    <p style={{ color: '#6d28d9', fontSize: '15px', fontWeight: 600, marginTop: '4px' }}>{file.name}</p>
                    <p style={{ color: '#7c3aed', fontSize: '13px', opacity: 0.8 }}>{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div>
                    <i className="fa-solid fa-video" style={{ fontSize: '48px', color: '#c084fc', marginBottom: '20px' }}></i>
                    <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#1e1b4b' }}>Drop your video here</h3>
                    <p style={{ color: '#64748b', fontSize: '15px', marginTop: '6px' }}>
                      Max 3 minutes duration for the best magic.
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="video/*"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Caption Style Selection */}
              <div style={{ marginBottom: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <i className="fa-solid fa-palette" style={{ color: '#8b5cf6' }}></i>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e1b4b' }}>Select Visual Style</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                  {captionStyles.map((style) => (
                    <div 
                      key={style.id}
                      onClick={() => setCaptionStyle(style.id)}
                      style={{
                        padding: '20px',
                        border: '2px solid',
                        borderColor: captionStyle === style.id ? '#8b5cf6' : '#f1f5f9',
                        borderRadius: '16px',
                        cursor: 'pointer',
                        background: captionStyle === style.id ? 'rgba(139, 92, 246, 0.05)' : '#fff',
                        transform: captionStyle === style.id ? 'translateY(-4px)' : 'none',
                        boxShadow: captionStyle === style.id ? '0 10px 15px -3px rgba(139, 92, 246, 0.1)' : 'none',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '15px', color: captionStyle === style.id ? '#6d28d9' : '#334155' }}>
                          {style.name}
                        </span>
                        {captionStyle === style.id && (
                          <div style={{ background: '#8b5cf6', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-check" style={{ color: '#fff', fontSize: '10px' }}></i>
                          </div>
                        )}
                      </div>
                      <p style={{ fontSize: '13px', color: '#64748b', lineHeight: '1.4' }}>{style.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleGenerateCaptionsSimple(); }} 
                  disabled={!file || loading} 
                  style={{ 
                    minWidth: '280px', 
                    padding: '16px 32px',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '16px',
                    color: '#fff',
                    background: (!file || loading) ? '#e2e8f0' : 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                    border: 'none',
                    cursor: (!file || loading) ? 'not-allowed' : 'pointer',
                    boxShadow: (!file || loading) ? 'none' : '0 4px 14px 0 rgba(168, 85, 247, 0.39)',
                    transition: 'all 0.3s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px'
                  }}
                >
                  {loading ? (
                    <>
                      <i className="fa-solid fa-hurricane fa-spin" style={{ fontSize: '20px' }}></i>
                      <span>Styling Magic...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-wand-magic-sparkles"></i>
                      <span>Generate Captions</span>
                    </>
                  )}
                </button>
                
                {loading && (
                  <div style={{ textAlign: 'center' }}>
                    <div className="loading-bar"></div>
                    <p style={{ color: '#8b5cf6', fontSize: '14px', fontWeight: 600, marginTop: '12px' }}>{statusText || 'Our AI is hand-crafting your captions...'}</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Result View */}
              <div style={{ marginBottom: '32px', animation: 'fadeIn 0.6s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                  <i className="fa-solid fa-sparkles" style={{ color: '#eab308' }}></i>
                  <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#1e1b4b' }}>Masterpiece Ready</h3>
                </div>
                <div style={{ 
                  borderRadius: '20px', 
                  overflow: 'hidden', 
                  background: '#000', 
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                  border: '4px solid #fff'
                }}>
                  <video 
                    controls 
                    src={resultVideoUrl} 
                    style={{ width: '100%', display: 'block', maxHeight: '550px' }}
                  />
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '16px' }}>
                <button 
                    onClick={() => {
                        window.open(resultVideoUrl, '_blank');
                    }} 
                    style={{ 
                        flex: 1, 
                        padding: '16px',
                        borderRadius: '12px',
                        fontWeight: 700,
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#fff',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 14px 0 rgba(16, 185, 129, 0.3)'
                    }}
                >
                   Download
                </button>
                <button 
                    onClick={() => {
                        setFile(null);
                        setResultVideoUrl(null);
                    }} 
                    style={{ 
                        flex: 1, 
                        padding: '16px',
                        borderRadius: '12px',
                        fontWeight: 700,
                        background: '#f1f5f9',
                        color: '#475569',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                    }}
                >
                  <i className="fa-solid fa-rotate-left"></i> Start New Project
                </button>
              </div>
            </>
          )}

        </div>

        <style jsx>{`
          @keyframes slideUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .loading-bar {
            width: 200px;
            height: 6px;
            background: #f1f5f9;
            border-radius: 10px;
            overflow: hidden;
            position: relative;
          }
          .loading-bar::after {
            content: '';
            position: absolute;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, #6366f1, #a855f7, #6366f1);
            animation: loadingProgress 2s infinite linear;
          }
          @keyframes loadingProgress {
            0% { left: -100%; }
            100% { left: 100%; }
          }
        `}</style>
      </div>
    </Layout>
  );
}
