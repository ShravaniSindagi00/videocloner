import DOMPurify from 'dompurify';

export function sanitizeHtml(dirtyHtml) {
    if (!dirtyHtml) return '';
    
    return DOMPurify.sanitize(dirtyHtml, {
        USE_PROFILES: { html: true }, // allows basic HTML only
    });
}
