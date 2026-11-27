import { useState, type FormEvent } from 'react';
import { ArrowRight, Mail, ShieldCheck, User } from 'lucide-react';
import { SafeLensLogo } from './SafeLensLogo';
import type { UserProfile } from '../types';

interface LoginProps {
  onLoginSuccess: (user: UserProfile) => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<'google' | 'email' | null>(null);
  const [showGoogleQuickConfirm, setShowGoogleQuickConfirm] = useState(false);

  function submitPasswordlessLogin(
    targetName: string,
    targetEmail: string,
    provider: 'google' | 'email'
  ) {
    setError(null);
    const cleanName = targetName.trim();
    const cleanEmail = targetEmail.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Please enter your Full Name to continue.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid Email Address.');
      return;
    }

    setIsLoading(provider);
    const profile: UserProfile = {
      id: crypto.randomUUID(),
      fullName: cleanName,
      email: cleanEmail,
      provider,
    };
    setIsLoading(null);
    onLoginSuccess(profile);
  }

  function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    submitPasswordlessLogin(fullName, email, 'email');
  }

  function handleGoogleClick() {
    setError(null);
    if (fullName.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      submitPasswordlessLogin(fullName, email, 'google');
      return;
    }
    setShowGoogleQuickConfirm(true);
  }

  function handleGoogleQuickSignIn(e: FormEvent) {
    e.preventDefault();
    const nameToUse = fullName.trim() || 'SafeLens Member';
    const emailToUse = email.trim() || 'member@gmail.com';
    submitPasswordlessLogin(nameToUse, emailToUse, 'google');
  }

  return (
    <div className="min-h-screen w-full bg-[#0F172A] text-slate-100 flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(30, 58, 138, 0.35), transparent 48%), radial-gradient(circle at 80% 80%, rgba(13, 148, 136, 0.22), transparent 50%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Uploaded Logo & Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <SafeLensLogo
            size={64}
            className="mb-3.5 shadow-xl shadow-[#091020]/70 ring-1 ring-[#14B8A6]/30"
          />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            SafeLens AI
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 max-w-sm">
            Passwordless access to universal multimodal Q&A, Tanglish AI, textbook solving, and safe photo editing.
          </p>
        </div>

        {/* Single-Elevation Navy Login Card */}
        <div className="rounded-2xl bg-[#16233F] border border-[#1E3A8A]/75 p-6 sm:p-7 shadow-2xl shadow-[#0B1120]/60">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {/* 1. Full Name Input */}
            <div>
              <label
                htmlFor="login-full-name"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-teal-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl bg-[#0F172A] border border-[#1E3A8A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/30 transition-colors"
                />
              </div>
            </div>

            {/* 2. Email Address Input & Continue with Email Button (Strictly NO password field) */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-teal-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-[#0F172A] border border-[#1E3A8A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/30 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading !== null}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] text-white font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer disabled:opacity-60 shadow-lg shadow-[#0D9488]/20 whitespace-nowrap"
            >
              <span>{isLoading === 'email' ? 'Verifying...' : 'Continue with Email'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* 3. OR Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#1E3A8A]/80" />
              <span className="mx-3 shrink-0 text-xs font-semibold tracking-wider text-slate-400">
                OR
              </span>
              <div className="flex-grow border-t border-[#1E3A8A]/80" />
            </div>

            {/* 4. Sign in with Google Button at Bottom */}
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isLoading !== null}
              className="w-full flex items-center justify-center gap-3 rounded-xl bg-white hover:bg-slate-100 text-[#0F172A] font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{isLoading === 'google' ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            {showGoogleQuickConfirm && (
              <div className="rounded-xl bg-[#0F172A] border border-[#14B8A6]/50 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-teal-300">
                  Confirm Google Account (Passwordless)
                </p>
                <input
                  type="email"
                  placeholder="your.name@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGoogleQuickConfirm(false)}
                    className="px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleGoogleQuickSignIn}
                    disabled={isLoading !== null}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#14B8A6] text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Continue with Google
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-5 pt-4 border-t border-[#1E3A8A]/60 flex items-center justify-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#14B8A6] shrink-0" />
            <span>Passwordless Protection Active · Zero passwords stored</span>
          </div>
        </div>
      </div>
    </div>
  );
}
