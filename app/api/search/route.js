import { parseQuery } from '@/lib/search/queryParser';
import { generateSerperQueries, generateModashQuery } from '@/lib/search/queryGenerator';
import { parseSerperResults, generateAvatarPlaceholder, parseModashResults } from '@/lib/search/serperParser';

const SERPER_API_KEY = process.env.SERPER_API_KEY;
const SCRAPECREATORS_API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const mode = searchParams.get('mode'); // 'smart' = Serper, 'enhanced' = Modash, 'direct' = handle lookup

    if (!query) {
        return Response.json({ error: 'Query parameter required' }, { status: 400 });
    }

    // Parse the query into topic + location
    const parsedQuery = parseQuery(query);
    console.log('[Search] Parsed query:', parsedQuery);

    const allProfiles = [];
    const errors = [];
    let modashListings = [];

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


// ===== Serper API Search =====
async function searchSerper(query) {
    const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            q: query,
            num: 30  // Get more results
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
