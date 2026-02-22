import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto';
import { lookupReferralCode, applyReferral, generateReferralCode } from '@/lib/referral';

export async function POST(req) {
    try {
        const { username, password, first_name, last_name, name, fullname, referral_code } = await req.json();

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

        const normalizedUsername = username.toLowerCase();
        const encryptedUsername = encrypt(normalizedUsername);

        // Check if user already exists (backward compatible check)
        const { data: existingUser, error: fetchError } = await supabase
            .from('users')
            .select('username')
            .or(`username.eq.${encryptedUsername},username.eq.${username}`)
            .maybeSingle();

        if (existingUser) {
            return NextResponse.json({ error: 'Username already exists' }, { status: 409 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Determine names
        let finalFirstName = first_name;
        let finalLastName = last_name;
        let finalFullName = fullname || name;

        if (!finalFirstName && finalFullName) {
            const parts = finalFullName.trim().split(' ');
            finalFirstName = parts[0];
            if (parts.length > 1) {
                finalLastName = parts.slice(1).join(' ');
            }
        }

        if (!finalFullName && finalFirstName) {
            finalFullName = finalFirstName + (finalLastName ? ' ' + finalLastName : '');
        }

        let newUser = { username: encryptedUsername, password: hashedPassword };
        if (finalFirstName) newUser.first_name = finalFirstName;
        if (finalLastName) newUser.last_name = finalLastName;
        if (finalFullName) newUser.fullname = finalFullName;

        const { data, error } = await supabase
            .from('users')
            .insert([newUser])
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Grant 50 free credits to the new user
        const { error: tokenError } = await supabase
            .from('user_tokens')
            .insert([{ user_id: data.id, balance: 50 }]);

        if (tokenError) {
            console.error('Failed to initialize user tokens:', tokenError);
        }

        // ── Referral Processing ──
        // Generate a referral code for this new user
        generateReferralCode(data.id).catch(err => {
            console.error('Failed to generate referral code for new user:', err);
        });

        // If they used a referral code, apply it
        let referralResult = null;
        if (referral_code) {
            console.log(`[Referral] Processing code: ${referral_code} for new user ${data.id}`);
            const referrerId = await lookupReferralCode(referral_code);
            console.log(`[Referral] Lookup result: referrerId=${referrerId} (type: ${typeof referrerId}), newUserId=${data.id} (type: ${typeof data.id})`);
            if (referrerId && String(referrerId) !== String(data.id)) {
                referralResult = await applyReferral(referrerId, data.id, referral_code);
                console.log(`[Referral] Applied code ${referral_code}: `, referralResult);
            } else if (!referrerId) {
                console.error(`[Referral] Code ${referral_code} not found in referral_codes table`);
            } else {
                console.error(`[Referral] Self-referral blocked: referrerId=${referrerId}, newUserId=${data.id}`);
            }
        }

        // Generate Token
        const decryptedUsername = decrypt(data.username);
        const token = await signToken({ sub: data.id, username: decryptedUsername });

        // Set Cookie
        const cookieStore = await cookies();
        cookieStore.set('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7 // 7 days
        });

        return NextResponse.json({
            message: 'User created successfully',
            user: { id: data.id, username: decryptedUsername },
            referral: referralResult ? { applied: true, bonusCredits: referralResult.refereeReward } : null
        }, { status: 201 });
    } catch (error) {
        console.error('Signup error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
