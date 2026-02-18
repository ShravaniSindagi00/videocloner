export function parseSerperResults(organicResults, platform, locationFilter = null) {
    if (!organicResults || !Array.isArray(organicResults)) return [];

    const profiles = [];
    const seenHandles = new Set();

    for (const result of organicResults) {
        const profile = parseSerperResult(result, platform);

        if (profile && !seenHandles.has(profile.handle.toLowerCase())) {
            // Apply location filter if provided
            if (locationFilter && Array.isArray(locationFilter) && locationFilter.length > 0) {
                const snippetText = (profile.description || '').toLowerCase();
                const hasLocation = locationFilter.some(loc => 
                    snippetText.includes(loc.toLowerCase())
                );
                
                // Skip this profile if location filter doesn't match
                if (!hasLocation) continue;
            }

            seenHandles.add(profile.handle.toLowerCase());
            profiles.push(profile);
        }
    }

    return profiles;
}