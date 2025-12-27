'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Storage } from '@/lib/storage';

const BRAND_KIT_KEY = 'sa_brand_kit';

// Default brand kit
const defaultBrandKit = {
    colors: {
        primary: '#2563eb',
        secondary: '#10b981',
        accent: '#f59e0b',
        background: '#ffffff',
        text: '#111827'
    },
    fonts: {
        heading: 'Inter',
        body: 'Inter'
    },
    logos: {
        full: null,
        icon: null,
        watermark: null
    },
    captionStyle: 'balanced', // 'emoji-first', 'hashtag-heavy', 'minimal', 'balanced'
    defaultHashtags: ['#content', '#creator']
};

// Google Fonts options
const fontOptions = [
    'Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins',
    'Nunito', 'Raleway', 'Outfit', 'DM Sans', 'Plus Jakarta Sans', 'Manrope'
];

export default function BrandKitPage() {
    const [brandKit, setBrandKit] = useState(defaultBrandKit);
    const [hasChanges, setHasChanges] = useState(false);
    const [saving, setSaving] = useState(false);
    const [activeSection, setActiveSection] = useState('colors');

    useEffect(() => {
        const saved = Storage.get(BRAND_KIT_KEY, defaultBrandKit);
        setBrandKit(saved);
    }, []);

    const handleColorChange = (key, value) => {
        setBrandKit(prev => ({
            ...prev,
            colors: { ...prev.colors, [key]: value }
        }));
        setHasChanges(true);
    };

    const handleFontChange = (key, value) => {
        setBrandKit(prev => ({
            ...prev,
            fonts: { ...prev.fonts, [key]: value }
        }));
        setHasChanges(true);
    };

    const handleStyleChange = (value) => {
        setBrandKit(prev => ({ ...prev, captionStyle: value }));
        setHasChanges(true);
    };

    const handleHashtagChange = (value) => {
        const tags = value.split(',').map(t => t.trim()).filter(t => t.startsWith('#'));
        setBrandKit(prev => ({ ...prev, defaultHashtags: tags }));
        setHasChanges(true);
    };

    const handleSave = () => {
        setSaving(true);
        Storage.set(BRAND_KIT_KEY, brandKit);
        setTimeout(() => {
            setSaving(false);
            setHasChanges(false);
        }, 500);
    };

    const handleReset = () => {
        if (confirm('Reset brand kit to defaults?')) {
            setBrandKit(defaultBrandKit);
            setHasChanges(true);
        }
    };

    const captionStyles = [
        { id: 'emoji-first', name: 'Emoji First', icon: 'fa-face-smile', desc: '😊 Start with emojis for attention' },
        { id: 'hashtag-heavy', name: 'Hashtag Heavy', icon: 'fa-hashtag', desc: 'Maximize discoverability #tags' },
        { id: 'minimal', name: 'Minimal', icon: 'fa-minus', desc: 'Clean, concise captions' },
        { id: 'balanced', name: 'Balanced', icon: 'fa-scale-balanced', desc: 'Mix of text, emoji, and hashtags' },
    ];

    return (
        <Layout currentView="brand-kit">
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>
                            <i className="fa-solid fa-palette" style={{ marginRight: '12px', color: '#8b5cf6' }}></i>
                            Brand Kit
                        </h1>
                        <p style={{ fontSize: '15px', color: '#6b7280' }}>
                            Define your visual identity and apply it across all generated content
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={handleReset}
                            style={{
                                padding: '10px 20px',
                                fontSize: '14px',
                                fontWeight: '500',
                                color: '#6b7280',
                                background: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            Reset
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!hasChanges || saving}
                            style={{
                                padding: '10px 24px',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'white',
                                background: hasChanges ? '#2563eb' : '#9ca3af',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: hasChanges ? 'pointer' : 'not-allowed',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            {saving ? (
                                <>
                                    <i className="fa-solid fa-spinner fa-spin"></i>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <i className="fa-solid fa-check"></i>
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '32px' }}>
                    {/* Sidebar Navigation */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {[
                            { id: 'colors', label: 'Colors', icon: 'fa-palette' },
                            { id: 'fonts', label: 'Typography', icon: 'fa-font' },
                            { id: 'logos', label: 'Logos', icon: 'fa-image' },
                            { id: 'captions', label: 'Caption Style', icon: 'fa-quote-left' },
                        ].map(section => (
                            <button
                                key={section.id}
                                onClick={() => setActiveSection(section.id)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px 16px',
                                    border: 'none',
                                    borderRadius: '8px',
                                    background: activeSection === section.id ? '#eff6ff' : 'transparent',
                                    color: activeSection === section.id ? '#2563eb' : '#6b7280',
                                    fontSize: '14px',
                                    fontWeight: activeSection === section.id ? '600' : '500',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'all 0.15s'
                                }}
                            >
                                <i className={`fa-solid ${section.icon}`} style={{ width: '20px' }}></i>
                                {section.label}
                            </button>
                        ))}
                    </div>

                    {/* Content Area */}
                    <div style={{
                        background: 'white',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb',
                        padding: '32px'
                    }}>
                        {/* Colors Section */}
                        {activeSection === 'colors' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '24px' }}>
                                    Brand Colors
                                </h2>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
                                    {Object.entries(brandKit.colors).map(([key, value]) => (
                                        <div key={key}>
                                            <label style={{
                                                display: 'block',
                                                fontSize: '13px',
                                                fontWeight: '500',
                                                color: '#374151',
                                                marginBottom: '8px',
                                                textTransform: 'capitalize'
                                            }}>
                                                {key.replace(/([A-Z])/g, ' $1')}
                                            </label>
                                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <input
                                                    type="color"
                                                    value={value}
                                                    onChange={(e) => handleColorChange(key, e.target.value)}
                                                    style={{
                                                        width: '48px',
                                                        height: '48px',
                                                        border: '2px solid #e5e7eb',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        padding: '2px'
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    value={value}
                                                    onChange={(e) => handleColorChange(key, e.target.value)}
                                                    style={{
                                                        flex: 1,
                                                        padding: '10px 12px',
                                                        border: '1px solid #e5e7eb',
                                                        borderRadius: '8px',
                                                        fontSize: '14px',
                                                        fontFamily: 'monospace'
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Color Preview */}
                                <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #f3f4f6' }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#6b7280', marginBottom: '16px' }}>
                                        Preview
                                    </h3>
                                    <div style={{
                                        padding: '24px',
                                        borderRadius: '12px',
                                        background: brandKit.colors.background,
                                        border: '1px solid #e5e7eb'
                                    }}>
                                        <h4 style={{ color: brandKit.colors.text, fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>
                                            Sample Heading
                                        </h4>
                                        <p style={{ color: brandKit.colors.text, opacity: 0.7, marginBottom: '16px' }}>
                                            This is how your text will appear with your selected colors.
                                        </p>
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <button style={{
                                                padding: '10px 20px',
                                                background: brandKit.colors.primary,
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                fontWeight: '600'
                                            }}>
                                                Primary Button
                                            </button>
                                            <button style={{
                                                padding: '10px 20px',
                                                background: brandKit.colors.secondary,
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                fontWeight: '600'
                                            }}>
                                                Secondary
                                            </button>
                                            <span style={{
                                                padding: '10px 16px',
                                                background: brandKit.colors.accent,
                                                color: '#000',
                                                borderRadius: '6px',
                                                fontWeight: '600'
                                            }}>
                                                Accent
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Fonts Section */}
                        {activeSection === 'fonts' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '24px' }}>
                                    Typography
                                </h2>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                    {Object.entries(brandKit.fonts).map(([key, value]) => (
                                        <div key={key}>
                                            <label style={{
                                                display: 'block',
                                                fontSize: '13px',
                                                fontWeight: '500',
                                                color: '#374151',
                                                marginBottom: '8px',
                                                textTransform: 'capitalize'
                                            }}>
                                                {key} Font
                                            </label>
                                            <select
                                                value={value}
                                                onChange={(e) => handleFontChange(key, e.target.value)}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px',
                                                    border: '1px solid #e5e7eb',
                                                    borderRadius: '8px',
                                                    fontSize: '14px',
                                                    fontFamily: value
                                                }}
                                            >
                                                {fontOptions.map(font => (
                                                    <option key={font} value={font} style={{ fontFamily: font }}>
                                                        {font}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>

                                {/* Font Preview */}
                                <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #f3f4f6' }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#6b7280', marginBottom: '16px' }}>
                                        Preview
                                    </h3>
                                    <div style={{ background: '#f9fafb', padding: '24px', borderRadius: '12px' }}>
                                        <h4 style={{
                                            fontFamily: brandKit.fonts.heading,
                                            fontSize: '24px',
                                            fontWeight: '700',
                                            marginBottom: '12px'
                                        }}>
                                            Heading in {brandKit.fonts.heading}
                                        </h4>
                                        <p style={{
                                            fontFamily: brandKit.fonts.body,
                                            fontSize: '16px',
                                            lineHeight: 1.6,
                                            color: '#374151'
                                        }}>
                                            This is body text using {brandKit.fonts.body}. Your captions, descriptions,
                                            and generated content will use this font family for consistency.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Logos Section */}
                        {activeSection === 'logos' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '24px' }}>
                                    Logos & Assets
                                </h2>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, 1fr)',
                                    gap: '20px'
                                }}>
                                    {[
                                        { key: 'full', label: 'Full Logo', desc: 'Main logo with text' },
                                        { key: 'icon', label: 'Icon Only', desc: 'Square icon version' },
                                        { key: 'watermark', label: 'Watermark', desc: 'For content overlays' }
                                    ].map(logo => (
                                        <div
                                            key={logo.key}
                                            style={{
                                                border: '2px dashed #e5e7eb',
                                                borderRadius: '12px',
                                                padding: '32px 20px',
                                                textAlign: 'center',
                                                cursor: 'pointer',
                                                transition: 'all 0.15s',
                                                background: brandKit.logos[logo.key] ? '#f9fafb' : 'white'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.borderColor = '#2563eb';
                                                e.currentTarget.style.background = '#eff6ff';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.borderColor = '#e5e7eb';
                                                e.currentTarget.style.background = brandKit.logos[logo.key] ? '#f9fafb' : 'white';
                                            }}
                                        >
                                            <div style={{
                                                width: '64px',
                                                height: '64px',
                                                background: '#f3f4f6',
                                                borderRadius: '12px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                margin: '0 auto 16px'
                                            }}>
                                                <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '24px', color: '#9ca3af' }}></i>
                                            </div>
                                            <div style={{ fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                                                {logo.label}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                                                {logo.desc}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <p style={{
                                    marginTop: '20px',
                                    fontSize: '13px',
                                    color: '#9ca3af',
                                    textAlign: 'center'
                                }}>
                                    Coming soon: Upload and manage your logo assets
                                </p>
                            </div>
                        )}

                        {/* Caption Style Section */}
                        {activeSection === 'captions' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '24px' }}>
                                    Caption Style
                                </h2>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '32px' }}>
                                    {captionStyles.map(style => (
                                        <div
                                            key={style.id}
                                            onClick={() => handleStyleChange(style.id)}
                                            style={{
                                                padding: '20px',
                                                border: brandKit.captionStyle === style.id ? '2px solid #2563eb' : '1px solid #e5e7eb',
                                                borderRadius: '12px',
                                                cursor: 'pointer',
                                                background: brandKit.captionStyle === style.id ? '#eff6ff' : 'white',
                                                transition: 'all 0.15s'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                                                <i className={`fa-solid ${style.icon}`} style={{
                                                    color: brandKit.captionStyle === style.id ? '#2563eb' : '#6b7280',
                                                    fontSize: '18px'
                                                }}></i>
                                                <span style={{
                                                    fontWeight: '600',
                                                    color: brandKit.captionStyle === style.id ? '#2563eb' : '#374151'
                                                }}>
                                                    {style.name}
                                                </span>
                                            </div>
                                            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>
                                                {style.desc}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Default Hashtags */}
                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#374151',
                                        marginBottom: '8px'
                                    }}>
                                        Default Hashtags
                                    </label>
                                    <input
                                        type="text"
                                        value={brandKit.defaultHashtags.join(', ')}
                                        onChange={(e) => handleHashtagChange(e.target.value)}
                                        placeholder="#creator, #content, #viral"
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            fontSize: '14px'
                                        }}
                                    />
                                    <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px' }}>
                                        These hashtags will be added to all generated captions. Separate with commas.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
}
