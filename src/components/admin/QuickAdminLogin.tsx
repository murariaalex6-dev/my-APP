import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, X } from 'lucide-react';
import {
  getCurrentSession,
  isAdminUser,
  signInAdmin,
  subscribeToAuthChanges,
} from '../../lib/auth';
import { isSupabaseConfigured } from '../../lib/supabase';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

interface QuickAdminLoginProps {
  className?: string;
}

export const QuickAdminLogin: React.FC<QuickAdminLoginProps> = ({ className = '' }) => {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [isSignedInAdmin, setIsSignedInAdmin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCurrentSession()
      .then((session) => setIsSignedInAdmin(Boolean(session && isAdminUser(session.user))))
      .catch(() => setIsSignedInAdmin(false));

    return subscribeToAuthChanges((session) => {
      setIsSignedInAdmin(Boolean(session && isAdminUser(session.user)));
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleOpen = () => {
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      await signInAdmin(email, password);
      setOpen(false);
      setPassword('');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#245BFF]/16 bg-white/85 hover:bg-[#DCE8FF]/60 hover:border-[#245BFF]/35 text-xs font-medium text-[#101D40] hover:text-[#245BFF] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
      >
        <Lock className="w-3 h-3 text-[#245BFF] shrink-0" aria-hidden="true" />
        <span>{isSignedInAdmin ? 'Studio Portal' : 'Admin Login'}</span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-admin-login-title"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-50 bg-[#101D40]/20 backdrop-blur-sm flex items-center justify-center p-4"
              >
            <motion.div
              initial={reduced ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.2, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] glass-panel bg-white/95 rounded-2xl p-5 space-y-4 shadow-[0_24px_60px_rgba(16,29,64,0.2)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#DCE8FF]/80 border border-[#245BFF]/20 flex items-center justify-center text-[#245BFF] shrink-0">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="quick-admin-login-title"
                      className="font-display text-sm font-semibold text-[#101D40]"
                    >
                      Admin Login
                    </h2>
                    <p className="text-[11px] text-[#52607D]">Alex Arts Studio Portal</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close admin login"
                  className="w-8 h-8 rounded-lg hover:bg-[#F4F8FF] text-[#52607D] hover:text-[#101D40] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isSignedInAdmin ? (
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-[#171C2B]/80 leading-relaxed">
                    You are signed in with studio administrator access.
                  </p>
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl transition-colors"
                  >
                    <span>Open Studio Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  {!isSupabaseConfigured && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed"
                    >
                      Configure <code className="font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> to sign in.
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2 text-[11px] leading-snug"
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label
                      htmlFor="quick-admin-email"
                      className="block text-[11px] uppercase tracking-[0.12em] text-[#52607D] font-medium"
                    >
                      Email
                    </label>
                    <input
                      id="quick-admin-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="studio@alexmuraria.com"
                      className="w-full px-3 py-2 bg-white border border-[#245BFF]/18 rounded-xl text-base sm:text-xs text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="quick-admin-password"
                      className="block text-[11px] uppercase tracking-[0.12em] text-[#52607D] font-medium"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="quick-admin-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full pl-3 pr-9 py-2 bg-white border border-[#245BFF]/18 rounded-xl text-base sm:text-xs text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#101D40] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !isSupabaseConfigured}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#245BFF] hover:bg-[#1B49D8] text-white disabled:opacity-50 text-xs font-semibold rounded-xl shadow-[0_8px_20px_-6px_rgba(36,91,255,0.45)] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                  </button>

                  <div className="text-center pt-0.5">
                    <Link
                      to="/admin/login"
                      onClick={() => setOpen(false)}
                      className="text-[11px] text-[#52607D] hover:text-[#245BFF] transition-colors"
                    >
                      Open full login page &rarr;
                    </Link>
                  </div>
                </form>
              )}
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
