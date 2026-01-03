-- ============================================
-- VIDEO CLONER - CREDIT SYSTEM MIGRATION
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. SUBSCRIPTIONS TABLE
-- Tracks what plan each user is on
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier VARCHAR(20) NOT NULL DEFAULT 'free',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    current_period_start TIMESTAMPTZ DEFAULT NOW(),
    current_period_end TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 2. CREDITS TABLE
-- Current credit balance per user
CREATE TABLE IF NOT EXISTS credits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance INTEGER NOT NULL DEFAULT 20,
    monthly_allowance INTEGER NOT NULL DEFAULT 20,
    last_refill_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 3. CREDIT TRANSACTIONS TABLE
-- Audit log of all credit movements
CREATE TABLE IF NOT EXISTS credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user 
    ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created 
    ON credit_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user 
    ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_credits_user 
    ON credits(user_id);

-- 4. ADD EMAIL TO USERS (optional but recommended)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS email VARCHAR(255);

-- 5. UPDATE FUNCTION - Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_credits_updated_at ON credits;
CREATE TRIGGER update_credits_updated_at
    BEFORE UPDATE ON credits
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 6. INITIALIZE CREDITS FOR EXISTING USERS
-- This gives all current users the free tier with 20 credits
INSERT INTO subscriptions (user_id, tier, status)
SELECT id, 'free', 'active' FROM users
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO credits (user_id, balance, monthly_allowance)
SELECT id, 20, 20 FROM users
ON CONFLICT (user_id) DO NOTHING;

-- ============================================
-- VERIFICATION: Check tables were created
-- ============================================
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('subscriptions', 'credits', 'credit_transactions');
