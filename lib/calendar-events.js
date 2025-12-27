// Enhanced calendar with drag-drop support for drafts and event management

import { Storage } from './storage';

// Storage keys
const CALENDAR_POSTS_KEY = 'sa_calendar_posts';
const CALENDAR_EVENTS_KEY = 'sa_calendar_events';

// Events management
export function getEvents() {
    return Storage.get(CALENDAR_EVENTS_KEY, []);
}

export function saveEvent(event) {
    const events = getEvents();
    const newEvent = {
        id: `event_${Date.now()}`,
        name: event.name,
        date: event.date,
        time: event.time || '00:00',
        description: event.description || '',
        type: event.type || 'custom',
        generatedPosts: [],
        createdAt: new Date().toISOString()
    };

    events.push(newEvent);
    Storage.set(CALENDAR_EVENTS_KEY, events);
    return newEvent;
}

export function updateEvent(eventId, updates) {
    const events = getEvents();
    const index = events.findIndex(e => e.id === eventId);

    if (index !== -1) {
        events[index] = { ...events[index], ...updates };
        Storage.set(CALENDAR_EVENTS_KEY, events);
        return events[index];
    }

    return null;
}

export function deleteEvent(eventId) {
    const events = getEvents();
    const filtered = events.filter(e => e.id !== eventId);
    Storage.set(CALENDAR_EVENTS_KEY, filtered);
}

export function getEventsForDate(date) {
    const events = getEvents();
    const dateStr = date.toISOString().split('T')[0];

    return events.filter(e => e.date === dateStr);
}

export function getEventsForMonth(year, month) {
    const events = getEvents();
    return events.filter(e => {
        const eventDate = new Date(e.date);
        return eventDate.getFullYear() === year && eventDate.getMonth() === month;
    });
}

// Link generated posts to event
export function linkPostToEvent(eventId, postId) {
    const events = getEvents();
    const event = events.find(e => e.id === eventId);

    if (event) {
        if (!event.generatedPosts.includes(postId)) {
            event.generatedPosts.push(postId);
            Storage.set(CALENDAR_EVENTS_KEY, events);
        }
    }
}
