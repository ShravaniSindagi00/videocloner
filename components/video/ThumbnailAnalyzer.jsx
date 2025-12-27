'use client';

import { useState, useEffect } from 'react';

export default function ThumbnailAnalyzer({ video, variants = [] }) {
    const [analyzing, setAnalyzing] = useState(false);
    const [results, setResults] = useState(null);

    const allVideos = [video, ...variants];

    // Mock analysis since we don't have real CV
    const analyzeThumbnails = () => {
        setAnalyzing(true);
        setTimeout(() => {
            const newResults = allVideos.map((v, idx) => ({
                id: v.id,
                faces: v.attributes?.hasFace ? [{ x: 30 + idx * 5, y: 20, w: 20, h: 25 }] : [],
                text: v.attributes?.hasText ? [{ x: 10, y: 70, w: 60, h: 10, content: "BEST EVER" }] : [],
                score: Math.floor(Math.random() * 30) + 70 // Mock score 70-100
            }));
            setResults(newResults);
            setAnalyzing(false);
        }, 1500);
    };

    useEffect(() => {
        if (variants) {
            analyzeThumbnails();
        }
    }, [video.id]);

    const styles = {
        container: {
            padding: '1rem',
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            border: '1px solid #e5e7eb',
        },
        grid: {
            display: 'grid',
            gridTemplateColumns: `repeat(${allVideos.length}, 1fr)`,
            gap: '1rem',
            marginTop: '1rem'
        },
        card: {
            position: 'relative',
        },
        imageContainer: {
            position: 'relative',
            borderRadius: '0.5rem',
            overflow: 'hidden',
        },
        image: {
            width: '100%',
            height: 'auto',
            display: 'block',
        },
        overlay: (box, color) => ({
            position: 'absolute',
            left: `${box.x}%`,
            top: `${box.y}%`,
            width: `${box.w}%`,
            height: `${box.h}%`,
            border: `2px solid ${color}`,
            backgroundColor: `${color}33`, // semi-transparent
        }),
        score: {
            marginTop: '0.5rem',
            fontWeight: 600,
            textAlign: 'center',
            fontSize: '0.875rem'
        },
        label: {
            position: 'absolute',
            top: '-1.5rem',
            left: '0',
            backgroundColor: 'black',
            color: 'white',
            fontSize: '0.65rem',
            padding: '2px 4px',
            borderRadius: '2px'
        }
    };

    if (analyzing) return <div className="p-4 text-center text-gray-500"><i className="fa-solid fa-circle-notch fa-spin mr-2"></i> Analyzing Thumbnails...</div>;

    if (!results) return null;

    return (
        <div style={styles.container}>
            <h3 className="font-bold text-lg mb-2">Thumbnail Intelligence</h3>
            <p className="text-gray-500 text-sm mb-4">Simulating computer vision analysis to detect effective elements.</p>

            <div style={styles.grid}>
                {allVideos.map((v, idx) => {
                    const res = results.find(r => r.id === v.id);
                    return (
                        <div key={v.id} style={styles.card}>
                            <div className="mb-2 flex items-center gap-2">
                                <i className={`fa-brands fa-${v.platform} text-gray-400`}></i>
                                <span className="text-xs font-semibold uppercase text-gray-500">{v.platform}</span>
                            </div>
                            <div style={styles.imageContainer}>
                                <img src={v.thumbnail} alt="Thumbnail" style={styles.image} />

                                {res?.faces.map((box, i) => (
                                    <div key={i} style={styles.overlay(box, '#10b981')}>
                                        <span style={{ ...styles.label, backgroundColor: '#10b981' }}>FACE</span>
                                    </div>
                                ))}
                                {res?.text.map((box, i) => (
                                    <div key={i} style={styles.overlay(box, '#3b82f6')}>
                                        <span style={{ ...styles.label, backgroundColor: '#3b82f6' }}>TEXT</span>
                                    </div>
                                ))}
                            </div>
                            <div style={styles.score}>
                                Impact Score: <span className={res?.score > 85 ? 'text-green-600' : 'text-yellow-600'}>{res?.score}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
