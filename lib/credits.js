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
        .maybeSingle();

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
    await supabase.from('credit_transactions').insert({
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
    await supabase.from('credit_transactions').insert({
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
 * Idempotent: checks for existing initialization before proceeding.
 */
export async function initializeUserCredits(userId, tier = 'free') {
    if (!supabase) return { success: false };

    // 1. Check if already initialized by looking for 'initial_signup' transaction
    const { data: existingTx } = await supabase
        .from('credit_transactions')
        .select('id')
        .eq('user_id', userId)
        .eq('action', 'initial_signup')
        .maybeSingle();

    if (existingTx) {
        console.log(`[Init] User ${userId} already initialized, skipping.`);
        return { success: true, alreadyInitialized: true };
    }

    const tierAllowances = {
        free: 20,
        starter: 175,
        pro: 500,
        agency: 1500
    };

    const allowance = tierAllowances[tier] || 20;

    // 2. Ensure user_tokens entry exists
    await supabase.from('user_tokens').upsert({
        user_id: userId,
        balance: allowance,
        updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });

    // 3. Create/update subscription record
    await supabase.from('subscriptions').upsert({
        user_id: userId,
        tier,
        status: 'active',
        updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });

<<<<<<< Updated upstream
    // Create credits with last_refill_at
=======
    // 4. Create credits record for refill tracking
>>>>>>> Stashed changes
    await supabase.from('credits').upsert({
        user_id: userId,
        balance: allowance,
        monthly_allowance: allowance,
<<<<<<< Updated upstream
        last_refill_at: new Date().toISOString()
=======
        last_refill_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
>>>>>>> Stashed changes
    }, { onConflict: 'user_id' });

    // 5. Log initial credits
    await supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: allowance,
        action: 'initial_signup',
        description: `Welcome credits for ${tier} tier`
    });

    console.log(`[Init] User ${userId} initialized with ${allowance} credits (${tier} tier).`);
    return { success: true, balance: allowance };
}

/**
 * Get user's transaction history
 * Reads from credit_transactions (primary)
 */
export async function getTransactionHistory(userId, limit = 20) {
    if (!supabase) return [];

    const { data, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (!error && data && data.length > 0) {
        return data;
    }

    return [];
}

/**
<<<<<<< Updated upstream
 * Check and perform monthly credit refill
 * Triggered on login or subscription refresh
 */
export async function checkAndRefillCredits(userId) {
    if (!supabase) {
        console.error('[Credits] Supabase not initialized!');
        return { success: false, error: 'Database not configured' };
    }

    try {
        // 1. Get current subscription tier and status
        const subscription = await getSubscription(userId);
        
        // Stop all refills if the subscription is canceled or currently canceling
        if (subscription?.status === 'canceled' || subscription?.status === 'canceling') {
            console.log(`[Refill Check] Skipping refill for user ${userId} (status: ${subscription.status})`);
            return { success: true, refilled: false, reason: 'Subscription inactive' };
        }
        
        const tier = subscription?.tier || 'free';
        console.log(`[Refill Check] User ${userId} status: ${subscription?.status}, tier: ${tier}`);

        // 2. Get refill metadata from credits table
        const { data: creditInfo, error: creditError } = await supabase
            .from('credits')
            .select('last_refill_at, monthly_allowance')
            .eq('user_id', userId)
            .maybeSingle();

        console.log(`[Refill Check] Fetch result for user ${userId}:`, { creditInfo, creditError });

        // If no credit record exists, initialize it
        if (creditError || !creditInfo) {
            console.log(`[Refill] Initializing credits for user ${userId}`);
            return await initializeUserCredits(userId, tier);
        }

        // 3. Check if refill is due (exactly 30 days since last refill)
        const lastRefillAt = creditInfo.last_refill_at ? new Date(creditInfo.last_refill_at) : new Date(0);
        const now = new Date();
        const diffInDays = (now - lastRefillAt) / (1000 * 60 * 60 * 24);

        const tierAllowances = {
            free: 20,
            starter: 175,
            pro: 500,
            agency: 1500
        };
        const allowance = tierAllowances[tier] || 20;
        
        // Refill if 30 days passed OR if the user has upgraded to a higher allowance
        const isUpgrade = allowance > (creditInfo.monthly_allowance || 0);
        const isTimeDue = diffInDays >= 30;

        if (isTimeDue || isUpgrade) {
            console.log(`[Refill] User ${userId}: ${isUpgrade ? 'UPGRADE detected' : '30-day timer'}. Refilling to ${allowance} (${tier}).`);

            // Perform additive refill (carry-forward)
            // Step A: Add to user_tokens (the source of truth for balance)
            const refillResult = await addCredits(userId, allowance, 'monthly_refill');
            
            if (!refillResult.success) throw new Error(refillResult.error);

            // Step B: Update credits metadata
            await supabase.from('credits').update({
                balance: refillResult.newBalance,
                last_refill_at: now.toISOString(),
                monthly_allowance: allowance
            }).eq('user_id', userId);

            return { success: true, refilled: true, newBalance: refillResult.newBalance };
        }

        return { success: true, refilled: false };
    } catch (err) {
        console.error('[Refill] Error during credit check:', err);
        return { success: false, error: err.message };
=======
 * Automated Monthly Credit Refill (Lazy)
 * To be called on user interaction (login, refresh).
 */
export async function checkAndRefillCredits(userId) {
    if (!supabase || !userId) return;

    try {
        // 1. Get current subscription and credit info
        const [subscription, creditInfo] = await Promise.all([
            getSubscription(userId),
            supabase.from('credits').select('*').eq('user_id', userId).maybeSingle()
        ]);

        // 2. Handle missing credit record (First-time initialization)
        if (!creditInfo.data) {
            console.log(`[Refill] No credit record for user ${userId}, initializing...`);
            await initializeUserCredits(userId, subscription?.tier || 'free');
            return;
        }

        const { last_refill_at, monthly_allowance: lastAllowance } = creditInfo.data;
        
        // 3. Handle cancellation/canceling status
        // STRICT SAFEGUARD: No refills for canceled or canceling accounts
        const isCanceled = ['canceled', 'canceling'].includes(subscription?.status);
        if (isCanceled) {
            console.log(`[Refill Check] User ${userId} subscription is ${subscription.status}, blocking refill.`);
            return;
        }

        // 4. Determine current tier and expected allowance
        const tier = subscription?.tier || 'free';
        const tierAllowances = { free: 20, starter: 175, pro: 500, agency: 1500 };
        const currentExpectedAllowance = tierAllowances[tier] || 20;

        // 5. Check for Tier Upgrade (Immediate refinement)
        // If current allowance is higher than what they got last time, refill immediately
        const isUpgrade = currentExpectedAllowance > (lastAllowance || 0);
        
        // 6. Check for 30-day window
        const now = new Date();
        const lastRefill = last_refill_at ? new Date(last_refill_at) : new Date(0);
        const daysSinceLastRefill = (now - lastRefill) / (1000 * 60 * 60 * 24);
        const shouldRefillByTime = daysSinceLastRefill >= 30;

        if (shouldRefillByTime || isUpgrade) {
            const reason = isUpgrade ? 'subscription_upgrade' : 'monthly_refill';
            const logMsg = isUpgrade 
                ? `[Refill] 🔥 Immediate upgrade refill for user ${userId}: ${lastAllowance} -> ${currentExpectedAllowance}`
                : `[Refill] 📅 30-day window reached for user ${userId} (+${currentExpectedAllowance})`;
            
            console.log(logMsg);

            // ATOMIC UPDATE: Add allowance to current balance (additive carry-forward)
            await addCredits(userId, currentExpectedAllowance, reason);

            // Update credits metadata
            await supabase.from('credits').update({
                last_refill_at: now.toISOString(),
                monthly_allowance: currentExpectedAllowance,
                updated_at: now.toISOString()
            }).eq('user_id', userId);

            console.log(`[Refill] ✅ User ${userId} refill complete: +${currentExpectedAllowance} credits.`);
        }
    } catch (error) {
        console.error(`[Refill Check Error] User ${userId}:`, error);
>>>>>>> Stashed changes
    }
}
