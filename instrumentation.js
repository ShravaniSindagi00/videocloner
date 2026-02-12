export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { interceptConsole } = await import('@/lib/logger');
        interceptConsole('nextjs-app');
    }
}
