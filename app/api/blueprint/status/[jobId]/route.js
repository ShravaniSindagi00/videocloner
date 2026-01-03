
import { NextResponse } from 'next/server';
import { BlueprintEngine } from '@/lib/blueprint-engine';

export async function GET(req, { params }) {
    try {
        const { jobId } = await params; // Next.js 15+ params are async

        if (!jobId) {
            return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
        }

        const job = BlueprintEngine.getJob(jobId);

        if (!job) {
            return NextResponse.json({ error: 'Job not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            job: {
                id: job.id,
                status: job.status,
                progress: job.progress,
                eta: job.etaSeconds,
                logs: job.logs, // Exposed for UI transparency "Scanning scenes..."
                result: job.result, // Will be null until status === 'ready'
                error: job.error
            }
        });

    } catch (error) {
        console.error('Job Status Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch job status' },
            { status: 500 }
        );
    }
}
