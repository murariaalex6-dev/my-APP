import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { getCurrentSession, isAdminUser, signInAdmin } from '../lib/auth';
import { isSupabaseConfigured } from '../lib/supabase';
import { useBrandLogo } from '../context/BrandLogoContext';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight, MagneticWrapper } from '../components/motion/MotionPrimitives';
import { useCurrentYear } from '../hooks/useCurrentYear';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const year = useCurrentYear();
  const { logoSrc } = useBrandLogo();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCurrentSession()
      .then((session) => {
        if (session && isAdminUser(session.user)) {
          navigate('/admin', { replace: true });
        }
      })
      .catch(() => {});
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      await signInAdmin(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen exhibition-atmosphere spatial-grid text-[#171C2B] flex flex-col justify-between px-4 py-8">
      <PageMeta title="Studio Sign In — Alex Muraria (Alex Arts)" />

      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#52607D] hover:text-[#245BFF] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Return to Exhibition</span>
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-8">
        <GlassSpotlight className="p-7 sm:p-10 space-y-7">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#245BFF]/20 bg-white shadow-[0_12px_28px_rgba(36,91,255,0.18)]">
              <img
                src={logoSrc}
                alt="Alex Arts"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
                Private Studio Management
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#101D40] mt-1">
                Administrator Sign In
              </h1>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed"
            >
              <strong>Supabase key required:</strong> Set{' '}
              <code className="font-mono text-[#101D40] font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> in your environment configuration to authenticate against the deployed studio backend.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2.5 text-xs"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="studio@alexmuraria.com"
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
              />
            </div>

            <MagneticWrapper className="w-full pt-1">
              <button
                type="submit"
                disabled={submitting || !isSupabaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#245BFF] hover:bg-[#1B49D8] text-white disabled:opacity-50 shadow-[0_12px_28px_-8px_rgba(36,91,255,0.5)] transition-all text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Verifying Credentials...' : 'Sign In to Studio'}</span>
              </button>
            </MagneticWrapper>
          </form>

          <p className="text-xs text-[#52607D] text-center leading-relaxed">
            Access is restricted to verified studio administrator accounts. Public registration is disabled.
          </p>
        </GlassSpotlight>
      </main>

      <div className="text-center text-xs text-[#52607D] tabular-nums">
        &copy; {year} Alex Muraria (Alex Arts) &middot; Digital Exhibition Studio
      </div>
    </div>
  );
};
