'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { YouTube } from '@/lib/youtube';

import Header from '@/components/channels/discover/Header';
import SearchForm from '@/components/channels/discover/SearchForm';
import SearchResults from '@/components/channels/discover/SearchResults';

export default function DiscoverChannelsPage() {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    // Helper to extract topics from description
    const extractTopics = (description, query) => {
        if (!description) return [query, 'Content', 'Videos'];
        const words = description.split(/\s+/).filter(w => w.length > 4);
        const topics = [];

        // Add query term
        const queryWord = query.split(' ')[0];
        if (queryWord) topics.push(queryWord);

        // Add 4-5 random words from description
        const uniqueWords = [...new Set(words)];
        for (let i = 0; i < 4 && uniqueWords.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * uniqueWords.length);
            const word = uniqueWords[randomIndex].replace(/[^a-zA-Z]/g, '');
            if (word && word.length > 3 && !topics.includes(word)) {
                topics.push(word);
            }
            uniqueWords.splice(randomIndex, 1);
        }
        return topics.slice(0, 5);
    };

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setResults([]);

        try {
            const data = await YouTube.searchChannels(query);
            if (data && data.channels) {
                // Enhance with topics
                const enhancedResults = data.channels.map(ch => ({
                    ...ch,
                    bio: ch.description || 'No description available',
                    topics: extractTopics(ch.description, query)
                }));
                setResults(enhancedResults);
            } else {
                setResults([]);
            }
        } catch (error) {
            console.error("Search failed:", error);
            alert("Failed to search channels. Please try again.");
            setResults([]);
        } finally {
            setHasSearched(true);
            setLoading(false);
        }
    };

    const handleNavigation = (view) => {
        router.push(`/?view=${view}`);
    };

    return (
        <Layout currentView="channels" onNavigate={handleNavigation}>
            <div
                className="view-container"
                style={{ maxWidth: "1000px", margin: "0 auto" }}
            >
                {!hasSearched ? (
                    <div className="flex flex-col gap-6 w-full justify-center max-w-3xl mx-auto pt-20">
                        <Header />
                        <SearchForm
                            query={query}
                            setQuery={setQuery}
                            handleSearch={handleSearch}
                            loading={loading}
                        />
                    </div>
                ) : (
                    <SearchResults
                        results={results}
                        query={query}
                        setHasSearched={setHasSearched}
                    />
                )}
            </div>
        </Layout>
    );
}

