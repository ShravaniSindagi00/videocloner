/**
 * Credit System Utilities
 * Core functions for managing user credits
 */

import { supabase } from './supabase';

// DEPRECATED: These costs are NOT used by the actual deduction system.
// The active cost registry is TOKEN_COSTS in lib/tokens/costs.js
// Keeping for reference only.
export const CREDIT_COSTS = {
    youtube_analysis: 2,
    instagram_analysis: 3,
    tiktok_analysis: 3,
    youtube_transcript: 1,
    instagram_transcript: 2,
    tiktok_transcript: 2,
    script_generation: 5,
    viral_dna_analysis: 2,
    keyword_research: 1,
    competitor_search: 2,
    content_ideas: 1,
    seo_blog: 10
};

/**
 * Get user's current credit balance
 * Reads from user_tokens (single source of truth)
 */
export async function getCredits(userId) {
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('user_tokens')
        .select('balance')
        .eq('user_id', userId)
        .single();

    if (error) {
        console.error('Error fetching credits from user_tokens:', error);
        return null;
    }

    return { balance: data?.balance || 0 };
}

/**
 * Get user's subscription info
 */
export async function getSubscription(userId) {
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (error) {
        console.error('Error fetching subscription:', error);
        return null;
    }

    return data;
}

/**
 * Check if user has enough credits for an action
 * Uses TOKEN_COSTS from the active cost registry
 */
export async function hasCredits(userId, action) {
    const { TOKEN_COSTS } = await import('./tokens/costs');
    const cost = TOKEN_COSTS[action] || CREDIT_COSTS[action] || 0;
    const credits = await getCredits(userId);

    if (!credits) return false;
    return credits.balance >= cost;
}

/**
 * Use credits for an action
 * Returns { success, newBalance, error }
 * NOTE: Prefer using deductTokens from lib/tokens/deductTokens.js instead
 */
export async function useCredits(userId, action, metadata = {}) {
    if (!supabase) {
        return { success: false, error: 'Database not configured' };
    }

    const { TOKEN_COSTS } = await import('./tokens/costs');
    const cost = TOKEN_COSTS[action] || CREDIT_COSTS[action];
    if (!cost) {
        return { success: false, error: `Unknown action: ${action}` };
    }

    const credits = await getCredits(userId);
    if (!credits || credits.balance < cost) {
        return {
            success: false,
            error: 'Insufficient credits',
            required: cost,
            available: credits?.balance || 0
        };
    }

    // Atomic decrement via RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
        uid: userId,
        amount: -cost
    });

    if (rpcError) {
        console.error('Error decrementing credits via RPC:', rpcError);
        return { success: false, error: 'Failed to deduct credits' };
    }

    // Fetch updated balance
    const updated = await getCredits(userId);
    const newBalance = updated?.balance || 0;

    // Log transaction
    await supabase.from('token_transactions').insert({
        user_id: userId,
        amount: -cost,
        action,
        description: `Used ${cost} credits for ${action}`,
        created_at: new Date().toISOString()
    });

    return {
        success: true,
        newBalance,
        cost
    };
}

/**
 * Add credits to user account
 * Uses atomic increment_balance RPC
 */
export async function addCredits(userId, amount, reason = 'manual') {
    if (!supabase) {
        return { success: false, error: 'Database not configured' };
    }

    // Atomic increment via RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
        uid: userId,
        amount: amount
    });

    if (rpcError) {
        console.error('Error adding credits via RPC:', rpcError);
        return { success: false, error: 'Failed to add credits' };
    }

    // Fetch updated balance
    const updated = await getCredits(userId);
    const newBalance = updated?.balance || 0;

    // Log transaction
    await supabase.from('token_transactions').insert({
        user_id: userId,
        amount: amount,
        action: reason,
        description: `Added ${amount} credits (${reason})`,
        created_at: new Date().toISOString()
    });

    return { success: true, newBalance };
}

/**
 * Initialize credits for new user
 */
export async function initializeUserCredits(userId, tier = 'free') {
    if (!supabase) return { success: false };

    const tierAllowances = {
        free: 20,
        starter: 175,
        pro: 500,
        agency: 1500
    };

    const allowance = tierAllowances[tier] || 20;

    // Create subscription
    await supabase.from('subscriptions').upsert({
        user_id: userId,
        tier,
        status: 'active'
    }, { onConflict: 'user_id' });

    // Create credits
    await supabase.from('credits').upsert({
        user_id: userId,
        balance: allowance,
        monthly_allowance: allowance
    }, { onConflict: 'user_id' });

    // Log initial credits
    await supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: allowance,
        action: 'initial_signup',
        description: `Welcome credits for ${tier} tier`
    });

    return { success: true, balance: allowance };
}

/**
 * Get user's transaction history
 * Reads from token_transactions (primary) with fallback to credit_transactions
 */
export async function getTransactionHistory(userId, limit = 20) {
    if (!supabase) return [];

    // Try token_transactions first (primary)
    const { data, error } = await supabase
        .from('token_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (!error && data && data.length > 0) {
        return data;
    }

    // Fallback to credit_transactions (legacy)
    const { data: legacyData, error: legacyError } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (legacyError) {
        console.error('Error fetching transactions:', legacyError);
        return [];
    }

    return legacyData;
}
