/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { LogIn, Mail, Lock, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';

export default function Login() {
  const location = useLocation();
  const { loginWithGoogle, googleAuthLoading } = useAuth();
  const signupEmail = (location.state as any)?.email || '';
  const isFromSignup = (location.state as any)?.signupSuccess || false;

  const [email, setEmail] = useState(signupEmail);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      if (userCredential.user) {
        toast.success('লগইন সফল হয়েছে!');
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      const errorMessage =
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/invalid-credential'
          ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়'
          : err.message || 'Error signing in';
      setError(errorMessage);
      toast.error('লগইন ব্যর্থ হয়েছে: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    const res = await loginWithGoogle();
    if (res.success) {
      toast.success('লগইন সফল হয়েছে!');
      navigate(from, { replace: true });
    } else if (
      res.errorMessage &&
      res.errorCode !== 'auth/cancelled-popup-request' &&
      res.errorCode !== 'auth/popup-closed-by-user'
    ) {
      setError(res.errorMessage);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10 bg-canvas">
      <SEO title="লগইন - Dulhan BD" url="https://dulhanbd.com/login" noindex={true} />
      <div className="max-w-md w-full bg-surface rounded-lg border border-border-subtle p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-accent text-brand rounded-lg flex items-center justify-center mx-auto mb-3">
            <LogIn size={26} />
          </div>
          <h1 className="text-2xl font-bold text-ink">লগইন করুন</h1>
          <p className="text-muted text-xs sm:text-sm mt-1">
            আপনার অ্যাকাউন্টে প্রবেশ করতে ইমেইল ও পাসওয়ার্ড দিন
          </p>
        </div>

        {isFromSignup && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md flex items-start gap-2.5">
            <CheckCircle className="text-emerald-600 mt-0.5 shrink-0" size={18} />
            <div className="text-xs text-emerald-800">
              অ্যাকাউন্ট তৈরি হয়েছে! <strong>{email}</strong> দিয়ে লগইন করুন।
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs sm:text-sm font-semibold text-ink block mb-1.5">ইমেইল</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@mail.com"
                className="w-full pl-9 pr-3.5 py-2.5 bg-canvas border border-border-subtle rounded-md text-sm outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="text-xs sm:text-sm font-semibold text-ink block mb-1.5">
              পাসওয়ার্ড
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3.5 py-2.5 bg-canvas border border-border-subtle rounded-md text-sm outline-none focus:border-brand"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-terracotta bg-terracotta/10 p-3 rounded-md text-xs border border-terracotta/20">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleAuthLoading}
            className="w-full py-3 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'প্রসেসিং হচ্ছে...' : 'লগইন'}
          </button>
        </form>

        <div className="mt-5">
          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-subtle" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-surface text-muted">অথবা</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || googleAuthLoading}
            onClick={handleGoogleLogin}
            className="w-full py-3 bg-surface border border-border-subtle hover:border-brand/40 text-ink rounded-md font-semibold text-sm transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            <span>
              {googleAuthLoading ? 'Google পপআপ অপেক্ষা করছে...' : 'Google এর মাধ্যমে চালিয়ে যান'}
            </span>
          </button>
        </div>

        <div className="mt-6 text-center text-xs sm:text-sm text-muted">
          অ্যাকাউন্ট নেই?{' '}
          <Link to="/signup" className="text-brand font-bold hover:underline">
            নতুন অ্যাকাউন্ট খুলুন
          </Link>
        </div>
      </div>
    </div>
  );
}
