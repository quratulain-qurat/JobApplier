'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, Lock, Globe, Briefcase, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { signInWithGoogle, signInWithEmail, signUpWithEmail } from '@/lib/firebase';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  /**
   * Call the session API which sets Supabase cookies server-side.
   * The client just needs to hard-redirect afterwards.
   */
  const establishSupabaseSession = async (
    sessionEmail: string,
    fullName?: string,
    createProfile?: boolean
  ) => {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: sessionEmail, fullName, createProfile }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Failed to create session');
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      // Authenticate with Firebase first
      try {
        await signInWithEmail(email, password);
      } catch (firebaseErr: unknown) {
        const fbMsg = firebaseErr instanceof Error ? firebaseErr.message : '';
        // If user doesn't exist in Firebase yet (migrating from Supabase-only),
        // create them in Firebase and retry
        if (fbMsg.includes('auth/user-not-found') || fbMsg.includes('auth/invalid-credential')) {
          try {
            await signUpWithEmail(email, password, email.split('@')[0]);
          } catch {
            // If signup also fails (e.g. email already exists but wrong password), re-throw original
            throw firebaseErr;
          }
        } else {
          throw firebaseErr;
        }
      }

      // Then establish Supabase session via our server API
      await establishSupabaseSession(email);

      toast.success('Welcome back!');
      window.location.href = '/dashboard';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      if (message.includes('auth/invalid-credential') || message.includes('auth/wrong-password') || message.includes('auth/user-not-found')) {
        toast.error('Invalid email or password');
      } else {
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      // Use Firebase Google Auth popup
      const { user: firebaseUser } = await signInWithGoogle();

      // Establish Supabase session
      await establishSupabaseSession(
        firebaseUser.email!,
        firebaseUser.displayName || firebaseUser.email!,
        true
      );

      toast.success('Welcome!');
      window.location.href = '/dashboard';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      // Don't show error for user-cancelled popup
      if (!message.includes('popup-closed-by-user') && !message.includes('cancelled')) {
        toast.error(message);
      }
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950">
      {/* Floating abstract shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -left-32 -top-32 h-96 w-96 rounded-full opacity-30 dark:opacity-20"
          style={{
            background:
              'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
          }}
          animate={{
            x: [0, 30, 0],
            y: [0, -20, 0],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-20 right-10 h-80 w-80 rounded-full opacity-30 dark:opacity-20"
          style={{
            background:
              'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)',
          }}
          animate={{
            x: [0, -25, 0],
            y: [0, 25, 0],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute left-1/2 top-1/3 h-64 w-64 rounded-full opacity-20 dark:opacity-10"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.4) 0%, transparent 70%)',
          }}
          animate={{
            x: [0, 20, -20, 0],
            y: [0, -15, 15, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute right-1/4 top-10 h-48 w-48 rounded-full opacity-20 dark:opacity-10"
          style={{
            background:
              'radial-gradient(circle, rgba(99,102,241,0.3) 0%, transparent 70%)',
          }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* Left column - Branding / Hero */}
        <motion.div
          className="hidden w-1/2 flex-col justify-center px-16 lg:flex xl:px-24"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <div className="max-w-lg">
            <motion.div
              className="mb-8 flex items-center gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <div className="gradient-primary flex h-12 w-12 items-center justify-center rounded-xl shadow-lg">
                <Briefcase className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                JobApplier
              </span>
            </motion.div>

            <motion.h1
              className="mb-6 text-5xl font-extrabold leading-tight tracking-tight xl:text-6xl"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              <span className="text-gray-900 dark:text-white">
                Land your dream job{' '}
              </span>
              <span className="gradient-text">with AI</span>
            </motion.h1>

            <motion.p
              className="mb-10 text-lg leading-relaxed text-gray-600 dark:text-gray-400"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              Let our AI agent search, match, and apply to jobs tailored for
              you. Spend less time applying and more time preparing for
              interviews.
            </motion.p>

            <motion.div
              className="space-y-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              {[
                {
                  icon: Sparkles,
                  title: 'AI-Powered Matching',
                  desc: 'Smart algorithms find jobs that fit your skills',
                },
                {
                  icon: ArrowRight,
                  title: 'One-Click Apply',
                  desc: 'Automated applications with tailored resumes',
                },
                {
                  icon: Briefcase,
                  title: 'Track Everything',
                  desc: 'Monitor all your applications in one dashboard',
                },
              ].map((feature, i) => (
                <motion.div
                  key={feature.title}
                  className="flex items-start gap-4"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
                >
                  <div className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                    <feature.icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {feature.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Right column - Login Form */}
        <div className="flex w-full items-center justify-center px-6 py-12 lg:w-1/2 lg:px-16">
          <motion.div
            className="w-full max-w-md"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            {/* Mobile branding */}
            <motion.div
              className="mb-8 flex items-center gap-3 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="gradient-primary flex h-10 w-10 items-center justify-center rounded-xl shadow-lg">
                <Briefcase className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900 dark:text-white">
                JobApplier
              </span>
            </motion.div>

            <div className="glass-card rounded-2xl p-8 sm:p-10">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
              >
                <h2 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
                  Welcome to{' '}
                  <span className="gradient-text">JobApplier</span>
                </h2>
                <p className="mb-8 text-sm text-gray-500 dark:text-gray-400">
                  AI-powered job search agent that finds and applies to jobs for
                  you
                </p>
              </motion.div>

              {/* Google OAuth Button */}
              <motion.button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isGoogleLoading}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                {isGoogleLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Globe className="h-5 w-5" />
                )}
                Continue with Google
              </motion.button>

              {/* Divider */}
              <motion.div
                className="my-6 flex items-center gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.4 }}
              >
                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  or
                </span>
                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
              </motion.div>

              {/* Email / Password Form */}
              <motion.form
                onSubmit={handleEmailLogin}
                className="space-y-4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.4 }}
              >
                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
                    />
                  </div>
                </div>

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  className="gradient-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-xl hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </motion.button>
              </motion.form>

              {/* Footer link */}
              <motion.p
                className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.4 }}
              >
                Don&apos;t have an account?{' '}
                <Link
                  href="/auth/signup"
                  className="font-semibold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  Sign up
                </Link>
              </motion.p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
