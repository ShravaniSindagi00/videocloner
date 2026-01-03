

import BlueprintStudio from '@/components/BlueprintStudio';
import Layout from '@/components/Layout';

export default async function BlueprintStudioPage({ searchParams }) {
    const params = await searchParams;
    const initialVideo = params?.video || '';
    const initialNiche = params?.niche || '';

    return (
        <Layout currentView="blueprint-studio">
            <BlueprintStudio initialVideoUrl={initialVideo} initialNiche={initialNiche} />
        </Layout>
    );
}
