/**
 * Credit System Utilities
 * Core functions for managing user credits
 */

import { supabase } from './supabase';

// Credit costs for each action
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
 */
export async function getCredits(userId) {
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('credits')
        .select('balance, monthly_allowance, last_refill_at')
        .eq('user_id', userId)
        .single();

    if (error) {
        console.error('Error fetching credits:', error);
        return null;
    }

    return data;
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
 */
export async function hasCredits(userId, action) {
    const cost = CREDIT_COSTS[action] || 0;
    const credits = await getCredits(userId);

    if (!credits) return false;
    return credits.balance >= cost;
}

/**
 * Use credits for an action
 * Returns { success, newBalance, error }
 */
export async function useCredits(userId, action, metadata = {}) {
    if (!supabase) {
        return { success: false, error: 'Database not configured' };
    }

    const cost = CREDIT_COSTS[action];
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

    const newBalance = credits.balance - cost;

    // Deduct credits
    const { error: updateError } = await supabase
        .from('credits')
        .update({ balance: newBalance })
        .eq('user_id', userId);

    if (updateError) {
        console.error('Error updating credits:', updateError);
        return { success: false, error: 'Failed to deduct credits' };
    }

    // Log transaction
    await supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: -cost,
        action,
        description: `Used ${cost} credits for ${action}`,
        metadata
    });

    return {
        success: true,
        newBalance,
        cost
    };
}

/**
 * Add credits to user account
 */
export async function addCredits(userId, amount, reason = 'manual') {
    if (!supabase) {
        return { success: false, error: 'Database not configured' };
    }

    const credits = await getCredits(userId);
    if (!credits) {
        return { success: false, error: 'User credits not found' };
    }

    const newBalance = credits.balance + amount;

    const { error: updateError } = await supabase
        .from('credits')
        .update({ balance: newBalance })
        .eq('user_id', userId);

    if (updateError) {
        console.error('Error adding credits:', updateError);
        return { success: false, error: 'Failed to add credits' };
    }

    // Log transaction
    await supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: amount,
        action: reason,
        description: `Added ${amount} credits (${reason})`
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
 */
export async function getTransactionHistory(userId, limit = 20) {
    if (!supabase) return [];

    const { data, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching transactions:', error);
        return [];
    }

    return data;
}
