import { Storage } from './storage';

// Idea Inbox Data Management

export function getIdeas() {
    return Storage.get('sa_idea_inbox', []);
}

export function saveIdea(idea) {
    const ideas = getIdeas();
    const newIdea = {
        id: `idea_${Date.now()}`,
        content: idea.content,
        platform: idea.platform || 'all',
        category: idea.category || '',
        tags: idea.tags || [],
        attachments: idea.attachments || [],
        status: 'idea',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    ideas.unshift(newIdea);
    Storage.set('sa_idea_inbox', ideas);
    return newIdea;
}

export function updateIdea(ideaId, updates) {
    const ideas = getIdeas();
    const index = ideas.findIndex(i => i.id === ideaId);

    if (index !== -1) {
        ideas[index] = {
            ...ideas[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        Storage.set('sa_idea_inbox', ideas);
        return ideas[index];
    }

    return null;
}

export function deleteIdea(ideaId) {
    const ideas = getIdeas();
    const filtered = ideas.filter(i => i.id !== ideaId);
    Storage.set('sa_idea_inbox', filtered);
}

export function moveIdeaToStatus(ideaId, status) {
    return updateIdea(ideaId, { status });
}

export function getIdeasByStatus(status) {
    const ideas = getIdeas();
    return ideas.filter(i => i.status === status);
}

export function getIdeasByPlatform(platform) {
    const ideas = getIdeas();
    if (platform === 'all') return ideas;
    return ideas.filter(i => i.platform === platform || i.platform === 'all');
}

export function searchIdeas(query) {
    const ideas = getIdeas();
    const lowerQuery = query.toLowerCase();
    return ideas.filter(i =>
        i.content.toLowerCase().includes(lowerQuery) ||
        i.category.toLowerCase().includes(lowerQuery) ||
        i.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
}
