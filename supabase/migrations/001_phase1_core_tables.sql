-- ============================================
-- VIDEO CLONER - PHASE 1 CORE TABLES (FIXED)
-- Run this in Supabase SQL Editor
-- FIX: Drops existing empty tables to ensure correct schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 0. CLEANUP (Fixes "column not found" error)
-- Only safe because tables are empty!
-- ============================================
DROP TABLE IF EXISTS scripts CASCADE;
DROP TABLE IF EXISTS ideas CASCADE;
DROP TABLE IF EXISTS videos CASCADE;

-- ============================================
-- 1. VIDEOS TABLE
-- ============================================
CREATE TABLE videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Platform identifiers
    video_id VARCHAR(100) NOT NULL,
    platform VARCHAR(20) NOT NULL DEFAULT 'youtube',
    video_url TEXT,
    
    -- Basic metadata
    title TEXT,
    description TEXT,
    thumbnail_url TEXT,
    
    -- Channel info
    channel_id VARCHAR(100),
    channel_title VARCHAR(255),
    
    -- Stats
    published_at TIMESTAMPTZ,
    duration INTEGER DEFAULT 0,
    view_count BIGINT DEFAULT 0,
    like_count BIGINT DEFAULT 0,
    comment_count BIGINT DEFAULT 0,
    
    -- Flexible data
    tags JSONB DEFAULT '[]'::jsonb,
    metrics JSONB DEFAULT '{}'::jsonb,
    analysis_data JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT videos_user_platform_video_unique UNIQUE(user_id, platform, video_id)
);

-- Indexes for videos
CREATE INDEX idx_videos_user_id ON videos(user_id);
CREATE INDEX idx_videos_platform ON videos(platform);
CREATE INDEX idx_videos_created_at ON videos(created_at DESC);
CREATE INDEX idx_videos_channel_id ON videos(channel_id);

-- ============================================
-- 2. SCRIPTS TABLE
-- ============================================
CREATE TABLE scripts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Content
    title VARCHAR(500) NOT NULL,
    content TEXT,
    
    -- Status tracking
    status VARCHAR(30) DEFAULT 'draft',
    
    -- Source reference
    source_video_id UUID REFERENCES videos(id) ON DELETE SET NULL,
    source_platform VARCHAR(20),
    source_video_url TEXT,
    
    -- Template reference
    template_id UUID,
    template_name VARCHAR(255),
    
    -- Metadata
    word_count INTEGER DEFAULT 0,
    estimated_duration INTEGER DEFAULT 0,
    tags JSONB DEFAULT '[]'::jsonb,
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- AI generation info
    ai_model VARCHAR(50),
    prompt_used TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for scripts
CREATE INDEX idx_scripts_user_id ON scripts(user_id);
CREATE INDEX idx_scripts_status ON scripts(status);
CREATE INDEX idx_scripts_created_at ON scripts(created_at DESC);

-- ============================================
-- 3. IDEAS TABLE
-- ============================================
CREATE TABLE ideas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Content
    title VARCHAR(500) NOT NULL,
    description TEXT,
    
    -- Source tracking
    source VARCHAR(50) DEFAULT 'manual',
    source_url TEXT,
    source_data JSONB DEFAULT '{}'::jsonb,
    
    -- Status & priority
    status VARCHAR(30) DEFAULT 'new',
    priority INTEGER DEFAULT 0,
    
    -- Organization
    tags JSONB DEFAULT '[]'::jsonb,
    category VARCHAR(100),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for ideas
CREATE INDEX idx_ideas_user_id ON ideas(user_id);
CREATE INDEX idx_ideas_status ON ideas(status);
CREATE INDEX idx_ideas_priority ON ideas(priority DESC);
CREATE INDEX idx_ideas_created_at ON ideas(created_at DESC);
CREATE INDEX idx_ideas_source ON ideas(source);

-- ============================================
-- AUTO-UPDATE TRIGGER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
DROP TRIGGER IF EXISTS update_videos_updated_at ON videos;
CREATE TRIGGER update_videos_updated_at
    BEFORE UPDATE ON videos
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_scripts_updated_at ON scripts;
CREATE TRIGGER update_scripts_updated_at
    BEFORE UPDATE ON scripts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ideas_updated_at ON ideas;
CREATE TRIGGER update_ideas_updated_at
    BEFORE UPDATE ON ideas
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- Enables policies so users see only their own data
-- ============================================

ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;

-- Videos policies
DROP POLICY IF EXISTS "Users can view own videos" ON videos;
CREATE POLICY "Users can view own videos" ON videos
    FOR SELECT USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can insert own videos" ON videos;
CREATE POLICY "Users can insert own videos" ON videos
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can update own videos" ON videos;
CREATE POLICY "Users can update own videos" ON videos
    FOR UPDATE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can delete own videos" ON videos;
CREATE POLICY "Users can delete own videos" ON videos
    FOR DELETE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

-- Scripts policies
DROP POLICY IF EXISTS "Users can view own scripts" ON scripts;
CREATE POLICY "Users can view own scripts" ON scripts
    FOR SELECT USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can insert own scripts" ON scripts;
CREATE POLICY "Users can insert own scripts" ON scripts
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can update own scripts" ON scripts;
CREATE POLICY "Users can update own scripts" ON scripts
    FOR UPDATE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can delete own scripts" ON scripts;
CREATE POLICY "Users can delete own scripts" ON scripts
    FOR DELETE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

-- Ideas policies
DROP POLICY IF EXISTS "Users can view own ideas" ON ideas;
CREATE POLICY "Users can view own ideas" ON ideas
    FOR SELECT USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can insert own ideas" ON ideas;
CREATE POLICY "Users can insert own ideas" ON ideas
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can update own ideas" ON ideas;
CREATE POLICY "Users can update own ideas" ON ideas
    FOR UPDATE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "Users can delete own ideas" ON ideas;
CREATE POLICY "Users can delete own ideas" ON ideas
    FOR DELETE USING (auth.uid()::text = user_id::text OR user_id::text = current_setting('app.current_user_id', true));

-- ============================================
-- VERIFICATION
-- ============================================
SELECT table_name, column_name 
FROM information_schema.columns 
WHERE table_name IN ('videos', 'scripts', 'ideas') 
AND column_name = 'user_id';
