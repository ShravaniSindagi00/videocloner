import { Storage } from './storage';

export function getPostsForMonth(year, month) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    return allPosts.filter(post => {
        const postDate = new Date(post.scheduledDate);
        return postDate.getFullYear() === year && postDate.getMonth() === month;
    });
}

export function savePost(post) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    const newPost = {
        ...post,
        id: post.id || `post_${Date.now()}`,
        createdAt: post.createdAt || new Date().toISOString()
    };
    allPosts.push(newPost);
    Storage.set('sa_calendar_posts', allPosts);
    return newPost;
}

export function updatePost(id, updates) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    const index = allPosts.findIndex(p => p.id === id);
    if (index !== -1) {
        allPosts[index] = { ...allPosts[index], ...updates, updatedAt: new Date().toISOString() };
        Storage.set('sa_calendar_posts', allPosts);
        return allPosts[index];
    }
    return null;
}

export function deletePost(id) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    const filtered = allPosts.filter(p => p.id !== id);
    Storage.set('sa_calendar_posts', filtered);
    return filtered.length < allPosts.length;
}

export function getPostsByStatus(status) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    return allPosts.filter(p => p.status === status);
}

export function getPostsForDate(date) {
    const allPosts = Storage.get('sa_calendar_posts', []);
    const targetDate = new Date(date).toDateString();
    return allPosts.filter(post => {
        const postDate = new Date(post.scheduledDate).toDateString();
        return postDate === targetDate;
    });
}

export function getAllPosts() {
    return Storage.get('sa_calendar_posts', []);
}
