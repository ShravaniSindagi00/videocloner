import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto';

export async function POST(req) {
    try {
        const { username, password, first_name, last_name, name, fullname } = await req.json();

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        const encryptedUsername = encrypt(username);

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

        return NextResponse.json({ message: 'User created successfully', user: { id: data.id, username: decryptedUsername } }, { status: 201 });
    } catch (error) {
        console.error('Signup error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
