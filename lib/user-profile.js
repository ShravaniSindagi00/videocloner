/**
 * User Profile Storage
 * Stores user preferences like niche and interests in localStorage
 * Future: Migrate to Supabase
 */

const PROFILE_KEY = 'vc_user_profile';

export const UserProfile = {
    /**
     * Get the current user profile
     */
    get() {
        if (typeof window === 'undefined') return null;
        const data = localStorage.getItem(PROFILE_KEY);
        return data ? JSON.parse(data) : null;
    },

    /**
     * Save user profile
     */
    set(profile) {
        if (typeof window === 'undefined') return;
        localStorage.setItem(PROFILE_KEY, JSON.stringify({
            ...profile,
            updatedAt: new Date().toISOString()
        }));
    },

    /**
     * Update specific fields
     */
    update(updates) {
        const current = this.get() || {};
        this.set({ ...current, ...updates });
    },

    /**
     * Check if user needs niche onboarding
     */
    needsOnboarding() {
        const profile = this.get();
        return !profile || !profile.niche;
    },

    /**
     * Get user's tier based on their data
     * @param {boolean} hasVideos - User has uploaded videos
     * @param {boolean} hasWatchlist - User has competitors in watchlist
     */
    getUserTier(hasVideos, hasWatchlist) {
        if (hasVideos) return 'established';   // Tier A: Has own content
        if (hasWatchlist) return 'watchlist';  // Tier B: Tracking competitors
        return 'new';                           // Tier C: Just starting
    },

    /**
     * Clear profile (for testing)
     */
    clear() {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(PROFILE_KEY);
    }
};

// Predefined niche categories
export const NICHE_CATEGORIES = [
    { id: 'tech', label: 'Tech & Software', icon: 'fa-laptop-code' },
    { id: 'business', label: 'Business & Finance', icon: 'fa-briefcase' },
    { id: 'health', label: 'Health & Fitness', icon: 'fa-heart-pulse' },
    { id: 'gaming', label: 'Gaming', icon: 'fa-gamepad' },
    { id: 'education', label: 'Education & Tutorials', icon: 'fa-graduation-cap' },
    { id: 'lifestyle', label: 'Lifestyle & Vlogging', icon: 'fa-camera' },
    { id: 'food', label: 'Food & Cooking', icon: 'fa-utensils' },
    { id: 'travel', label: 'Travel', icon: 'fa-plane' },
    { id: 'entertainment', label: 'Entertainment', icon: 'fa-film' },
    { id: 'other', label: 'Other', icon: 'fa-ellipsis' }
];

// Common interest tags per niche
export const INTEREST_TAGS = {
    tech: ['AI/ML', 'Web Dev', 'Mobile Apps', 'Startups', 'Productivity', 'Reviews'],
    business: ['Entrepreneurship', 'Investing', 'Marketing', 'Side Hustles', 'Career'],
    health: ['Workouts', 'Nutrition', 'Mental Health', 'Weight Loss', 'Yoga'],
    gaming: ['Reviews', 'Walkthroughs', 'Esports', 'Indie Games', 'Streaming'],
    education: ['How-to', 'Explainers', 'Study Tips', 'Language', 'Science'],
    lifestyle: ['Daily Vlogs', 'Fashion', 'Home Decor', 'Relationships', 'Minimalism'],
    food: ['Recipes', 'Restaurant Reviews', 'Meal Prep', 'Baking', 'Cuisine'],
    travel: ['Destinations', 'Budget Travel', 'Luxury', 'Solo Travel', 'Culture'],
    entertainment: ['Movies', 'Music', 'Celebrity', 'Comedy', 'Pop Culture'],
    other: ['General', 'Niche Topics', 'Mixed Content']
};
