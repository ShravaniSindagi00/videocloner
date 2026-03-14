import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { signUserToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto';
import { lookupReferralCode, applyReferral, generateReferralCode } from '@/lib/referral';

export async function POST(req) {
    try {
        const { username, otp } = await req.json();

        if (!username || !otp) {
            return NextResponse.json({ error: 'Email and OTP are required' }, { status: 400 });
        }

        const normalizedEmail = username.toLowerCase();

        // Look up OTP record
        const { data: otpRecord, error: otpFetchError } = await supabase
            .from('otp_verifications')
            .select('*')
            .eq('email', normalizedEmail)
            .gt('expires_at', new Date().toISOString())
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (otpFetchError || !otpRecord) {
            return NextResponse.json({ error: 'OTP expired or not found. Please request a new code.' }, { status: 400 });
        }

        // Verify OTP
        const isMatch = await bcrypt.compare(otp.trim(), otpRecord.otp_hash);
        if (!isMatch) {
            return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
        }

        // OTP is valid — delete the record immediately
        await supabase.from('otp_verifications').delete().eq('id', otpRecord.id);

        // Extract pending registration data
        const { username: pendingEmail, password, name, referral_code } = otpRecord.payload;

        // Double-check user doesn't already exist (race condition guard)
        const encryptedUsername = encrypt(pendingEmail);
        const { data: existingUser } = await supabase
            .from('users')
            .select('username')
            .or(`username.eq.${encryptedUsername},username.eq.${pendingEmail}`)
            .maybeSingle();

        if (existingUser) {
            return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
        }

        // Hash password and create user
        const hashedPassword = await bcrypt.hash(password, 10);

        // Determine names
        let finalFirstName, finalLastName, finalFullName;
        finalFullName = name;
        if (finalFullName) {
            const parts = finalFullName.trim().split(' ');
            finalFirstName = parts[0];
            if (parts.length > 1) finalLastName = parts.slice(1).join(' ');
        }

        const newUser = {
            username: encryptedUsername,
            password: hashedPassword,
            email_verified: true,
            ...(finalFirstName && { first_name: finalFirstName }),
            ...(finalLastName && { last_name: finalLastName }),
            ...(finalFullName && { fullname: finalFullName }),
        };

        const { data, error } = await supabase
            .from('users')
            .insert([newUser])
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Grant 50 free credits
        const { error: tokenError } = await supabase
            .from('user_tokens')
            .insert([{ user_id: data.id, balance: 50 }]);

        if (tokenError) {
            console.error('Failed to initialize user tokens:', tokenError);
        }

        // Generate referral code for new user
        try {
            await generateReferralCode(data.id);
        } catch (err) {
            console.error('Failed to generate referral code for new user:', err);
        }

        // Apply referral if provided
        let referralResult = null;
        if (referral_code) {
            const referrerId = await lookupReferralCode(referral_code);
            if (referrerId && String(referrerId) !== String(data.id)) {
                referralResult = await applyReferral(referrerId, data.id, referral_code);
            }
        }

        // Issue session token (includes basic user profile info)
        const decryptedUsername = decrypt(data.username);
        const token = await signUserToken(data, decryptedUsername);

        const cookieStore = await cookies();
        cookieStore.set('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7 // 7 days
        });

        return NextResponse.json({
            message: 'Account created successfully',
            user: { id: data.id, username: decryptedUsername },
            referral: referralResult ? { applied: true, bonusCredits: referralResult.refereeReward } : null
        }, { status: 201 });

    } catch (error) {
        console.error('Verify OTP error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
