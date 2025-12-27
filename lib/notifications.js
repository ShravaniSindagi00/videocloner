import { Storage } from './storage';

let notificationPermission = 'default';

export async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        console.warn('This browser does not support notifications');
        return false;
    }

    if (Notification.permission === 'granted') {
        notificationPermission = 'granted';
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        notificationPermission = permission;
        return permission === 'granted';
    }

    return false;
}

export function showNotification(title, options = {}) {
    if (notificationPermission !== 'granted') {
        console.warn('Notification permission not granted');
        return null;
    }

    const notification = new Notification(title, {
        icon: '/icon.png',
        badge: '/badge.png',
        ...options
    });

    // Store notification in history
    storeNotification({
        title,
        body: options.body,
        timestamp: new Date().toISOString(),
        read: false
    });

    return notification;
}

export function showCompetitorAlert(creator, video) {
    const title = `${creator.name} posted a new video`;
    const body = video.title;

    const notification = showNotification(title, {
        body,
        icon: creator.avatar,
        tag: `competitor_${creator.id}_${video.id}`,
        data: {
            creatorId: creator.id,
            videoId: video.id,
            url: `https://youtube.com/watch?v=${video.id}`
        }
    });

    if (notification) {
        notification.onclick = function (event) {
            event.preventDefault();
            window.open(notification.data.url, '_blank');
            notification.close();
        };
    }

    return notification;
}

function storeNotification(notification) {
    const notifications = Storage.get('sa_notifications', []);
    notifications.unshift({
        id: `notif_${Date.now()}`,
        ...notification
    });
    // Keep last 50 notifications
    Storage.set('sa_notifications', notifications.slice(0, 50));
}

export function getNotifications(limit = 20) {
    const notifications = Storage.get('sa_notifications', []);
    return notifications.slice(0, limit);
}

export function getUnreadCount() {
    const notifications = Storage.get('sa_notifications', []);
    return notifications.filter(n => !n.read).length;
}

export function markAsRead(notificationId) {
    const notifications = Storage.get('sa_notifications', []);
    const notification = notifications.find(n => n.id === notificationId);
    if (notification) {
        notification.read = true;
        Storage.set('sa_notifications', notifications);
    }
}

export function markAllAsRead() {
    const notifications = Storage.get('sa_notifications', []);
    notifications.forEach(n => n.read = true);
    Storage.set('sa_notifications', notifications);
}

export function clearNotifications() {
    Storage.set('sa_notifications', []);
}

export function hasNotificationPermission() {
    return notificationPermission === 'granted';
}

export function getNotificationPermission() {
    return notificationPermission;
}
