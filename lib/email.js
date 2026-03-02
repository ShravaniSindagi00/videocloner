/**
 * Email Service (Resend)
 * Handles sending referral notification emails
 */

import { Resend } from 'resend';
import { decrypt } from './crypto';

const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Emuliance <onboarding@resend.dev>';

/**
 * Send referral notification email to the referrer
 */
export async function sendReferralEmail({ referrerName, referredName, referrerEmail, totalReferrals, totalCreditsEarned }) {
    if (!resend) {
        console.warn('Resend not configured, skipping email');
        return;
    }

    // Decrypt the referrer's email (stored encrypted in DB)
    let toEmail;
    try {
        toEmail = decrypt(referrerEmail);
    } catch {
        console.error('Failed to decrypt referrer email');
        return;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#f3f4f6; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',sans-serif;">
        <div style="max-width:600px; margin:0 auto; padding:40px 20px;">

            <!-- Logo / Brand Header -->
            <div style="text-align:center; margin-bottom:24px;">
                <h2 style="margin:0; font-size:24px; font-weight:800; letter-spacing:-0.5px;">
                    <span style="color:#2563eb;">Emu</span><span style="color:#111827;">liance</span>
                </h2>
                <p style="margin:4px 0 0; font-size:12px; color:#9ca3af; text-transform:uppercase; letter-spacing:1.5px;">Social Media Intelligence</p>
            </div>

            <!-- Main Card -->
            <div style="background:white; border-radius:16px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.08);">

                <!-- Gradient Header -->
                <div style="background:linear-gradient(135deg,#2563eb,#7c3aed); padding:32px; text-align:center;">
                    <div style="font-size:48px; margin-bottom:12px;">🎉</div>
                    <h1 style="font-size:24px; font-weight:700; color:white; margin:0;">
                        Your referral just joined!
                    </h1>
                </div>

                <!-- Body -->
                <div style="padding:32px;">
                    <p style="font-size:16px; color:#374151; line-height:1.7; margin:0 0 24px;">
                        Hey ${referrerName}, great news — <strong style="color:#111827;">${referredName}</strong> just signed up for Emuliance using your referral link. As a thank you, we've added credits to your account!
                    </p>

                    <!-- Stats Row -->
                    <div style="display:flex; justify-content:center; gap:16px; margin:0 auto 24px; max-width:400px;">
                        <div style="flex:1; background:#eff6ff; border-radius:12px; padding:20px; text-align:center;">
                            <p style="font-size:12px; font-weight:700; color:#6b7280; text-transform:uppercase; letter-spacing:0.5px; margin:0 0 6px;">Credits Earned</p>
                            <p style="font-size:36px; font-weight:800; color:#2563eb; margin:0;">+25</p>
                        </div>
                        <div style="flex:1; background:#f5f3ff; border-radius:12px; padding:20px; text-align:center;">
                            <p style="font-size:12px; font-weight:700; color:#6b7280; text-transform:uppercase; letter-spacing:0.5px; margin:0 0 6px;">Total Referrals</p>
                            <p style="font-size:36px; font-weight:800; color:#7c3aed; margin:0;">${totalReferrals}</p>
                        </div>
                    </div>

                    <!-- Progress -->
                    <div style="background:#f9fafb; border-radius:12px; padding:16px 20px; margin-bottom:24px;">
                        <p style="font-size:14px; color:#374151; margin:0; line-height:1.6;">
                            You've earned <strong>${totalCreditsEarned} credits</strong> total from referrals. Each credit lets you generate scripts, analyze videos, and discover creators on our platform.
                        </p>
                    </div>

                    <!-- CTA Button -->
                    <div style="text-align:center; margin-bottom:24px;">
                        <a href="https://app.emulaince.com/referrals" style="display:inline-block; padding:14px 36px; background:linear-gradient(135deg,#2563eb,#7c3aed); color:white; text-decoration:none; border-radius:10px; font-weight:700; font-size:15px;">
                            View Your Referrals
                        </a>
                    </div>

                    <!-- Divider -->
                    <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;">

                    <!-- Keep Sharing Section -->
                    <div style="text-align:center;">
                        <p style="font-size:14px; font-weight:700; color:#111827; margin:0 0 8px;">Keep sharing, keep earning 🚀</p>
                        <p style="font-size:13px; color:#6b7280; margin:0; line-height:1.6;">
                            For every friend that joins using your link, you get <strong>+25 credits</strong> and they get <strong>+10 bonus credits</strong> to get started.
                        </p>
                    </div>
                </div>
            </div>

            <!-- Footer -->
            <div style="text-align:center; padding:24px 0;">
                <p style="font-size:12px; color:#9ca3af; margin:0 0 4px;">
                    © ${new Date().getFullYear()} Emuliance · AI-Powered Content Intelligence
                </p>
                <p style="font-size:11px; color:#d1d5db; margin:0;">
                    You're receiving this because someone used your referral link.
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: toEmail,
            subject: '🎉 Your friend just joined Emuliance!',
            html
        });
        console.log(`[Email] Referral notification sent to ${toEmail}`);
    } catch (err) {
        console.error('[Email] Failed to send:', err);
        throw err;
    }
}

/**
 * Send "referral subscribed" email when referred user upgrades
 */
export async function sendReferralSubscribedEmail({ referrerName, referredName, referrerEmail }) {
    if (!resend) {
        console.warn('Resend not configured, skipping email');
        return;
    }

    let toEmail;
    try {
        toEmail = decrypt(referrerEmail);
    } catch {
        console.error('Failed to decrypt referrer email');
        return;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#f9fafb; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
        <div style="max-width:560px; margin:0 auto; padding:40px 20px;">
            <div style="text-align:center; margin-bottom:32px;">
                <div style="display:inline-block; width:48px; height:48px; background:linear-gradient(135deg,#f59e0b,#ef4444); border-radius:12px; line-height:48px; font-size:24px;">
                    💰
                </div>
            </div>

            <div style="background:white; border-radius:16px; padding:32px; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <h1 style="font-size:22px; font-weight:700; color:#111827; margin:0 0 8px;">
                    Your referral just subscribed!
                </h1>
                <p style="font-size:15px; color:#6b7280; margin:0 0 24px; line-height:1.6;">
                    Hey ${referrerName}, exciting news — <strong>${referredName}</strong> just upgraded to a paid plan!
                </p>

                <div style="background:#fef3c7; border-radius:12px; padding:16px; text-align:center;">
                    <p style="font-size:14px; color:#92400e; margin:0; font-weight:600;">
                        🏆 You may be eligible for a cash reward! We'll be in touch soon.
                    </p>
                </div>
            </div>

            <p style="text-align:center; font-size:12px; color:#9ca3af; margin-top:24px;">
                Emuliance · Social Media Intelligence
            </p>
        </div>
    </body>
    </html>
    `;

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: toEmail,
            subject: '💰 Your referral just subscribed!',
            html
        });
        console.log(`[Email] Subscription notification sent to ${toEmail}`);
    } catch (err) {
        console.error('[Email] Failed to send:', err);
        throw err;
    }
}

/**
 * Send subscription success email when user upgrades
 */
export async function sendSubscriptionSuccessEmail({ userName, userEmail, planName, credits }) {
    if (!resend) {
        console.warn('Resend not configured, skipping email');
        return;
    }

    let toEmail;
    try {
        toEmail = decrypt(userEmail);
    } catch {
        // If decrypt fails, we assume it's an unencrypted plain email, just in case
        toEmail = userEmail;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#f9fafb; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
        <div style="max-width:560px; margin:0 auto; padding:40px 20px;">
            <div style="text-align:center; margin-bottom:32px;">
                <div style="display:inline-block; width:48px; height:48px; background:linear-gradient(135deg,#10b981,#3b82f6); border-radius:12px; line-height:48px; font-size:24px;">
                    🚀
                </div>
            </div>

            <div style="background:white; border-radius:16px; padding:32px; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <h1 style="font-size:22px; font-weight:700; color:#111827; margin:0 0 8px;">
                    Welcome to the ${planName} plan!
                </h1>
                <p style="font-size:15px; color:#6b7280; margin:0 0 24px; line-height:1.6;">
                    Hey ${userName}, your subscription was successful. You now have <strong>${credits} credits</strong> added to your account!
                </p>

                <div style="background:#eff6ff; border-radius:12px; padding:16px; text-align:center;">
                    <p style="font-size:14px; color:#1d4ed8; margin:0; font-weight:600;">
                        Ready to create some magic? Go to your dashboard and start creating!
                    </p>
                </div>
                
                <!-- CTA Button -->
                <div style="text-align:center; margin-top:24px;">
                    <a href="https://app.emulaince.com" style="display:inline-block; padding:14px 36px; background:linear-gradient(135deg,#2563eb,#7c3aed); color:white; text-decoration:none; border-radius:10px; font-weight:700; font-size:15px;">
                        Go to Dashboard
                    </a>
                </div>
            </div>

            <p style="text-align:center; font-size:12px; color:#9ca3af; margin-top:24px;">
                Emuliance · Social Media Intelligence
            </p>
        </div>
    </body>
    </html>
    `;

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: toEmail,
            subject: '🚀 Subscription Successful!',
            html
        });
        console.log(`[Email] Subscription success notification sent to ${toEmail}`);
    } catch (err) {
        console.error('[Email] Failed to send subscription success email:', err);
        throw err;
    }
}

/**
 * Send subscription cancellation email
 */
export async function sendSubscriptionCanceledEmail({ userName, userEmail, planName, endDate }) {
    if (!resend) {
        console.warn('Resend not configured, skipping email');
        return;
    }

    let toEmail;
    try {
        toEmail = decrypt(userEmail);
    } catch {
        toEmail = userEmail;
    }

    // Format date nicely (e.g., March 27, 2026)
    let formattedEndDate = '';
    try {
        const dateObj =
            typeof endDate === 'number'
                ? new Date(endDate * 1000)
                : new Date(endDate);

        formattedEndDate = dateObj.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    } catch {
        formattedEndDate = endDate;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#f9fafb; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
        <div style="max-width:560px; margin:0 auto; padding:40px 20px;">
            <div style="text-align:center; margin-bottom:32px;">
                <div style="display:inline-block; width:48px; height:48px; background:#fef2f2; border-radius:12px; line-height:48px; font-size:24px; color:#ef4444;">
                    <i class="fa-solid fa-ban"></i>
                </div>
            </div>

            <div style="background:white; border-radius:16px; padding:32px; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <h1 style="font-size:22px; font-weight:700; color:#111827; margin:0 0 8px;">
                    Subscription Canceled
                </h1>
                <p style="font-size:15px; color:#6b7280; margin:0 0 24px; line-height:1.6;">
                    Hey ${userName}, we received your request to cancel your <strong>${planName}</strong> plan.
                </p>

                <div style="background:#fef2f2; border-radius:12px; padding:16px; text-align:center; border: 1px solid #fecaca;">
                    <p style="font-size:14px; color:#991b1b; margin:0; font-weight:600;">
                        Wait, here's what happens next:
                    </p>
                    <p style="font-size:14px; color:#991b1b; margin:8px 0 0;">
                         Your benefits are still active until <strong>${formattedEndDate}</strong>. We'll be sad to see you go!
                    </p>
                </div>
                
                <!-- CTA Button -->
                <div style="text-align:center; margin-top:24px;">
                    <a href="https://app.emulaince.com/billing" style="display:inline-block; padding:14px 36px; background:#f3f4f6; color:#111827; text-decoration:none; border-radius:10px; font-weight:700; font-size:15px; border: 1px solid #e5e7eb;">
                        Reactivate Subscription
                    </a>
                </div>
            </div>

            <p style="text-align:center; font-size:12px; color:#9ca3af; margin-top:24px;">
                Emuliance · Social Media Intelligence
            </p>
        </div>
    </body>
    </html>
    `;

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: toEmail,
            subject: 'Subscription Canceled',
            html
        });
        console.log(`[Email] Subscription cancellation notification sent to ${toEmail}`);
    } catch (err) {
        console.error('[Email] Failed to send subscription cancellation email:', err);
        throw err;
    }
}

