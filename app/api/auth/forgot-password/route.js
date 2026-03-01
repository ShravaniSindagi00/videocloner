import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import crypto from 'crypto';
import { encrypt } from '@/lib/crypto';


const resend = new Resend(process.env.RESEND_API_KEY);

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function POST(req) {
  try {
    const { username } = await req.json();

    if (!username) {
      return NextResponse.json({ message: 'If an account exists, a reset link was sent.' });
    }

    const normalizedEmail = username.toLowerCase();
    const encryptedEmail = encrypt(normalizedEmail);

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .or(`username.eq.${encryptedEmail},username.eq.${normalizedEmail}`)
      .maybeSingle();

    // Always return generic message (no enumeration)
    if (!user) {
      return NextResponse.json({ message: 'If an account exists, a reset link was sent.' });
    }

    // Rate limiting: check for recent requests (same user, within last 9 mins)
    const nineMinutesAgo = new Date(Date.now() - 9 * 60 * 1000).toISOString();
    const { data: recentRequests } = await supabase
      .from('password_resets')
      .select('id')
      .eq('user_id', user.id)
      .gte('created_at', nineMinutesAgo)
      .limit(1);

    if (recentRequests && recentRequests.length > 0) {
      return NextResponse.json(
        { message: 'Please wait at least 10 minutes before requesting another reset link.' },
        { status: 429 }
      );
    }

    // Generate raw token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Invalidate old active tokens
    await supabase
      .from('password_resets')
      .update({ consumed_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('consumed_at', null);

    // Insert new reset token
    const { error: insertError } = await supabase
      .from('password_resets')
      .insert([{
        user_id: user.id,
        token_hash: tokenHash,
        expires_at: expiresAt.toISOString()
      }]);

    if (insertError) {
      console.error(insertError);
      return NextResponse.json({ message: 'If an account exists, a reset link was sent.' });
    }

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password/${rawToken}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',sans-serif;">
  <div style="max-width:600px; margin:0 auto; padding:40px 20px;">

   

    <!-- Main Card -->
    <div style="background:white; border-radius:16px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.08);">

      <!-- Gradient Header -->
      <div style="background:linear-gradient(135deg,#2563eb,#7c3aed); padding:32px; text-align:center;">
        <div style="font-size:48px; margin-bottom:12px;">🔐</div>
        <h1 style="font-size:24px; font-weight:700; color:white; margin:0;">
          Reset Your Password
        </h1>
      </div>

      <!-- Body -->
      <div style="padding:32px;">
        <p style="font-size:16px; color:#374151; line-height:1.7; margin:0 0 24px;">
          We received a request to reset your password. Click the button below to set a new one.
        </p>

        <div style="background:#f9fafb; border-radius:12px; padding:16px 20px; margin-bottom:24px;">
          <p style="font-size:14px; color:#374151; margin:0;">
            ⏳ This link will expire in <strong>10 minutes</strong> for security reasons.
          </p>
        </div>

        <!-- CTA Button -->
        <div style="text-align:center; margin-bottom:24px;">
          <a href="${resetUrl}" 
             style="display:inline-block; padding:14px 36px; background:linear-gradient(135deg,#2563eb,#7c3aed); color:white; text-decoration:none; border-radius:10px; font-weight:700; font-size:15px;">
             Reset Password
          </a>
        </div>

        <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;">

        <p style="font-size:13px; color:#6b7280; margin:0; line-height:1.6;">
          If you didn’t request this, you can safely ignore this email. Your password will remain unchanged.
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align:center; padding:24px 0;">
      <p style="font-size:12px; color:#9ca3af; margin:0;">
        © ${new Date().getFullYear()} Emuliance
      </p>
    </div>

  </div>
</body>
</html>
`;

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: normalizedEmail,
      subject: 'Reset Your Emuliance Password',
      html
    });

    return NextResponse.json({ message: 'If an account exists, a reset link was sent.' });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: 'If an account exists, a reset link was sent.' });
  }
}