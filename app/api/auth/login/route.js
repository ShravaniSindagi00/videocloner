import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { signUserToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto';

export async function POST(req) {
    try {
        if (!supabase) {
            return NextResponse.json({ error: 'Database not configured. Please check environment variables.' }, { status: 503 });
        }

        const { username, password } = await req.json();

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(username)) {
            return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
        }

        const normalizedUsername = username.toLowerCase();
        const encryptedUsername = encrypt(normalizedUsername);

        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .or(`username.eq.${encryptedUsername},username.eq.${username}`)
            .maybeSingle();

        if (error || !user) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        // Generate Token (includes user info for downstream APIs)
        const decryptedUsername = decrypt(user.username);
        const token = await signUserToken(user, decryptedUsername);

        // Set Cookie
        const cookieStore = await cookies();
        cookieStore.set('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7 // 7 days
        });

        return NextResponse.json({ message: 'Login successful', user: { id: user.id, username: decryptedUsername } }, { status: 200 });

    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
