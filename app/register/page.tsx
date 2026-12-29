'use client';

import { useFormGuard, Honeypot } from '@/lib/formGuardClient';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import SiteChrome from '@/components/SiteChrome';
import styles from './page.module.css';
import { signInWithProvider } from '@/lib/socialAuth';
import { useIsApp } from '@/lib/appMode';
import { supabase } from '@/lib/supabase';
import { rememberReturn, takeReturn, goAfterSignIn } from '@/lib/postAuth';

type State = 'form' | 'sending' | 'code-entry';
type Tier = 'free' | 'passport' | 'all-access' | 'lifetime';

function RegisterPageInner() {
  const searchParams = useSearchParams();

  const [state, setState] = useState<State>('form');
  const { fgHp, setFgHp, guardFields } = useFormGuard();
  const [fullName, setFullName] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [email, setEmail] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [code, setCode] = useState('');
  const [tier, setTier] = useState<Tier>((searchParams?.get('tier') as Tier) || 'free');

  const [fullNameError, setFullNameError] = useState('');
  const [dobError, setDobError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [termsError, setTermsError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(null);
  // In the GeekFon app, no Continue with Google (App Store 4.8 would then require Sign in with Apple, 2026-12-29).
  const inApp = useIsApp();

  const handleSocialSignIn = async (provider: 'google' | 'apple') => {
    setSocialLoading(provider);
    try {
      await signInWithProvider(provider);
    } finally {
      setSocialLoading(null);
    }
  };


  // Came from an artist page: return there after signing up.
  useEffect(() => { rememberReturn(searchParams?.get('redirect')); }, [searchParams]);

  // Already signed in in this browser: go on (staff to BrandDesk in HQ, fans to /you or where they came from).
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) goAfterSignIn(takeReturn());
    }).catch(() => { /* not signed in */ });
  }, []);

  const calculateAge = (dateString: string) => {
    // dateString is our own YYYY-MM-DD (see buildDateOfBirth). Parse the integers directly
    // rather than through `new Date(dateString)`, which parses as UTC and can shift the
    // date by a day against local `today` depending on timezone offset.
    const [by, bm, bd] = dateString.split('-').map(Number);
    const today = new Date();
    let age = today.getFullYear() - by;
    const monthDiff = (today.getMonth() + 1) - bm;

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < bd)) {
      age--;
    }

    return age;
  };

  // Builds YYYY-MM-DD from the three neutral numeric fields, or '' if incomplete/invalid.
  // No defaults, no pre-filled values, no descending year list - plain digit entry only,
  // per the FTC's 2025 COPPA guidance on neutral age screens.
  const buildDateOfBirth = (month: string, day: string, year: string): string => {
    if (!month || !day || !year) return '';
    const m = parseInt(month, 10);
    const d = parseInt(day, 10);
    const y = parseInt(year, 10);
    if (!m || !d || !y) return '';
    if (m < 1 || m > 12 || d < 1 || d > 31 || String(year).length !== 4) return '';
    const iso = `${y.toString().padStart(4, '0')}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
    const parsed = new Date(iso);
    if (isNaN(parsed.getTime()) || parsed.getUTCMonth() + 1 !== m || parsed.getUTCDate() !== d) return '';
    return iso;
  };

  const validateForm = (): boolean => {
    let isValid = true;

    setFullNameError('');
    setDobError('');
    setEmailError('');
    setTermsError('');

    if (!fullName.trim()) {
      setFullNameError('Full name is required');
      isValid = false;
    } else if (fullName.trim().length < 2) {
      setFullNameError('Full name must be at least 2 characters');
      isValid = false;
    }

    const dateOfBirth = buildDateOfBirth(dobMonth, dobDay, dobYear);
    if (!dobMonth || !dobDay || !dobYear) {
      setDobError('Date of birth is required');
      isValid = false;
    } else if (!dateOfBirth) {
      setDobError('Enter a valid date');
      isValid = false;
    } else if (calculateAge(dateOfBirth) < 13) {
      setDobError('You must be at least 13 years old');
      isValid = false;
    }

    if (!email) {
      setEmailError('Email address is required');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }

    if (!acceptTerms) {
      setTermsError('You must accept the Terms of Service');
      isValid = false;
    }

    return isValid;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setState('sending');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...guardFields(),
          fullName: fullName.trim(),
          dateOfBirth: buildDateOfBirth(dobMonth, dobDay, dobYear),
          email,
          tier,
          acceptTerms,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create account');
      }

      setState('code-entry');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
      setState('form');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError('');
    setError('');

    if (!code || code.length !== 8) {
      setCodeError('Please enter an 8-digit code');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Invalid code');
      }

      // Keep the session in this browser too (2026-11-01): the server only set its own cookie, so every page that reads the
      // Supabase session (the header, the frame, supporter access) still showed the visitor signed out after a correct code.
      // Social sign-in already does this (lib/socialAuth.ts).
      const { session } = await res.json().catch(() => ({ session: null }));
      if (session?.access_token && session?.refresh_token) {
        await supabase.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
      }

      // Meta pixel (public/measure.js): a new account is CompleteRegistration.
      try { (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq?.('track', 'CompleteRegistration'); } catch { /* never breaks sign-up */ }
      // New members go to Your GeekFon, not the retired /welcome tour (2026-11-12).
      await goAfterSignIn(takeReturn());
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/resend-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, ...guardFields() }),
      });

      if (!res.ok) {
        throw new Error('Failed to resend code');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 8);
    setCode(value);
  };

  return (
    <div className={styles.container}>
      <div className={styles.aurora} aria-hidden="true">
        <div className={styles.auroraGlow1}></div>
        <div className={styles.auroraGlow2}></div>
      </div>

      <main className={styles.card}>
        {/* Form State */}
        {state === 'form' && (
          <div className={styles.state}>
            <p className={styles.cardEyebrow}>Get Started</p>
            <h1 className={styles.cardHeading}>Join GeekFon Society</h1>
            <p className={styles.cardBody}>
              Create your account to unlock exclusive content and connect with the community.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '20px 0' }}>
              {!inApp && <button
                type="button"
                onClick={() => handleSocialSignIn('google')}
                disabled={socialLoading !== null}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '13px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.04)', color: '#fff', fontWeight: 700, fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {socialLoading === 'google' ? 'Connecting...' : 'Continue with Google'}
              </button>}
              <button
                type="button"
                onClick={() => handleSocialSignIn('apple')}
                disabled={socialLoading !== null}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '13px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: '#fff', color: '#000', fontWeight: 700, fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {socialLoading === 'apple' ? 'Connecting...' : 'Continue with Apple'}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '4px 0 20px', color: 'rgba(255,255,255,0.35)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.12)' }} />
              or
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.12)' }} />
            </div>

            {error && (
              <div className={styles.error} role="alert" aria-live="polite">
                {error}
              </div>
            )}

            <form onSubmit={handleFormSubmit} noValidate>
              <Honeypot value={fgHp} onChange={setFgHp} />
              <div className={styles.inputGroup}>
                <label htmlFor="fullName" className={styles.inputLabel}>
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  required
                  minLength={2}
                  aria-required="true"
                  aria-describedby="fullNameError"
                  aria-invalid={!!fullNameError}
                  className={styles.inputField}
                  disabled={isLoading}
                />
                {fullNameError && (
                  <div id="fullNameError" className={styles.errorMessage} role="alert">
                    {fullNameError}
                  </div>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="dobMonth" className={styles.inputLabel}>
                  Date of Birth
                </label>
                <p className={styles.dobHint} id="dobHint">
                  We ask this to confirm eligibility to join.
                </p>
                <div className={styles.dobRow} role="group" aria-labelledby="dobMonth-label" aria-describedby="dobHint dobError">
                  <input
                    id="dobMonth"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    placeholder="MM"
                    aria-label="Birth month"
                    value={dobMonth}
                    onChange={(e) => setDobMonth(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    required
                    aria-required="true"
                    aria-invalid={!!dobError}
                    className={`${styles.inputField} ${styles.dobInput} ${styles.dobInputShort}`}
                    disabled={isLoading}
                  />
                  <span className={styles.dobSeparator} aria-hidden="true">/</span>
                  <input
                    id="dobDay"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    placeholder="DD"
                    aria-label="Birth day"
                    value={dobDay}
                    onChange={(e) => setDobDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    required
                    aria-required="true"
                    aria-invalid={!!dobError}
                    className={`${styles.inputField} ${styles.dobInput} ${styles.dobInputShort}`}
                    disabled={isLoading}
                  />
                  <span className={styles.dobSeparator} aria-hidden="true">/</span>
                  <input
                    id="dobYear"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    placeholder="YYYY"
                    aria-label="Birth year"
                    value={dobYear}
                    onChange={(e) => setDobYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    required
                    aria-required="true"
                    aria-describedby="dobError"
                    aria-invalid={!!dobError}
                    className={`${styles.inputField} ${styles.dobInput} ${styles.dobInputLong}`}
                    disabled={isLoading}
                  />
                </div>
                {dobError && (
                  <div id="dobError" className={styles.errorMessage} role="alert">
                    {dobError}
                  </div>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="email" className={styles.inputLabel}>
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  aria-required="true"
                  aria-describedby="emailError"
                  aria-invalid={!!emailError}
                  className={styles.inputField}
                  disabled={isLoading}
                />
                {emailError && (
                  <div id="emailError" className={styles.errorMessage} role="alert">
                    {emailError}
                  </div>
                )}
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="terms"
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  required
                  aria-required="true"
                  aria-describedby="termsError"
                  className={styles.checkbox}
                  disabled={isLoading}
                />
                <label htmlFor="terms" className={styles.checkboxLabel}>
                  I agree to the{' '}
                  <a href="/terms" target="_blank" rel="noopener noreferrer">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </a>
                </label>
              </div>
              {termsError && (
                <div id="termsError" className={styles.errorMessage} role="alert">
                  {termsError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className={styles.submitBtn}
              >
                {isLoading ? (
                  <>
                    <span className={styles.spinner}></span>
                    Creating account...
                  </>
                ) : (
                  'Create Account'
                )}
              </button>
            </form>

            <p className={styles.formNote}>
              Already a member?{' '}
              <a href="/login">Sign in</a> instead.
            </p>
          </div>
        )}

        {/* Sending State */}
        {state === 'sending' && (
          <div className={styles.state} aria-live="polite">
            <div className={styles.spinner}></div>
            <p className={styles.cardBody} style={{ textAlign: 'center' }}>
              Creating your account...
            </p>
          </div>
        )}

        {/* Code Entry State */}
        {state === 'code-entry' && (
          <div className={styles.state} aria-live="polite">
            <h2 className={styles.sentHeading}>Verify Your Email</h2>
            <p className={styles.sentBody}>We sent an 8-digit code to:</p>
            <div className={styles.sentEmailChip} aria-live="polite">
              {email}
            </div>

            {error && (
              <div className={styles.error} role="alert" aria-live="polite">
                {error}
              </div>
            )}

            <form onSubmit={handleCodeSubmit} noValidate style={{ marginTop: '18px' }}>
              <div className={styles.inputGroup}>
                <label htmlFor="code" className={styles.inputLabel}>
                  Verification Code
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={handleCodeChange}
                  placeholder="________"
                  maxLength={8}
                  required
                  aria-required="true"
                  aria-describedby="codeError"
                  aria-invalid={!!codeError}
                  className={`${styles.inputField} ${styles.codeInput}`}
                  disabled={isLoading}
                  autoComplete="one-time-code"
                />
                {codeError && (
                  <div id="codeError" className={styles.errorMessage} role="alert">
                    {codeError}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={styles.submitBtn}
              >
                {isLoading ? (
                  <>
                    <span className={styles.spinner}></span>
                    Verifying...
                  </>
                ) : (
                  'Verify and Continue'
                )}
              </button>
            </form>

            <div className={styles.resendSection}>
              <p className={styles.sentBody} style={{ fontSize: '13px' }}>
                Didn't get it?{' '}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isLoading}
                  className={styles.resendBtn}
                >
                  Resend code
                </button>
                .
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <SiteChrome>
      <Suspense fallback={null}>
        <RegisterPageInner />
      </Suspense>
    </SiteChrome>
  );
}
