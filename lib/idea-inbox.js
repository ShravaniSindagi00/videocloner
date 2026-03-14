import { Storage } from './storage';
import { apiUtil } from '@/lib/api/apiUtil';

// Idea Inbox Data Management

export async function getIdeas() {
    try {
        return await apiUtil.get('/api/drafts');
    } catch (error) {
        console.error('Error fetching ideas:', error);
        return [];
    }
}

export async function saveIdea(idea) {
    try {
        return await apiUtil.post('/api/drafts', {
            content: idea.content,
            platform: idea.platform || 'all',
            category: idea.category || '',
            tags: idea.tags || [],
            attachments: idea.attachments || [],
            status: 'idea',
        });
    } catch (error) {
        console.error('Error saving idea:', error);
        throw error;
    }
}

export async function updateIdea(ideaId, updates) {
    try {
        return await apiUtil.put('/api/drafts', updates, {
            params: { id: ideaId }
        });
    } catch (error) {
        console.error('Error updating idea:', error);
        return null;
    }
}

export async function deleteIdea(ideaId) {
    try {
        await apiUtil.delete('/api/drafts', {
            params: { id: ideaId }
        });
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
