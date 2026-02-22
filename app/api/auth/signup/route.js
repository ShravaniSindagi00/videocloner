import { NextResponse } from 'next/server';

export async function POST(req) {
    // This legacy route is deprecated in favor of the new OTP verification flow.
    // Clients should use /api/auth/send-otp and /api/auth/verify-otp instead.
    return NextResponse.json({
        error: 'Direct signup is deprecated. Please use the email verification flow (/api/auth/send-otp).'
    }, { status: 400 });
}
