// Template Library Management

import templates from '@/data/templates/social-templates.json';
import { Storage } from './storage';

export function getAllTemplates() {
    return templates;
}

export function getTemplatesByCategory(category) {
    if (!category || category === 'all') {
        return templates;
    }
    return templates.filter(t => t.category === category);
}

export function getTemplateById(id) {
    return templates.find(t => t.id === id);
}

export function getCategories() {
    const categories = [...new Set(templates.map(t => t.category))];
    return categories.map(cat => ({
        id: cat,
        label: cat.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
        count: templates.filter(t => t.category === cat).length
    }));
}

export function searchTemplates(query) {
    const lowerQuery = query.toLowerCase();
    return templates.filter(t =>
        t.title.toLowerCase().includes(lowerQuery) ||
        t.description.toLowerCase().includes(lowerQuery) ||
        t.template.toLowerCase().includes(lowerQuery)
    );
}

export function saveCustomTemplate(template) {
    const customTemplates = getCustomTemplates();
    const newTemplate = {
        id: `custom_${Date.now()}`,
        emoji: template.emoji || '📝',
        title: template.title,
        description: template.description || '',
        category: template.category || 'custom',
        template: template.template,
        isCustom: true,
        createdAt: new Date().toISOString()
    };

    customTemplates.unshift(newTemplate);
    Storage.set('sa_custom_templates', customTemplates);
    return newTemplate;
}

export function getCustomTemplates() {
    return Storage.get('sa_custom_templates', []);
}

export function getAllTemplatesWithCustom() {
    return [...getCustomTemplates(), ...templates];
}

export function deleteCustomTemplate(id) {
    const customTemplates = getCustomTemplates();
    const filtered = customTemplates.filter(t => t.id !== id);
    Storage.set('sa_custom_templates', filtered);
}

export function fillTemplateVariables(template, variables) {
    let filled = template;

    // Replace common placeholders
    Object.entries(variables).forEach(([key, value]) => {
        const patterns = [
            new RegExp(`\\[${key}\\]`, 'gi'),
            new RegExp(`\\[Your ${key}\\]`, 'gi'),
            new RegExp(`\\[${key.replace(/_/g, ' ')}\\]`, 'gi')
        ];

        patterns.forEach(pattern => {
            filled = filled.replace(pattern, value);
        });
    });

    return filled;
}

export function getTemplateSuggestions(context) {
    // Suggest templates based on context
    const suggestions = [];

    if (context.includes('launch') || context.includes('release')) {
        suggestions.push(getTemplateById('product_launch'));
    }

    if (context.includes('tip') || context.includes('how to')) {
        suggestions.push(getTemplateById('tips_list'), getTemplateById('how_to_guide'));
    }

    if (context.includes('story') || context.includes('journey')) {
        suggestions.push(getTemplateById('behind_scenes'), getTemplateById('before_after'));
    }

    return suggestions.filter(Boolean);
}
