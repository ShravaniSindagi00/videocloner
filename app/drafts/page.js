'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { updateIdea } from '@/lib/idea-inbox';
import Header from '@/components/drafts/Header';
import Board from '@/components/drafts/Board';
import EditDraftModal from '@/components/drafts/EditDraftModal';

export default function DraftsPage() {

    const [filter, setFilter] = useState('all');
    const [editingIdea, setEditingIdea] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [prediction, setPrediction] = useState(null);
    const [predicting, setPredicting] = useState(false);


    const statuses = [
        { id: 'idea', name: 'Ideas', icon: 'fa-lightbulb', color: '#f59e0b' },
        { id: 'draft', name: 'In Progress', icon: 'fa-pen', color: '#3b82f6' },
        { id: 'ready', name: 'Ready', icon: 'fa-check-circle', color: '#10b981' },
        { id: 'scheduled', name: 'Scheduled', icon: 'fa-calendar', color: '#6b7280' }
    ];

    const handleSaveEdit = () => {
        if (editingIdea) {
            updateIdea(editingIdea.id, { content: editContent });
            setEditingIdea(null);
            setEditContent('');
            loadIdeas();
        }
    };

    const handleCancelEdit = () => {
        setEditingIdea(null);
        setEditContent('');
    };

    const platformIcons = {
        all: 'fa-globe',
        youtube: 'fa-youtube',
        instagram: 'fa-instagram',
        tiktok: 'fa-tiktok'
    };

    const platformColors = {
        all: '#6b7280',
        youtube: '#dc2626',
        instagram: '#db2777',
        tiktok: '#000000'
    };

    return (
        <Layout currentView="drafts">
            <div style={{ padding: '40px 32px', height: '100vh', overflow: 'hidden' }}>
                <Header filter={filter} setFilter={setFilter} platformIcons={platformIcons} platformColors={platformColors} />
                <Board statuses={statuses} filter={filter} platformIcons={platformIcons} platformColors={platformColors} setEditingIdea={setEditingIdea} setEditContent={setEditContent} setPrediction={setPrediction} />
                {
                    editingIdea && (
                        <EditDraftModal
                            editingIdea={editingIdea}
                            editContent={editContent}
                            setEditContent={setEditContent}
                            handleSaveEdit={handleSaveEdit}
                            handleCancelEdit={handleCancelEdit}
                            prediction={prediction}
                            predicting={predicting}
                            setPrediction={setPrediction}
                            setPredicting={setPredicting}
                        />
                    )
                }
            </div>
        </Layout>
    );
}
