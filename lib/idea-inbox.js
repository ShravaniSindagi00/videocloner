import { Storage } from './storage';

// Idea Inbox Data Management

export async function getIdeas() {
    try {
        const response = await fetch('/api/drafts');
        if (!response.ok) {
            throw new Error('Failed to fetch ideas');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching ideas:', error);
        return [];
    }
}

export async function saveIdea(idea) {
    try {
        const response = await fetch('/api/drafts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: idea.content,
                platform: idea.platform || 'all',
                category: idea.category || '',
                tags: idea.tags || [],
                attachments: idea.attachments || [],
                status: 'idea',
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to save idea');
        }

        const newIdea = await response.json();
        return newIdea;
    } catch (error) {
        console.error('Error saving idea:', error);
        throw error;
    }
}

export async function updateIdea(ideaId, updates) {
    try {
        const response = await fetch(`/api/drafts?id=${ideaId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates),
        });

        if (!response.ok) {
            throw new Error('Failed to update idea');
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating idea:', error);
        return null;
    }
}

export async function deleteIdea(ideaId) {
    try {
        const response = await fetch(`/api/drafts?id=${ideaId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            throw new Error('Failed to delete idea');
        }
    } catch (error) {
        console.error('Error deleting idea:', error);
    }
}

export async function moveIdeaToStatus(ideaId, status) {
    return updateIdea(ideaId, { status });
}

export async function getIdeasByStatus(status) {
    const ideas = await getIdeas();
    return ideas.filter(i => i.status === status);
}

export async function getIdeasByPlatform(platform) {
    const ideas = await getIdeas();
    if (platform === 'all') return ideas;
    return ideas.filter(i => i.platform === platform || i.platform === 'all');
}

export async function searchIdeas(query) {
    const ideas = await getIdeas();
    const lowerQuery = query.toLowerCase();
    return ideas.filter(i =>
        (i.content || '').toLowerCase().includes(lowerQuery) ||
        (i.category || '').toLowerCase().includes(lowerQuery) ||
        (i.tags || []).some(tag => tag.toLowerCase().includes(lowerQuery))
    );
}
