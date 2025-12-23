'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import Editor from '@/components/Scripts/Editor';

export default function ScreensPage() {
    const [text, setText] = useState(`Just because it's Martini Racing: 79,000.

Dealer, you got to understand the value here.

You realize we're talking about one of only 1500 Porsche 911 Carrera 991.1 3L with the Martini Racing livery?

This isn't your average Porsche we're dealing with.

Look at the racing history on this thing.

Cars with racing pedigree like this literally sell for 3 to 5 times what regular models go for.

70 grand is my bottom line.

I have seen 9 year olds drive em.

They're investments that are outperforming the stock market with double digit growth annually.

Collectors are fighting over these things.

I'll wait out a young man.

Come on now.

I just took this in an hour ago.

I'm trying to make a living here too.

The market is hot but I still need to turn a profit.

Fine, can we meet in the middle?

77 and I'll throw in a full detail plus fix that chip on the fender I showed you in the photos.

You know that's more than fair.

These Martini Racing Porsches are appreciating faster than gold right now.

Deal.

Let me get the paperwork started.

Unbelievable.

Took this beauty in on trade 40 minutes ago and just flipped it for 77 grand.

The guy who traded it in got a Trackhawk Cobra instead.

His loss is your gain.

This is why I love this business.

In and out, no nonsense, everyone walks away happy.

And that's how you close a deal on a collector's dream in less than two hours.`);

    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const remixScript = localStorage.getItem('remix_script');
        if (remixScript) {
            // Remove immediately to prevent double-firing in StrictMode or re-renders
            localStorage.removeItem('remix_script');
            setIsLoading(true);
            // Set the original script first while loading (optional, but good UX to see something)
            // Actually, user asked to "present the remixed script", implying replace it.
            // Let's fetch then set.

            fetch('/api/gemini/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    prompt: `Remix this script to make it more engaging and viral, but keep the core message:

${remixScript}`
                }),
            })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        setText(data.data);
                    } else {
                        console.error('Remix failed:', data.error, data.details);
                        setText(remixScript); // Fallback to original
                    }
                })
                .catch(err => {
                    console.error('Remix error:', err);
                    setText(remixScript); // Fallback to original
                })
                .finally(() => {
                    setIsLoading(false);
                });
        }
    }, []);

    return (
        <Layout currentView="scripts">
            <div className="bg-white min-h-screen text-black font-sans p-6 -m-8 relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-white/80 z-50 flex items-center justify-center backdrop-blur-sm">
                        <div className="flex flex-col items-center gap-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-blue-600"></div>
                            <p className="text-gray-600 font-medium animate-pulse">Remixing your script...</p>
                        </div>
                    </div>
                )}
                <Editor content={text} onContentChange={setText} />
            </div>
        </Layout>
    );
}
