// Label system for seasonal and content categorization

// Available label types
export const LABEL_TYPES = {
    SEASONAL: 'seasonal',
    HOLIDAY: 'holiday',
    TIMING: 'timing',
    CONTENT_TYPE: 'contentType'
};

// Label definitions
export const LABELS = {
    seasonal: [
        { id: 'winter', name: 'Winter', emoji: '❄️', color: '#3b82f6', months: [12, 1, 2] },
        { id: 'spring', name: 'Spring', emoji: '🌸', color: '#ec4899', months: [3, 4, 5] },
        { id: 'summer', name: 'Summer', emoji: '☀️', color: '#f59e0b', months: [6, 7, 8] },
        { id: 'fall', name: 'Fall', emoji: '🍂', color: '#ea580c', months: [9, 10, 11] }
    ],
    holiday: [
        { id: 'new_year', name: 'New Year', emoji: '🎊', color: '#6366f1', date: '01-01' },
        { id: 'valentines', name: "Valentine's Day", emoji: '💝', color: '#ec4899', date: '02-14' },
        { id: 'easter', name: 'Easter', emoji: '🐰', color: '#a855f7', date: 'variable' },
        { id: 'summer_holiday', name: 'Summer Holiday', emoji: '🏖️', color: '#14b8a6', date: 'variable' },
        { id: 'halloween', name: 'Halloween', emoji: '🎃', color: '#f97316', date: '10-31' },
        { id: 'black_friday', name: 'Black Friday', emoji: '🛍️', color: '#0f172a', date: '11-variable' },
        { id: 'christmas', name: 'Christmas', emoji: '🎄', color: '#16a34a', date: '12-25' },
        { id: 'ramadan', name: 'Ramadan', emoji: '🌙', color: '#7c3aed', date: 'variable' },
        { id: 'eid', name: 'Eid', emoji: '✨', color: '#059669', date: 'variable' }
    ],
    timing: [
        { id: 'evergreen', name: 'Evergreen', emoji: '🌲', color: '#059669' },
        { id: 'trending', name: 'Trending', emoji: '🔥', color: '#dc2626' },
        { id: 'time_sensitive', name: 'Time-Sensitive', emoji: '⏰', color: '#ea580c' },
        { id: 'upcoming', name: 'Upcoming', emoji: '📅', color: '#2563eb' }
    ],
    contentType: [
        { id: 'quick_post', name: 'Quick Post', emoji: '⚡', color: '#f59e0b' },
        { id: 'long_form', name: 'Long-Form', emoji: '📝', color: '#6366f1' },
        { id: 'thread', name: 'Thread', emoji: '🧵', color: '#8b5cf6' },
        { id: 'story', name: 'Story', emoji: '📖', color: '#ec4899' },
        { id: 'carousel', name: 'Carousel', emoji: '🎠', color: '#14b8a6' }
    ]
};

// Get label by ID across all types
export function getLabelById(labelId) {
    for (const type of Object.keys(LABELS)) {
        const label = LABELS[type].find(l => l.id === labelId);
        if (label) {
            return { ...label, type };
        }
    }
    return null;
}

// Get all labels of a specific type
export function getLabelsByType(type) {
    return LABELS[type] || [];
}

// Suggest seasonal label based on current date
export function suggestSeasonalLabel() {
    const month = new Date().getMonth() + 1; // 1-12
    const seasonal = LABELS.seasonal.find(s => s.months.includes(month));
    return seasonal || null;
}

// Suggest holiday labels based on current date (upcoming in next 30 days)
export function suggestHolidayLabels(daysAhead = 30) {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + daysAhead);

    const suggestions = [];

    LABELS.holiday.forEach(holiday => {
        if (holiday.date === 'variable') return; // Skip variable dates for now

        const [month, day] = holiday.date.split('-').map(Number);
        const holidayDate = new Date(today.getFullYear(), month - 1, day);

        // If holiday already passed this year, check next year
        if (holidayDate < today) {
            holidayDate.setFullYear(holidayDate.getFullYear() + 1);
        }

        // If holiday is within the next X days
        if (holidayDate >= today && holidayDate <= futureDate) {
            const daysUntil = Math.ceil((holidayDate - today) / (1000 * 60 * 60 * 24));
            suggestions.push({
                ...holiday,
                daysUntil
            });
        }
    });

    return suggestions.sort((a, b) => a.daysUntil - b.daysUntil);
}

// Smart label suggestions based on content and date
export function suggestLabels(content = '', existingLabels = []) {
    const suggestions = [];

    // Seasonal suggestion
    const seasonal = suggestSeasonalLabel();
    if (seasonal && !existingLabels.some(l => l.type === 'seasonal')) {
        suggestions.push({ ...seasonal, type: 'seasonal', reason: 'Current season' });
    }

    // Upcoming holidays
    const holidays = suggestHolidayLabels(45);
    holidays.slice(0, 2).forEach(h => {
        if (!existingLabels.some(l => l.id === h.id)) {
            suggestions.push({ ...h, type: 'holiday', reason: `${h.daysUntil} days away` });
        }
    });

    // Content analysis
    const lowerContent = content.toLowerCase();

    // Check for holiday keywords
    LABELS.holiday.forEach(holiday => {
        if (lowerContent.includes(holiday.name.toLowerCase()) && !existingLabels.some(l => l.id === holiday.id)) {
            suggestions.push({ ...holiday, type: 'holiday', reason: 'Mentioned in content' });
        }
    });

    // Length-based content type suggestion
    if (content.length > 0 && !existingLabels.some(l => l.type === 'contentType')) {
        if (content.length < 100) {
            const quickPost = LABELS.contentType.find(t => t.id === 'quick_post');
            suggestions.push({ ...quickPost, type: 'contentType', reason: 'Short content' });
        } else if (content.length > 500) {
            const longForm = LABELS.contentType.find(t => t.id === 'long_form');
            suggestions.push({ ...longForm, type: 'contentType', reason: 'Long content' });
        }
    }

    return suggestions;
}

// Format labels for storage
export function formatLabelsForStorage(labels) {
    const formatted = {
        seasonal: [],
        holiday: [],
        timing: [],
        contentType: []
    };

    labels.forEach(label => {
        if (label.type && formatted[label.type]) {
            formatted[label.type].push(label.id);
        }
    });

    return formatted;
}

// Parse labels from storage format
export function parseLabelsFromStorage(storedLabels) {
    if (!storedLabels) return [];

    const labels = [];

    Object.keys(storedLabels).forEach(type => {
        if (Array.isArray(storedLabels[type])) {
            storedLabels[type].forEach(labelId => {
                const label = getLabelById(labelId);
                if (label) {
                    labels.push(label);
                }
            });
        }
    });

    return labels;
}

// Check if content is expired (for time-sensitive labels)
export function isExpired(createdAt, expiresAt) {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
}

// Suggest expiry date for certain labels
export function suggestExpiryDate(labels) {
    for (const label of labels) {
        if (label.type === 'holiday' && label.date && label.date !== 'variable') {
            const [month, day] = label.date.split('-').map(Number);
            const today = new Date();
            let holidayDate = new Date(today.getFullYear(), month - 1, day);

            // If holiday already passed, use next year
            if (holidayDate < today) {
                holidayDate.setFullYear(holidayDate.getFullYear() + 1);
            }

            // Set expiry to 2 days after the holiday
            const expiryDate = new Date(holidayDate);
            expiryDate.setDate(expiryDate.getDate() + 2);

            return expiryDate.toISOString();
        }

        if (label.id === 'time_sensitive') {
            // Default 30 days for time-sensitive
            const expiry = new Date();
            expiry.setDate(expiry.getDate() + 30);
            return expiry.toISOString();
        }
    }

    return null;
}
