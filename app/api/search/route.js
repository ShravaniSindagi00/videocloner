import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { TOKEN_COSTS } from '@/lib/tokens/costs';
import { parseQuery } from '@/lib/search/queryParser';
import { generateSerperQueries, generateModashQuery } from '@/lib/search/queryGenerator';
import { parseSerperResults, generateAvatarPlaceholder, parseModashResults } from '@/lib/search/serperParser';
import { perplexity } from '@/lib/perplexity';

const SERPER_API_KEY = process.env.SERPER_API_KEY;
const SCRAPECREATORS_API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const mode = searchParams.get('mode'); // 'perplexity' = AI discovery, 'smart' = Serper, 'enhanced' = Modash, 'direct' = handle lookup

    if (!query) {
        return Response.json({ error: 'Query parameter required' }, { status: 400 });
    }

    // --- Token Deduction Logic ---
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    const payload = await verifyToken(token);

    if (!payload || !(payload.sub || payload.id)) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = payload.sub || payload.id;
    const SEARCH_COST = TOKEN_COSTS.DISCOVERY_SEARCH || 5;

    // Check balance
    const { data: tokenData, error: tokenErr } = await supabase
        .from('user_tokens')
        .select('balance')
        .eq('user_id', userId)
        .single();

    const currentBalance = tokenData?.balance || 0;

    if (currentBalance < SEARCH_COST) {
        return Response.json(
            { error: 'Insufficient tokens', required: SEARCH_COST, available: currentBalance },
            { status: 402 }
        );
    }

    // Deduct tokens via RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
        uid: userId,
        amount: -SEARCH_COST
    });

    if (rpcError) {
        return Response.json({ error: 'Failed to deduct tokens' }, { status: 500 });
    }

    // Get new balance
    const { data: updatedTokens } = await supabase
        .from('user_tokens')
        .select('balance')
        .eq('user_id', userId)
        .single();

    const newBalance = updatedTokens?.balance ?? (currentBalance - SEARCH_COST);

    // Log transaction
    await supabase.from('token_transactions').insert({
        user_id: userId,
        action: 'DISCOVERY_SEARCH',
        amount: -SEARCH_COST,
        balance_after: newBalance,
        description: `Discovery search for "${query}" (mode: ${mode})`,
        created_at: new Date().toISOString()
    });
    // --- End Token Deduction Logic ---

    // Parse the query into topic + location
    const parsedQuery = parseQuery(query);
    console.log('[Search] Parsed query:', parsedQuery);

    const allProfiles = [];
    const errors = [];
    let modashListings = [];

    if (mode === 'perplexity') {
        // ============================================
        // PERPLEXITY AI-POWERED DISCOVERY (Single System)
        // + Lightweight Verification for real avatars & accurate stats
        // ============================================

        const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;
        if (!PERPLEXITY_API_KEY) {
            console.warn('[Search] PERPLEXITY_API_KEY not set, falling back to smart mode');
        } else {
            try {
                console.log(`[Search] Using Perplexity discovery for: "${query}"`);

                // Run parallel searches for each platform to maximize results
                const platforms = ['youtube', 'instagram', 'tiktok'];
                const searchPromises = platforms.map(p => perplexity.discoverCreators(query, p, parsedQuery.location));

                const results = await Promise.allSettled(searchPromises);

                let allCreators = [];
                let allCitations = [];

                results.forEach((result, index) => {
                    if (result.status === 'fulfilled') {
                        allCreators.push(...result.value.creators);
                        allCitations.push(...result.value.citations);
                    } else {
                        console.error(`[Search] Perplexity failed for ${platforms[index]}:`, result.reason);
                    }
                });

                // Deduplicate by ID (platform-handle)
                const uniqueCreators = Array.from(new Map(allCreators.map(item => [item.id, item])).values());

                console.log(`[Search] Perplexity returned ${uniqueCreators.length} unique creators (from ${allCreators.length} total), ${allCitations.length} citations`);

                // ── Lightweight Verification Pass ──
                // Limit verification to top 50 to avoid massive API spikes if result count is huge
                const creatorsToVerify = uniqueCreators.slice(0, 50);

                // For each creator, try to fetch real avatar + accurate stats.
                // If enrichment fails for any creator, we keep Perplexity's data (no discard).
                const enrichmentPromises = creatorsToVerify.map(async (profile) => {
                    try {
                        if (profile.platform === 'instagram') {
                            const enriched = await enrichInstagramProfile(profile.handle);
                            if (enriched) {
                                profile.followers = enriched.followers || profile.followers;
                                profile.avatar = enriched.avatar || profile.avatar;
                                profile.name = enriched.name || profile.name;

                                // Only overwrite description if Perplexity didn't give us a rich analysis
                                if (!profile.attributes?.description && enriched.description && enriched.description.length > 20) {
                                    profile.description = enriched.description;
                                }

                                profile.id = enriched.id || profile.id;
                                profile.provenance = 'perplexity+verified';
                            }
                        } else if (profile.platform === 'tiktok') {
                            const enriched = await enrichTikTokProfile(profile.handle);
                            if (enriched) {
                                profile.followers = enriched.followers || profile.followers;
                                profile.avatar = enriched.avatar || profile.avatar;
                                profile.name = enriched.name || profile.name;

                                if (!profile.attributes?.description && enriched.description && enriched.description.length > 20) {
                                    profile.description = enriched.description;
                                }

                                profile.id = enriched.id || profile.id;
                                profile.provenance = 'perplexity+verified';
                            }
                        } else if (profile.platform === 'youtube') {
                            const enriched = await enrichYouTubeChannel(profile.handle);
                            if (enriched) {
                                profile.followers = enriched.subscribers || profile.followers;
                                profile.views = enriched.viewCount || profile.views;
                                profile.avatar = enriched.avatar || profile.avatar;
                                profile.name = enriched.name || profile.name;

                                if (!profile.attributes?.description && enriched.description && enriched.description.length > 20) {
                                    profile.description = enriched.description;
                                }

                                profile.id = enriched.id || profile.id;
                                profile.provenance = 'perplexity+verified';
                            }
                        }
                    } catch (e) {
                        // Enrichment failed — keep Perplexity's data as-is
                        console.log(`[Enrich] Skipping ${profile.handle} (${profile.platform}): ${e.message}`);
                    }

                    // Ensure avatar placeholder if still missing after enrichment
                    if (!profile.avatar) {
                        profile.avatar = generateAvatarPlaceholder(profile.handle, profile.platform);
                    }
                });

                await Promise.all(enrichmentPromises);

                // Ensure avatar placeholders for ALL creators (even those skipped by verification)
                uniqueCreators.forEach(c => {
                    if (!c.avatar) {
                        c.avatar = generateAvatarPlaceholder(c.handle, c.platform);
                    }
                });

                // Sort by followers
                uniqueCreators.sort((a, b) => (b.followers || 0) - (a.followers || 0));

                // Group by platform
                const byPlatform = {
                    instagram: uniqueCreators.filter(p => p.platform === 'instagram'),
                    tiktok: uniqueCreators.filter(p => p.platform === 'tiktok'),
                    youtube: uniqueCreators.filter(p => p.platform === 'youtube')
                };

                const verifiedCount = uniqueCreators.filter(c => c.provenance === 'perplexity+verified').length;
                console.log(`[Search] Verification complete: ${verifiedCount}/${uniqueCreators.length} verified`);

                return Response.json({
                    results: uniqueCreators,
                    byPlatform,
                    modashListings: [],
                    newBalance,
                    meta: {
                        query,
                        parsedQuery: {
                            topic: parsedQuery.topic,
                            location: parsedQuery.location,
                            hasLocation: parsedQuery.hasLocation
                        },
                        count: uniqueCreators.length,
                        breakdown: {
                            instagram: byPlatform.instagram.length,
                            tiktok: byPlatform.tiktok.length,
                            youtube: byPlatform.youtube.length,
                            modash: 0
                        },
                        verified: verifiedCount,
                        citations: allCitations,
                        errors: [],
                        mode: 'perplexity'
                    }
                });
            } catch (e) {
                console.error('[Search] Perplexity discovery failed, falling back to Serper:', e.message);
                errors.push(`perplexity: ${e.message}`);
                // Fall through to smart mode below
            }
        }
    }

    if (mode === 'enhanced') {
        // ============================================
        // MODASH-ENHANCED INSTAGRAM DISCOVERY
        // ============================================

        if (!SERPER_API_KEY) {
            return Response.json({
                error: 'Serper API key not configured. Add SERPER_API_KEY to .env.local'
            }, { status: 503 });
        }

        // Search Modash for curated influencer listings
        const modashQuery = generateModashQuery(parsedQuery);
        console.log('[Search] Modash query:', modashQuery.query);

        try {
            const modashResults = await searchSerper(modashQuery.query);
            modashListings = parseModashResults(modashResults);
            console.log(`[Search] Found ${modashListings.length} Modash listings`);
        } catch (e) {
            console.error('[Search] Modash search failed:', e.message);
            errors.push(`modash: ${e.message}`);
        }

        // Also run normal Instagram search for direct results
        // Use generateSerperQueries but filter for Instagram only
        const queries = generateSerperQueries(parsedQuery).filter(q => q.platform === 'instagram');

        try {
            for (const q of queries) {
                const igResults = await searchSerper(q.query);
                const igProfiles = parseSerperResults(igResults, 'instagram');
                allProfiles.push(...igProfiles);
            }
        } catch (e) {
            errors.push(`instagram: ${e.message}`);
        }

    } else if (mode === 'smart') {
        // ============================================
        // SERPER-FIRST MULTI-PLATFORM DISCOVERY
        // ============================================

        if (!SERPER_API_KEY) {
            return Response.json({
                error: 'Serper API key not configured. Add SERPER_API_KEY to .env.local'
            }, { status: 503 });
        }

        // Generate queries for each platform (using multi-query strategy)
        const queries = generateSerperQueries(parsedQuery);
        console.log(`[Search] Generated ${queries.length} queries across platforms`);

        // Run all Serper searches in parallel
        const searchPromises = queries.map(async (q) => {
            try {
                // Determine result volume based on query type
                // Primary queries get 50 results (deep search), secondary get 20
                const numResults = q.type === 'primary' ? 50 : 20;

                const results = await searchSerper(q.query, numResults);
                const profiles = parseSerperResults(results, q.platform);
                console.log(`[Search] ${q.platform} (${q.type}): Found ${profiles.length} profiles from ${results.length} raw`);
                return profiles;
            } catch (e) {
                console.error(`[Search] ${q.platform} search failed:`, e.message);
                errors.push(`${q.platform}: ${e.message}`);
                return [];
            }
        });

        const resultsPerPlatform = await Promise.all(searchPromises);

        // Flatten all results
        for (const profiles of resultsPerPlatform) {
            allProfiles.push(...profiles);
        }

    } else {

        // ============================================
        // DIRECT HANDLE MODE (Legacy)
        // ============================================
        // For when user enters a specific handle like "@mrwhosetheboss"

        const handle = query.trim().replace('@', '');

        // Try to find across platforms
        const [igProfile, ttProfile] = await Promise.all([
            enrichInstagramProfile(handle),
            enrichTikTokProfile(handle)
        ]);

        if (igProfile) allProfiles.push({ ...igProfile, platform: 'instagram', handle });
        if (ttProfile) allProfiles.push({ ...ttProfile, platform: 'tiktok', handle });
    }

    // Deduplicate by handle (case-insensitive)
    const seen = new Map();
    const uniqueProfiles = [];

    for (const profile of allProfiles) {
        const key = `${profile.platform}-${profile.handle.toLowerCase()}`;
        if (!seen.has(key)) {
            seen.set(key, true);

            // Add avatar placeholder if missing
            if (!profile.avatar) {
                profile.avatar = generateAvatarPlaceholder(profile.handle, profile.platform);
            }

            uniqueProfiles.push(profile);
        }
    }

    // ============================================
    // ENRICH TOP RESULTS WITH FOLLOWER COUNTS
    // ============================================
    // ============================================
    // ENRICH TOP RESULTS WITH FOLLOWER COUNTS
    // ============================================
    // Expanded limit to cross-reference more profiles
    const enrichmentLimit = 75;

    // Prioritize enrichment: profiles with missing data first, then high-value ones
    // But simplistic slice is usually okay if we cover most of the result set
    const candidatesToEnrich = uniqueProfiles.slice(0, enrichmentLimit);

    // Mark candidates as "enrichment attempted"
    candidatesToEnrich.forEach(p => p.enrichmentAttempted = true);

    const enrichmentPromises = candidatesToEnrich.map(async (profile) => {
        try {
            if (profile.platform === 'instagram') {
                const enriched = await enrichInstagramProfile(profile.handle);
                if (enriched) {
                    // Only overwrite if enriched value exists
                    profile.followers = enriched.followers || profile.followers;
                    profile.avatar = enriched.avatar || profile.avatar;
                    profile.name = enriched.name || profile.name;
                    if (enriched.description && enriched.description.length > 20) {
                        profile.description = enriched.description;
                    }
                }
            } else if (profile.platform === 'tiktok') {
                const enriched = await enrichTikTokProfile(profile.handle);
                if (enriched) {
                    profile.followers = enriched.followers || profile.followers;
                    profile.avatar = enriched.avatar || profile.avatar;
                    profile.name = enriched.name || profile.name;
                    if (enriched.description && enriched.description.length > 20) {
                        profile.description = enriched.description;
                    }
                }
            } else if (profile.platform === 'youtube') {
                const enriched = await enrichYouTubeChannel(profile.handle);
                if (enriched) {
                    profile.followers = enriched.subscribers || profile.followers;
                    profile.views = enriched.viewCount || profile.views;
                    profile.avatar = enriched.avatar || profile.avatar;
                    profile.name = enriched.name || profile.name;
                    if (enriched.description && enriched.description.length > 20) {
                        profile.description = enriched.description;
                    }
                }
            }
        } catch (e) {
            console.log(`[Enrich] Failed for ${profile.handle}:`, e.message);
        }
    });


    await Promise.all(enrichmentPromises);

    // Clean up and finalize results
    const cleanedProfiles = uniqueProfiles
        .filter(p => {
            // Filter out profiles with no follower data...
            if (!p.followers || p.followers === 0) {
                // BUT only if we actually tried to enrich them/cross-reference them
                if (p.enrichmentAttempted) {
                    console.log(`[Filter] Removing ${p.handle} - cross-referenced and still no data`);
                    return false;
                } else {
                    // If we didn't enrich (reached limit), we sadly have to discard 
                    // because we can't show "0 followers" to the user
                    console.log(`[Filter] Removing ${p.handle} - limit reached, no data available`);
                    return false;
                }
            }
            return true;
        })
        .map(p => {
            // Clean up internal flags
            delete p.enrichmentAttempted;

            // Remove views field entirely for non-YouTube platforms
            if (p.platform !== 'youtube') {
                const { views, ...rest } = p;
                return rest;
            }
            // Ensure every profile has an id
            if (!p.id) {
                p.id = `${p.platform}-${p.handle}`;
            }
            return p;
        });

    // Sort by followers
    cleanedProfiles.sort((a, b) => (b.followers || 0) - (a.followers || 0));

    // Group by platform
    const byPlatform = {
        instagram: cleanedProfiles.filter(p => p.platform === 'instagram'),
        tiktok: cleanedProfiles.filter(p => p.platform === 'tiktok'),
        youtube: cleanedProfiles.filter(p => p.platform === 'youtube')
    };

    return Response.json({
        results: cleanedProfiles,
        byPlatform,
        modashListings, // Enhanced mode returns curated Modash pages
        newBalance,
        meta: {
            query,
            parsedQuery: {
                topic: parsedQuery.topic,
                location: parsedQuery.location,
                hasLocation: parsedQuery.hasLocation
            },
            count: cleanedProfiles.length,
            breakdown: {
                instagram: byPlatform.instagram.length,
                tiktok: byPlatform.tiktok.length,
                youtube: byPlatform.youtube.length,
                modash: modashListings.length
            },
            errors,
            mode
        }
    });
}


// ===== Region Detection (keyword-based) =====
const REGION_MAP = {
    // Multi-word (checked first, longest match wins)
    'abu dhabi': { location: 'Abu Dhabi, United Arab Emirates', gl: 'ae', hl: 'en' },
    'ras al khaimah': { location: 'Ras Al Khaimah, United Arab Emirates', gl: 'ae', hl: 'en' },
    'new york': { location: 'New York, United States', gl: 'us', hl: 'en' },
    'los angeles': { location: 'Los Angeles, California, United States', gl: 'us', hl: 'en' },
    'san francisco': { location: 'San Francisco, California, United States', gl: 'us', hl: 'en' },
    'ho chi minh': { location: 'Ho Chi Minh City, Vietnam', gl: 'vn', hl: 'en' },
    'hong kong': { location: 'Hong Kong', gl: 'hk', hl: 'en' },
    'kuala lumpur': { location: 'Kuala Lumpur, Malaysia', gl: 'my', hl: 'en' },
    'south korea': { location: 'South Korea', gl: 'kr', hl: 'en' },
    'south africa': { location: 'South Africa', gl: 'za', hl: 'en' },
    'saudi arabia': { location: 'Saudi Arabia', gl: 'sa', hl: 'en' },
    'cape town': { location: 'Cape Town, South Africa', gl: 'za', hl: 'en' },
    'buenos aires': { location: 'Buenos Aires, Argentina', gl: 'ar', hl: 'es' },
    'mexico city': { location: 'Mexico City, Mexico', gl: 'mx', hl: 'es' },
    'sao paulo': { location: 'Sao Paulo, Brazil', gl: 'br', hl: 'pt' },
    // Single-word
    'dubai': { location: 'Dubai, United Arab Emirates', gl: 'ae', hl: 'en' },
    'sharjah': { location: 'Sharjah, United Arab Emirates', gl: 'ae', hl: 'en' },
    'uae': { location: 'United Arab Emirates', gl: 'ae', hl: 'en' },
    'ajman': { location: 'Ajman, United Arab Emirates', gl: 'ae', hl: 'en' },
    'fujairah': { location: 'Fujairah, United Arab Emirates', gl: 'ae', hl: 'en' },
    'nyc': { location: 'New York, United States', gl: 'us', hl: 'en' },
    'la': { location: 'Los Angeles, California, United States', gl: 'us', hl: 'en' },
    'sf': { location: 'San Francisco, California, United States', gl: 'us', hl: 'en' },
    'chicago': { location: 'Chicago, Illinois, United States', gl: 'us', hl: 'en' },
    'miami': { location: 'Miami, Florida, United States', gl: 'us', hl: 'en' },
    'houston': { location: 'Houston, Texas, United States', gl: 'us', hl: 'en' },
    'dallas': { location: 'Dallas, Texas, United States', gl: 'us', hl: 'en' },
    'seattle': { location: 'Seattle, Washington, United States', gl: 'us', hl: 'en' },
    'boston': { location: 'Boston, Massachusetts, United States', gl: 'us', hl: 'en' },
    'atlanta': { location: 'Atlanta, Georgia, United States', gl: 'us', hl: 'en' },
    'usa': { location: 'United States', gl: 'us', hl: 'en' },
    'london': { location: 'London, United Kingdom', gl: 'uk', hl: 'en' },
    'uk': { location: 'United Kingdom', gl: 'uk', hl: 'en' },
    'toronto': { location: 'Toronto, Ontario, Canada', gl: 'ca', hl: 'en' },
    'vancouver': { location: 'Vancouver, British Columbia, Canada', gl: 'ca', hl: 'en' },
    'montreal': { location: 'Montreal, Quebec, Canada', gl: 'ca', hl: 'en' },
    'canada': { location: 'Canada', gl: 'ca', hl: 'en' },
    'mumbai': { location: 'Mumbai, Maharashtra, India', gl: 'in', hl: 'en' },
    'delhi': { location: 'Delhi, India', gl: 'in', hl: 'en' },
    'bangalore': { location: 'Bangalore, Karnataka, India', gl: 'in', hl: 'en' },
    'hyderabad': { location: 'Hyderabad, Telangana, India', gl: 'in', hl: 'en' },
    'chennai': { location: 'Chennai, Tamil Nadu, India', gl: 'in', hl: 'en' },
    'kolkata': { location: 'Kolkata, West Bengal, India', gl: 'in', hl: 'en' },
    'pune': { location: 'Pune, Maharashtra, India', gl: 'in', hl: 'en' },
    'india': { location: 'India', gl: 'in', hl: 'en' },
    'sydney': { location: 'Sydney, New South Wales, Australia', gl: 'au', hl: 'en' },
    'melbourne': { location: 'Melbourne, Victoria, Australia', gl: 'au', hl: 'en' },
    'australia': { location: 'Australia', gl: 'au', hl: 'en' },
    'tokyo': { location: 'Tokyo, Japan', gl: 'jp', hl: 'en' },
    'osaka': { location: 'Osaka, Japan', gl: 'jp', hl: 'en' },
    'japan': { location: 'Japan', gl: 'jp', hl: 'en' },
    'seoul': { location: 'Seoul, South Korea', gl: 'kr', hl: 'en' },
    'korea': { location: 'South Korea', gl: 'kr', hl: 'en' },
    'taipei': { location: 'Taipei, Taiwan', gl: 'tw', hl: 'en' },
    'china': { location: 'China', gl: 'cn', hl: 'en' },
    'shanghai': { location: 'Shanghai, China', gl: 'cn', hl: 'en' },
    'beijing': { location: 'Beijing, China', gl: 'cn', hl: 'en' },
    'singapore': { location: 'Singapore', gl: 'sg', hl: 'en' },
    'malaysia': { location: 'Malaysia', gl: 'my', hl: 'en' },
    'jakarta': { location: 'Jakarta, Indonesia', gl: 'id', hl: 'en' },
    'indonesia': { location: 'Indonesia', gl: 'id', hl: 'en' },
    'bangkok': { location: 'Bangkok, Thailand', gl: 'th', hl: 'en' },
    'thailand': { location: 'Thailand', gl: 'th', hl: 'en' },
    'manila': { location: 'Manila, Philippines', gl: 'ph', hl: 'en' },
    'philippines': { location: 'Philippines', gl: 'ph', hl: 'en' },
    'hanoi': { location: 'Hanoi, Vietnam', gl: 'vn', hl: 'en' },
    'vietnam': { location: 'Vietnam', gl: 'vn', hl: 'en' },
    'paris': { location: 'Paris, France', gl: 'fr', hl: 'en' },
    'france': { location: 'France', gl: 'fr', hl: 'en' },
    'berlin': { location: 'Berlin, Germany', gl: 'de', hl: 'en' },
    'germany': { location: 'Germany', gl: 'de', hl: 'en' },
    'amsterdam': { location: 'Amsterdam, Netherlands', gl: 'nl', hl: 'en' },
    'netherlands': { location: 'Netherlands', gl: 'nl', hl: 'en' },
    'madrid': { location: 'Madrid, Spain', gl: 'es', hl: 'en' },
    'barcelona': { location: 'Barcelona, Spain', gl: 'es', hl: 'en' },
    'spain': { location: 'Spain', gl: 'es', hl: 'en' },
    'rome': { location: 'Rome, Italy', gl: 'it', hl: 'en' },
    'milan': { location: 'Milan, Italy', gl: 'it', hl: 'en' },
    'italy': { location: 'Italy', gl: 'it', hl: 'en' },
    'lisbon': { location: 'Lisbon, Portugal', gl: 'pt', hl: 'en' },
    'riyadh': { location: 'Riyadh, Saudi Arabia', gl: 'sa', hl: 'en' },
    'jeddah': { location: 'Jeddah, Saudi Arabia', gl: 'sa', hl: 'en' },
    'saudi': { location: 'Saudi Arabia', gl: 'sa', hl: 'en' },
    'doha': { location: 'Doha, Qatar', gl: 'qa', hl: 'en' },
    'qatar': { location: 'Qatar', gl: 'qa', hl: 'en' },
    'kuwait': { location: 'Kuwait', gl: 'kw', hl: 'en' },
    'bahrain': { location: 'Bahrain', gl: 'bh', hl: 'en' },
    'muscat': { location: 'Muscat, Oman', gl: 'om', hl: 'en' },
    'oman': { location: 'Oman', gl: 'om', hl: 'en' },
    'amman': { location: 'Amman, Jordan', gl: 'jo', hl: 'en' },
    'beirut': { location: 'Beirut, Lebanon', gl: 'lb', hl: 'en' },
    'cairo': { location: 'Cairo, Egypt', gl: 'eg', hl: 'en' },
    'egypt': { location: 'Egypt', gl: 'eg', hl: 'en' },
    'istanbul': { location: 'Istanbul, Turkey', gl: 'tr', hl: 'en' },
    'turkey': { location: 'Turkey', gl: 'tr', hl: 'en' },
    'pakistan': { location: 'Pakistan', gl: 'pk', hl: 'en' },
    'bangladesh': { location: 'Bangladesh', gl: 'bd', hl: 'en' },
    'lagos': { location: 'Lagos, Nigeria', gl: 'ng', hl: 'en' },
    'nigeria': { location: 'Nigeria', gl: 'ng', hl: 'en' },
    'nairobi': { location: 'Nairobi, Kenya', gl: 'ke', hl: 'en' },
    'kenya': { location: 'Kenya', gl: 'ke', hl: 'en' },
    'johannesburg': { location: 'Johannesburg, South Africa', gl: 'za', hl: 'en' },
    'mexico': { location: 'Mexico', gl: 'mx', hl: 'es' },
    'brazil': { location: 'Brazil', gl: 'br', hl: 'pt' },
    'argentina': { location: 'Argentina', gl: 'ar', hl: 'es' },
    'bogota': { location: 'Bogota, Colombia', gl: 'co', hl: 'es' },
    'colombia': { location: 'Colombia', gl: 'co', hl: 'es' },
    'lima': { location: 'Lima, Peru', gl: 'pe', hl: 'es' },
    'peru': { location: 'Peru', gl: 'pe', hl: 'es' },
    'santiago': { location: 'Santiago, Chile', gl: 'cl', hl: 'es' },
    'chile': { location: 'Chile', gl: 'cl', hl: 'es' },
};

const MULTI_WORD_KEYS = Object.keys(REGION_MAP).filter(k => k.includes(' ')).sort((a, b) => b.length - a.length);

function getRegionFromQuery(query) {
    const q = query.toLowerCase();
    // Check multi-word locations first (longest match wins)
    for (const key of MULTI_WORD_KEYS) {
        if (q.includes(key)) return REGION_MAP[key];
    }
    // Check single-word locations
    for (const word of q.split(/\s+/)) {
        if (REGION_MAP[word]) return REGION_MAP[word];
    }
    return { location: 'United States', gl: 'us', hl: 'en' }; // default
}

// ===== Serper API Search =====
async function searchSerper(query) {
    const region = getRegionFromQuery(query);
    console.log(`[Serper] query="${query}" location=${region.location} gl=${region.gl} hl=${region.hl}`);

    const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            q: query,
            location: region.location,
            gl: region.gl,
            hl: region.hl,
            num: 30
        })
    });

    if (!res.ok) {
        throw new Error(`Serper API Error: ${res.status}`);
    }

    const data = await res.json();
    return data.organic || [];
}

// ===== Instagram Enrichment (Optional) =====
async function enrichInstagramProfile(handle) {
    if (!SCRAPECREATORS_API_KEY) return null;

    try {
        const url = `https://api.scrapecreators.com/v1/instagram/profile?handle=${handle}`;
        const res = await fetch(url, {
            headers: { 'x-api-key': SCRAPECREATORS_API_KEY }
        });

        if (!res.ok) return null;

        const data = await res.json();
        const user = data.data?.user;
        if (!user) return null;

        return {
            id: user.pk || user.id,
            name: user.full_name,
            description: user.biography,
            avatar: user.profile_pic_url,
            followers: user.edge_followed_by?.count || 0,
            provenance: 'scrapecreators'
        };
    } catch (e) {
        return null;
    }
}

// ===== TikTok Enrichment (Optional) =====
async function enrichTikTokProfile(handle) {
    if (!SCRAPECREATORS_API_KEY) return null;

    try {
        const url = `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${handle}`;
        const res = await fetch(url, {
            headers: { 'x-api-key': SCRAPECREATORS_API_KEY }
        });

        if (!res.ok) return null;

        const data = await res.json();
        if (!data.success || !data.aweme_list?.length) return null;

        const author = data.aweme_list[0].author;
        return {
            id: author.uid,
            name: author.nickname,
            description: author.signature,
            avatar: author.avatar_thumb?.url_list?.[0],
            followers: author.follower_count || 0,
            provenance: 'scrapecreators'
        };
    } catch (e) {
        return null;
    }
}

// ===== YouTube Channel Enrichment (Optional) =====
async function enrichYouTubeChannel(handleOrId) {
    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
    if (!YOUTUBE_API_KEY) return null;

    try {
        // First, try to find channel by handle (if starts with @, it's a handle)
        let channelId = handleOrId;

        // If it looks like a handle, search for it
        if (!handleOrId.startsWith('UC')) {
            const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(handleOrId)}&key=${YOUTUBE_API_KEY}&maxResults=1`;
            const searchRes = await fetch(searchUrl);

            if (!searchRes.ok) return null;

            const searchData = await searchRes.json();
            if (!searchData.items?.length) return null;

            channelId = searchData.items[0].id.channelId;
        }

        // Now get full channel details
        const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
        const channelRes = await fetch(channelUrl);

        if (!channelRes.ok) return null;

        const channelData = await channelRes.json();
        if (!channelData.items?.length) return null;

        const channel = channelData.items[0];
        return {
            id: channel.id,
            name: channel.snippet.title,
            description: channel.snippet.description,
            avatar: channel.snippet.thumbnails?.high?.url || channel.snippet.thumbnails?.default?.url,
            subscribers: parseInt(channel.statistics.subscriberCount || 0),
            viewCount: parseInt(channel.statistics.viewCount || 0),
            provenance: 'youtube-api'
        };
    } catch (e) {
        return null;
    }
}
