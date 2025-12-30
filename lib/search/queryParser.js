/**
 * Query Parser for Channel Discovery
 * Splits queries into topic + location, with semantic expansion
 */

// Common cities and countries for geo detection
const GEO_LOCATIONS = new Set([
    // Major cities
    'dubai', 'abu dhabi', 'sharjah', 'ajman', 'ras al khaimah', 'fujairah',
    'london', 'new york', 'nyc', 'los angeles', 'la', 'san francisco', 'sf',
    'chicago', 'miami', 'houston', 'dallas', 'seattle', 'boston', 'atlanta',
    'toronto', 'vancouver', 'montreal', 'mumbai', 'delhi', 'bangalore', 'hyderabad',
    'chennai', 'kolkata', 'pune', 'singapore', 'hong kong', 'tokyo', 'osaka',
    'seoul', 'sydney', 'melbourne', 'paris', 'berlin', 'amsterdam', 'madrid',
    'barcelona', 'rome', 'milan', 'lisbon', 'cairo', 'istanbul', 'riyadh',
    'jeddah', 'doha', 'kuwait', 'bahrain', 'muscat', 'amman', 'beirut',
    'lagos', 'nairobi', 'johannesburg', 'cape town', 'mexico city', 'sao paulo',
    'buenos aires', 'bogota', 'lima', 'santiago', 'jakarta', 'bangkok', 'manila',
    'kuala lumpur', 'ho chi minh', 'hanoi', 'taipei', 'shanghai', 'beijing',
    'guangzhou', 'shenzhen', 'chengdu', 'hangzhou',

    // Countries/Regions
    'uae', 'usa', 'uk', 'india', 'canada', 'australia', 'germany', 'france',
    'spain', 'italy', 'netherlands', 'japan', 'south korea', 'korea', 'china',
    'singapore', 'malaysia', 'indonesia', 'thailand', 'vietnam', 'philippines',
    'saudi', 'saudi arabia', 'qatar', 'kuwait', 'oman', 'egypt', 'turkey',
    'pakistan', 'bangladesh', 'nigeria', 'kenya', 'south africa', 'brazil',
    'mexico', 'argentina', 'colombia', 'chile', 'peru'
]);

// Semantic expansions for creator-related terms
const SEMANTIC_EXPANSIONS = {
    'blogger': ['blogger', 'vlogger', 'creator', 'influencer'],
    'vlogger': ['vlogger', 'blogger', 'youtuber', 'creator'],
    'reviewer': ['reviewer', 'reviews', 'critic', 'tester'],
    'influencer': ['influencer', 'creator', 'blogger', 'personality'],
    'youtuber': ['youtuber', 'creator', 'vlogger', 'channel'],
    'tiktoker': ['tiktoker', 'creator', 'influencer'],
    'instagrammer': ['instagrammer', 'influencer', 'creator'],
    'food': ['food', 'foodie', 'culinary', 'restaurant', 'dining', 'chef', 'cooking'],
    'tech': ['tech', 'technology', 'gadgets', 'electronics', 'devices', 'digital'],
    'car': ['car', 'cars', 'automotive', 'vehicle', 'auto', 'driving'],
    'travel': ['travel', 'traveler', 'tourism', 'adventure', 'explore'],
    'fitness': ['fitness', 'gym', 'workout', 'health', 'exercise', 'training'],
    'fashion': ['fashion', 'style', 'clothing', 'outfit', 'wardrobe', 'designer'],
    'beauty': ['beauty', 'makeup', 'skincare', 'cosmetics', 'grooming'],
    'gaming': ['gaming', 'gamer', 'games', 'esports', 'streaming'],
    'music': ['music', 'musician', 'artist', 'singer', 'producer', 'dj'],
    'comedy': ['comedy', 'comedian', 'funny', 'humor', 'entertainment'],
    'education': ['education', 'educational', 'learning', 'tutorial', 'teaching']
};

// Common phrase patterns to keep as units
const PHRASE_PATTERNS = [
    'food blogger', 'food reviewer', 'food critic',
    'tech reviewer', 'tech blogger',
    'car reviewer', 'car enthusiast',
    'travel vlogger', 'travel blogger',
    'fitness influencer', 'fitness coach',
    'fashion blogger', 'fashion influencer',
    'beauty influencer', 'makeup artist',
    'gaming channel', 'gaming streamer'
];

/**
 * Parse a search query into structured components
 * @param {string} query - Raw search query (e.g., "food Dubai", "tech blogger in dubai")
 * @returns {Object} Parsed query with topic, location, and expanded terms
 */
export function parseQuery(query) {
    const original = query.trim();
    const normalized = original.toLowerCase();

    // Remove common filler words
    const fillers = ['in', 'from', 'at', 'the', 'a', 'an', 'for', 'of', 'based'];
    let words = normalized.split(/\s+/).filter(w => !fillers.includes(w));

    // Detect locations
    const locations = [];
    const topicWords = [];

    // Check for multi-word locations first (e.g., "abu dhabi", "new york")
    const joinedWords = words.join(' ');
    for (const loc of GEO_LOCATIONS) {
        if (loc.includes(' ') && joinedWords.includes(loc)) {
            locations.push(loc);
            // Remove the location words from the word list
            const locWords = loc.split(' ');
            words = words.filter(w => !locWords.includes(w));
        }
    }

    // Check remaining single words for locations
    for (const word of words) {
        if (GEO_LOCATIONS.has(word)) {
            locations.push(word);
        } else {
            topicWords.push(word);
        }
    }

    // Detect phrases
    const phrases = [];
    const normalizedTopic = topicWords.join(' ');
    for (const phrase of PHRASE_PATTERNS) {
        if (normalizedTopic.includes(phrase)) {
            phrases.push(phrase);
        }
    }

    // Expand topic terms semantically
    const expandedTerms = new Set(topicWords);
    for (const word of topicWords) {
        if (SEMANTIC_EXPANSIONS[word]) {
            SEMANTIC_EXPANSIONS[word].forEach(term => expandedTerms.add(term));
        }
    }

    return {
        original,
        topic: topicWords,
        location: locations,
        phrases,
        expandedTerms: Array.from(expandedTerms),
        hasLocation: locations.length > 0,
        // For matching: require location if it was in the query
        locationRequired: locations.length > 0
    };
}

/**
 * Check if a profile matches the parsed query
 * @param {Object} profile - Profile to check (with bio, title, handle, etc.)
 * @param {Object} parsedQuery - Output from parseQuery()
 * @returns {Object} Match result with score and reason
 */
export function matchProfile(profile, parsedQuery) {
    const searchPool = [
        profile.title || '',
        profile.handle || '',
        profile.description || '',
        profile.bio || ''
    ].join(' ').toLowerCase();

    let topicScore = 0;
    let locationScore = 0;
    const matchReasons = [];

    // Check topic matches
    const topicMatches = parsedQuery.expandedTerms.filter(term => searchPool.includes(term));
    if (topicMatches.length > 0) {
        topicScore = Math.min(100, (topicMatches.length / parsedQuery.topic.length) * 100);
        matchReasons.push(`Topic: ${topicMatches.slice(0, 3).join(', ')}`);
    }

    // Check phrase matches (bonus)
    const phraseMatches = parsedQuery.phrases.filter(phrase => searchPool.includes(phrase));
    if (phraseMatches.length > 0) {
        topicScore = Math.min(100, topicScore + 20);
        matchReasons.push(`Phrase: "${phraseMatches[0]}"`);
    }

    // Check location matches
    if (parsedQuery.hasLocation) {
        const locationMatches = parsedQuery.location.filter(loc => searchPool.includes(loc));
        if (locationMatches.length > 0) {
            locationScore = 100;
            matchReasons.push(`Location: ${locationMatches.join(', ')}`);
        } else if (parsedQuery.locationRequired) {
            // Location was in query but not found in profile - significant penalty
            locationScore = 0;
        }
    } else {
        // No location in query, give neutral score
        locationScore = 50;
    }

    // If location was required but not found, mark as non-match
    const isMatch = !parsedQuery.locationRequired || locationScore > 0;

    return {
        isMatch,
        topicScore,
        locationScore,
        matchReason: matchReasons.length > 0 ? matchReasons.join(' + ') : 'Partial match',
        topicMatches: topicMatches.length,
        locationMatches: parsedQuery.location.filter(loc => searchPool.includes(loc))
    };
}

export default { parseQuery, matchProfile };
