/**
 * Referral System
 * Handles referral code generation, application, and stats
 */

import { supabase } from './supabase';
import { sendReferralEmail } from './email';

// Reward amounts
const REFERRER_REWARD = 25;
const REFEREE_REWARD = 10;

/**
 * Generate a unique referral code for a user
 * Format: FIRSTNAME-XXXX (e.g. SALMAN-X7K2)
 */
export async function generateReferralCode(userId) {
    if (!supabase) {
        console.error('[Referral] Supabase not configured');
        return null;
    }

    // Check if user already has a code
    const existing = await getReferralCode(userId);
    if (existing) return existing;

    // Get user's name for the code prefix
    const { data: user, error: userError } = await supabase
        .from('users')
        .select('first_name, fullname')
        .eq('id', userId)
        .single();

    if (userError) {
        console.error('[Referral] Failed to fetch user for code generation:', userError);
    }

    const name = user?.first_name || user?.fullname?.split(' ')[0] || 'USER';
    const prefix = name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'USER';

    // Generate unique code with retries
    let code = null;
    let attempts = 0;
    let lastError = null;

    while (!code && attempts < 5) {
        const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const candidate = `${prefix}-${suffix}`;

        const { error } = await supabase
            .from('referral_codes')
            .insert({ user_id: userId, code: candidate });

        if (!error) {
            code = candidate;
            console.log(`[Referral] Generated code ${candidate} for user ${userId}`);
        } else {
            lastError = error;
            console.error(`[Referral] Insert attempt ${attempts + 1} failed:`, error.message, error.details, error.hint);
        }
        attempts++;
    }

    if (!code) {
        console.error(`[Referral] Failed to generate code after ${attempts} attempts. Last error:`, lastError);
    }

    return code;
}

/**
 * Get a user's existing referral code
 */
export async function getReferralCode(userId) {
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('referral_codes')
        .select('code')
        .eq('user_id', userId)
        .single();

    if (error && error.code !== 'PGRST116') {
        // PGRST116 = "no rows returned" which is expected for new users
        console.error('[Referral] Error fetching referral code:', error.message);
    }

    return data?.code || null;
}

/**
 * Get or create a referral code for a user
 */
export async function getOrCreateReferralCode(userId) {
    const existing = await getReferralCode(userId);
    if (existing) return existing;
    return generateReferralCode(userId);
}

/**
 * Look up a referral code and return the referrer's user ID
 */
export async function lookupReferralCode(code) {
    if (!supabase || !code) return null;

    const { data } = await supabase
        .from('referral_codes')
        .select('user_id')
        .eq('code', code.toUpperCase().trim())
        .single();

    return data?.user_id || null;
}

/**
 * Apply a referral: record it, award credits, send email
 */
export async function applyReferral(referrerId, referredId, code) {
    if (!supabase) return { success: false, error: 'Database not configured' };

    // Prevent self-referral (use String comparison for type safety)
    if (String(referrerId) === String(referredId)) {
        return { success: false, error: 'Cannot refer yourself' };
    }

    // Check if this referred user already has a referral
    const { data: existing } = await supabase
        .from('referrals')
        .select('id')
        .eq('referred_id', referredId)
        .single();

    if (existing) {
        return { success: false, error: 'User already has a referral' };
    }

    // Record the referral
    const { error: insertError } = await supabase
        .from('referrals')
        .insert({
            referrer_id: referrerId,
            referred_id: referredId,
            referral_code: code,
            status: 'completed',
            reward_given: true,
            referrer_notified: false
        });

    if (insertError) {
        console.error('[Referral] Failed to record referral:', insertError);
        return { success: false, error: 'Failed to record referral' };
    }

    // Award credits atomically using user_tokens table
    try {
        // +25 for referrer
        const { error: referrerError } = await supabase.rpc('increment_balance', {
            uid: referrerId,
            amount: REFERRER_REWARD
        });

        if (referrerError) {
            // Fallback: direct update if RPC not set up yet
            console.warn(`[Referral] RPC failed, using fallback:`, referrerError.message);
            const { data: referrerTokens } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', referrerId)
                .single();

            if (referrerTokens) {
                await supabase
                    .from('user_tokens')
                    .update({ balance: referrerTokens.balance + REFERRER_REWARD })
                    .eq('user_id', referrerId);
            }
        }
        console.log(`[Referral] +${REFERRER_REWARD} credits to referrer ${referrerId}`);

        // +10 for referee
        const { error: refereeError } = await supabase.rpc('increment_balance', {
            uid: referredId,
            amount: REFEREE_REWARD
        });

        if (refereeError) {
            // Fallback: direct update if RPC not set up yet
            const { data: refereeTokens } = await supabase
                .from('user_tokens')
                .select('balance')
                .eq('user_id', referredId)
                .single();

            if (refereeTokens) {
                await supabase
                    .from('user_tokens')
                    .update({ balance: refereeTokens.balance + REFEREE_REWARD })
                    .eq('user_id', referredId);
            }
        }
        console.log(`[Referral] +${REFEREE_REWARD} credits to referee ${referredId}`);
    } catch (creditError) {
        console.error('[Referral] Error awarding credits:', creditError);
    }

    // Send email notification to referrer (async, don't block)
    sendReferralNotification(referrerId, referredId, code).catch(err => {
        console.error('[Referral] Failed to send referral email:', err);
    });

    return { success: true, referrerReward: REFERRER_REWARD, refereeReward: REFEREE_REWARD };
}

/**
 * Send referral notification email (internal helper)
 */
async function sendReferralNotification(referrerId, referredId, code) {
    if (!supabase) return;

    console.log(`[Referral Email] Starting notification for referrer ${referrerId}`);

    // Get both users' info
    const [referrerResult, referredResult] = await Promise.all([
        supabase.from('users').select('first_name, fullname, username').eq('id', referrerId).single(),
        supabase.from('users').select('first_name, fullname').eq('id', referredId).single()
    ]);

    const referrerName = referrerResult.data?.first_name || referrerResult.data?.fullname || 'there';
    const referredName = referredResult.data?.first_name || referredResult.data?.fullname || 'Someone';
    const referrerEmail = referrerResult.data?.username; // encrypted — need to decrypt

    console.log(`[Referral Email] referrerName=${referrerName}, referredName=${referredName}, hasEmail=${!!referrerEmail}`);

    if (!referrerEmail) {
        console.error('[Referral Email] No email found for referrer, skipping');
        return;
    }

    const stats = await getReferralStats(referrerId);

    try {
        await sendReferralEmail({
            referrerName,
            referredName,
            referrerEmail, // Will be decrypted in email.js
            totalReferrals: stats.totalReferrals,
            totalCreditsEarned: stats.totalCreditsEarned
        });
        console.log(`[Referral Email] ✅ Email sent successfully`);

        // Mark as notified
        await supabase
            .from('referrals')
            .update({ referrer_notified: true })
            .eq('referrer_id', referrerId)
            .eq('referred_id', referredId);
    } catch (err) {
        console.error('[Referral Email] ❌ Email send failed:', err.message || err);
    }
}

/**
 * Get referral stats for a user
 */
export async function getReferralStats(userId) {
    if (!supabase) return { totalReferrals: 0, totalCreditsEarned: 0, referrals: [] };

    const { data: referrals, error } = await supabase
        .from('referrals')
        .select('*, referred:referred_id(first_name, fullname, created_at)')
        .eq('referrer_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching referral stats:', error);
        return { totalReferrals: 0, totalCreditsEarned: 0, referrals: [] };
    }

    return {
        totalReferrals: referrals?.length || 0,
        totalCreditsEarned: (referrals?.length || 0) * REFERRER_REWARD,
        referrals: referrals || []
    };
}

/**
 * Get all referrals (admin)
 */
export async function getAllReferrals() {
    if (!supabase) return [];

    const { data, error } = await supabase
        .from('referrals')
        .select(`
            *,
            referrer:referrer_id(id, first_name, fullname),
            referred:referred_id(id, first_name, fullname, created_at)
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching all referrals:', error);
        return [];
    }

    return data || [];
}

/**
 * Get admin stats
 */
export async function getAdminReferralStats() {
    if (!supabase) return {};

    const { data: allReferrals } = await supabase
        .from('referrals')
        .select('*');

    const total = allReferrals?.length || 0;

    // This month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const thisMonth = allReferrals?.filter(r => r.created_at >= startOfMonth).length || 0;

    // Total credits awarded
    const totalCredits = total * (REFERRER_REWARD + REFEREE_REWARD);

    // Top referrers
    const referrerCounts = {};
    allReferrals?.forEach(r => {
        referrerCounts[r.referrer_id] = (referrerCounts[r.referrer_id] || 0) + 1;
    });

    // Get top referrer details
    const topReferrerIds = Object.entries(referrerCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([id]) => id);

    let topReferrers = [];
    if (topReferrerIds.length > 0) {
        const { data: users } = await supabase
            .from('users')
            .select('id, first_name, fullname')
            .in('id', topReferrerIds);

        topReferrers = topReferrerIds.map(id => {
            const user = users?.find(u => String(u.id) === String(id));
            return {
                userId: id,
                name: user?.first_name || user?.fullname || 'Unknown',
                referrals: referrerCounts[id],
                creditsEarned: referrerCounts[id] * REFERRER_REWARD
            };
        });
    }

    // Conversion stats
    const subscribed = allReferrals?.filter(r => r.status === 'subscribed').length || 0;
    const conversionRate = total > 0 ? Math.round((subscribed / total) * 100) : 0;

    return {
        total,
        thisMonth,
        totalCredits,
        subscribed,
        conversionRate,
        topReferrers
    };
}

/**
 * Update referral notes/status (admin)
 */
export async function updateReferral(referralId, updates) {
    if (!supabase) return { success: false };

    const { error } = await supabase
        .from('referrals')
        .update(updates)
        .eq('id', referralId);

    return { success: !error, error: error?.message };
}
