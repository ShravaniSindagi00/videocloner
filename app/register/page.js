"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef, Suspense } from "react";

// ─── shared styles ───────────────────────────────────────────────────────────
const inputBase = {
  width: '100%',
  padding: '14px 16px',
  paddingLeft: '44px',
  fontSize: '15px',
  border: '2px solid #e5e7eb',
  borderRadius: '12px',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  background: '#f9fafb',
  boxSizing: 'border-box',
};
const inputFocus = (e) => {
  e.target.style.border = '2px solid transparent';
  e.target.style.background = 'linear-gradient(white, white) padding-box, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%) border-box';
  e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
};
const inputBlur = (e) => {
  e.target.style.border = '2px solid #e5e7eb';
  e.target.style.boxShadow = 'none';
  e.target.style.background = '#f9fafb';
};

function RegisterForm() {
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef([]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const referralCode = searchParams.get('ref') || '';

  // Countdown timer for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // ── Step 1: Send OTP ─────────────────────────────────────────────────────
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, password, name, referral_code: referralCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setStep('otp');
      setResendCooldown(60);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ───────────────────────────────────────────────────
  const handleVerifyOtp = async (e, directCode = null) => {
    e?.preventDefault();
    const code = directCode || otp.join('');
    if (code.length < 6) {
      setError('Please enter the full 6-digit code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, otp: code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      router.push('/onboarding');
    } catch (err) {
      setError(err.message);
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP ────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError('');
    setOtp(['', '', '', '', '', '']);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, password, name, referral_code: referralCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setResendCooldown(60);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── OTP digit input handler ───────────────────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    // Auto-submit when all 6 digits filled
    if (value && index === 5 && next.every(d => d !== '')) {
      handleVerifyOtp(null, next.join(''));
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...otp];
    pasted.split('').forEach((d, i) => { next[i] = d; });
    setOtp(next);
    const lastFilled = Math.min(pasted.length, 5);
    otpRefs.current[lastFilled]?.focus();
  };

  // ── Shared layout wrapper ────────────────────────────────────────────────
  const card = (children) => (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #6B8DD6 100%)',
      padding: '20px', position: 'relative', overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: '10%', left: '10%', width: '300px', height: '300px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: '10%', right: '10%', width: '400px', height: '400px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%', filter: 'blur(100px)' }} />
      <div style={{
        background: 'white', borderRadius: '24px', padding: '48px',
        width: '100%', maxWidth: '440px',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
        position: 'relative', zIndex: 1
      }}>
        {children}
      </div>
    </div>
  );

  const errorBox = error && (
    <div style={{
      background: '#fef2f2', border: '1px solid #fecaca',
      borderRadius: '12px', padding: '12px 16px', marginBottom: '24px',
      display: 'flex', alignItems: 'center', gap: '10px'
    }}>
      <i className="fa-solid fa-circle-exclamation" style={{ color: '#ef4444' }} />
      <span style={{ fontSize: '14px', color: '#dc2626' }}>{error}</span>
    </div>
  );

  const submitBtn = (label, loadingLabel) => (
    <button type="submit" disabled={loading} style={{
      width: '100%', padding: '14px', fontSize: '15px', fontWeight: '600',
      color: 'white',
      background: loading ? '#9ca3af' : 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
      border: 'none', borderRadius: '12px',
      cursor: loading ? 'not-allowed' : 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
      marginTop: '8px',
      boxShadow: loading ? 'none' : '0 4px 14px 0 rgba(37, 99, 235, 0.39)',
      transition: 'transform 0.2s, box-shadow 0.2s'
    }}>
      {loading
        ? <><i className="fa-solid fa-circle-notch fa-spin" />{loadingLabel}</>
        : <>{label}<i className="fa-solid fa-arrow-right" /></>}
    </button>
  );

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 1 — Registration form
  // ════════════════════════════════════════════════════════════════════════════
  if (step === 'form') return card(
    <>
      {/* Logo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{
          width: '64px', height: '64px',
          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
          borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '24px', boxShadow: '0 10px 15px -3px rgba(37, 99, 235, 0.3)'
        }}>
          <i className="fa-solid fa-video" style={{ fontSize: '28px', color: 'white' }} />
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px', textAlign: 'center' }}>
          Create your account
        </h1>
        <p style={{ fontSize: '15px', color: '#6b7280', textAlign: 'center' }}>
          Start your journey to viral content
        </p>
      </div>

      {/* Referral badge */}
      {referralCode && (
        <div style={{
          background: 'linear-gradient(135deg, #fef3c7, #fde68a)', border: '1px solid #f59e0b',
          borderRadius: '12px', padding: '12px 16px', marginBottom: '24px',
          display: 'flex', alignItems: 'center', gap: '10px'
        }}>
          <span style={{ fontSize: '20px' }}>🎁</span>
          <span style={{ fontSize: '14px', color: '#92400e', fontWeight: '600' }}>
            You were referred! You'll get <strong>+10 bonus credits</strong> on signup.
          </span>
        </div>
      )}

      {errorBox}

      <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Name */}
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Full Name</label>
          <div style={{ position: 'relative' }}>
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="John Doe" required style={inputBase} onFocus={inputFocus} onBlur={inputBlur} />
            <i className="fa-solid fa-user" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '16px' }} />
          </div>
        </div>

        {/* Email */}
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Email address</label>
          <div style={{ position: 'relative' }}>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com" required style={inputBase} onFocus={inputFocus} onBlur={inputBlur} />
            <i className="fa-solid fa-envelope" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '16px' }} />
          </div>
        </div>

        {/* Password */}
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Password</label>
          <div style={{ position: 'relative' }}>
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required style={{ ...inputBase, paddingRight: '44px' }} onFocus={inputFocus} onBlur={inputBlur} />
            <i className="fa-solid fa-lock" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '16px' }} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: 0 }}>
              <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
            </button>
          </div>
        </div>

        {submitBtn('Continue', 'Sending code...')}
      </form>

      <p style={{ textAlign: 'center', marginTop: '28px', fontSize: '14px', color: '#6b7280' }}>
        Already have an account?{' '}
        <Link href="/sign-in" style={{ 
          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          fontWeight: '600', 
          textDecoration: 'none' 
        }}>Sign in</Link>
      </p>
    </>
  );

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 2 — OTP entry
  // ════════════════════════════════════════════════════════════════════════════
  return card(
    <>
      {/* Icon */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{
          width: '64px', height: '64px',
          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
          borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '24px', boxShadow: '0 10px 15px -3px rgba(37, 99, 235, 0.3)'
        }}>
          <i className="fa-solid fa-envelope-open-text" style={{ fontSize: '26px', color: 'white' }} />
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: '700', color: '#111827', marginBottom: '8px', textAlign: 'center' }}>
          Check your email
        </h1>
        <p style={{ fontSize: '14px', color: '#6b7280', textAlign: 'center', lineHeight: '1.6' }}>
          We sent a 6-digit code to<br />
          <strong style={{ color: '#374151' }}>{email}</strong>
        </p>
      </div>

      {errorBox}

      <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* OTP boxes */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => { otpRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleOtpChange(i, e.target.value)}
              onKeyDown={e => handleOtpKeyDown(i, e)}
              onPaste={i === 0 ? handleOtpPaste : undefined}
              style={{
                width: '52px', height: '60px', textAlign: 'center',
                fontSize: '24px', fontWeight: '700', color: '#111827',
                border: digit ? '2px solid transparent' : '2px solid #e5e7eb',
                borderRadius: '12px', outline: 'none',
                background: digit ? 'linear-gradient(white, white) padding-box, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%) border-box' : '#f9fafb',
                transition: 'border-color 0.2s, background 0.2s',
              }}
              onFocus={e => { 
                e.target.style.border = '2px solid transparent';
                e.target.style.background = 'linear-gradient(white, white) padding-box, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%) border-box';
                e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; 
              }}
              onBlur={e => { 
                e.target.style.boxShadow = 'none'; 
                if (!digit) {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.background = '#f9fafb';
                }
              }}
            />
          ))}
        </div>

        {submitBtn('Verify & Create Account', 'Verifying...')}
      </form>

      {/* Resend + back */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '24px' }}>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
          Didn't receive the code?{' '}
          <button
            onClick={handleResend}
            disabled={resendCooldown > 0 || loading}
            style={{
              background: resendCooldown > 0 ? 'none' : 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
              WebkitBackgroundClip: resendCooldown > 0 ? 'unset' : 'text',
              WebkitTextFillColor: resendCooldown > 0 ? '#9ca3af' : 'transparent',
              backgroundClip: resendCooldown > 0 ? 'unset' : 'text',
              border: 'none', padding: 0,
              fontWeight: '600', fontSize: '14px',
              cursor: resendCooldown > 0 ? 'default' : 'pointer',
            }}
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
          </button>
        </p>
        <button
          onClick={() => { setStep('form'); setError(''); setOtp(['', '', '', '', '', '']); }}
          style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <i className="fa-solid fa-arrow-left" style={{ fontSize: '12px' }} /> Back to sign up
        </button>
      </div>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #6B8DD6 100%)' }}>
        <div style={{ color: 'white', fontSize: '18px' }}>Loading...</div>
      </div>
    }>
      <RegisterForm />
    </Suspense>
  );
}