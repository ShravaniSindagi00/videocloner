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

    useEffect(() => {
        const remixScript = localStorage.getItem('remix_script');
        if (remixScript) {
            setText(remixScript);
            localStorage.removeItem('remix_script');
        }
    }, []);

    return (
        <Layout currentView="scripts">
            <div className="bg-white min-h-screen text-black font-sans p-6 -m-8">
                <Editor content={text} onContentChange={setText} />
            </div>
        </Layout>
    );
}
