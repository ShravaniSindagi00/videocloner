import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { encrypt } from '@/lib/crypto';

const resend = new Resend(process.env.RESEND_API_KEY);

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req) {
    try {
        const { username, password, name, referral_code } = await req.json();

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(username)) {
            return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
        }

        // Password strength validation
        if (password.length < 8) {
            return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
        }
        if (!/[A-Z]/.test(password)) {
            return NextResponse.json({ error: 'Password must contain at least one uppercase letter' }, { status: 400 });
        }
        if (!/[a-z]/.test(password)) {
            return NextResponse.json({ error: 'Password must contain at least one lowercase letter' }, { status: 400 });
        }
        if (!/[0-9]/.test(password)) {
            return NextResponse.json({ error: 'Password must contain at least one number' }, { status: 400 });
        }
        if (!/[^A-Za-z0-9]/.test(password)) {
            return NextResponse.json({ error: 'Password must contain at least one special character' }, { status: 400 });
        }

        const normalizedEmail = username.toLowerCase();
        const encryptedUsername = encrypt(normalizedEmail);

        // Check if user already exists
        const { data: existingUser } = await supabase
            .from('users')
            .select('username')
            .or(`username.eq.${encryptedUsername},username.eq.${normalizedEmail}`)
            .maybeSingle();

        if (existingUser) {
            return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
        }

        // Generate and hash OTP
        const otp = generateOTP();
        const otpHash = await bcrypt.hash(otp, 10);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Delete any existing OTPs for this email (only one active at a time)
        await supabase
            .from('otp_verifications')
            .delete()
            .eq('email', normalizedEmail);

        // Store OTP and pending registration payload
        const { error: otpError } = await supabase
            .from('otp_verifications')
            .insert([{
                email: normalizedEmail,
                otp_hash: otpHash,
                payload: { username: normalizedEmail, password, name, referral_code },
                expires_at: expiresAt.toISOString()
            }]);

        if (otpError) {
            console.error('Failed to store OTP:', otpError);
            return NextResponse.json({ error: 'Failed to send OTP. Please try again.' }, { status: 500 });
        }

        // Send OTP email via Resend
        const { error: emailError } = await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
            to: normalizedEmail,
            subject: 'Your verification code',
            html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 24px; background: #ffffff;">
                    <div style="text-align: center; margin-bottom: 32px;">
                        <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #2563eb, #7c3aed); border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                            <span style="font-size: 26px;">🔐</span>
                        </div>
                        <h1 style="font-size: 22px; font-weight: 700; color: #111827; margin: 0 0 8px;">Verify your email</h1>
                        <p style="font-size: 15px; color: #6b7280; margin: 0;">Enter the code below to complete your sign up</p>
                    </div>

                    <div style="background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 16px; padding: 28px; text-align: center; margin-bottom: 28px;">
                        <p style="font-size: 13px; font-weight: 600; color: #6b7280; letter-spacing: 1px; text-transform: uppercase; margin: 0 0 12px;">Your verification code</p>
                        <div style="font-size: 42px; font-weight: 800; letter-spacing: 10px; color: #111827; font-variant-numeric: tabular-nums;">${otp}</div>
                        <p style="font-size: 13px; color: #9ca3af; margin: 12px 0 0;">Expires in <strong>10 minutes</strong></p>
                    </div>

                    <p style="font-size: 13px; color: #9ca3af; text-align: center; margin: 0;">
                        If you didn't request this, you can safely ignore this email.
                    </p>
                </div>
            `
        });

        if (emailError) {
            console.error('Failed to send OTP email:', emailError);
            // Cleanup the stored OTP
            await supabase.from('otp_verifications').delete().eq('email', normalizedEmail);
            return NextResponse.json({ error: 'Failed to send verification email. Please try again.' }, { status: 500 });
        }

        return NextResponse.json({ message: 'Verification code sent to your email' }, { status: 200 });

    } catch (error) {
        console.error('Send OTP error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
