'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Cookie } from 'lucide-react';

const fadeIn = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5 } };

const sections = [
  {
    title: '1. What Are Cookies?',
    content: `Cookies are small text files that are placed on your device when you visit a website. They are widely used to make websites work more efficiently and to provide information to website owners. Cookies can be "session" cookies (deleted when you close your browser) or "persistent" cookies (remain on your device for a set period or until you delete them).`,
  },
  {
    title: '2. How We Use Cookies',
    content: `JobApplier uses cookies for the following purposes:\n\n• Authentication: We use cookies to identify you when you log in and to keep you signed in as you navigate the platform. These are essential cookies required for the platform to function.\n\n• Preferences: We store your theme preference (dark or light mode) in localStorage to remember your display settings across sessions.\n\n• Security: Cookies help us detect and prevent fraudulent activity and protect your account from unauthorized access.\n\n• Analytics: We may use cookies to understand how users interact with our platform, which features are most popular, and how we can improve the user experience.`,
  },
  {
    title: '3. Types of Cookies We Use',
    content: `Essential Cookies: Required for authentication and core platform functionality. These cannot be disabled.\n\n• sb-access-token — Supabase authentication session token\n• sb-refresh-token — Supabase session refresh token\n\nFunctional Cookies: Used to remember your preferences.\n\n• jobapplier-theme — Stores your preferred color theme (light/dark)\n\nAnalytics Cookies: Help us understand platform usage. These are optional and can be disabled.\n\n• _ga — Google Analytics tracking identifier (if enabled)`,
  },
  {
    title: '4. Third-Party Cookies',
    content: `Some cookies on our platform are set by third-party services we use:\n\n• Firebase Authentication: May set cookies for Google sign-in functionality.\n• Supabase: Sets cookies for session management and authentication.\n\nThese third-party services have their own privacy and cookie policies. We recommend reviewing their policies for more information.`,
  },
  {
    title: '5. Managing Cookies',
    content: `You can control and manage cookies in several ways:\n\n• Browser settings: Most browsers allow you to refuse or accept cookies, delete existing cookies, and set preferences for certain websites. Check your browser's help documentation for instructions.\n\n• Essential cookies: Note that disabling essential cookies will prevent you from logging in and using the platform.\n\n• Clearing data: You can clear all cookies and local storage data through your browser settings at any time. This will sign you out and reset your preferences.`,
  },
  {
    title: '6. Updates to This Policy',
    content: `We may update this Cookie Policy from time to time to reflect changes in technology, legislation, or our data practices. Any changes will be posted on this page with an updated date. We encourage you to review this policy periodically.\n\nIf you have questions about our use of cookies, please contact us at privacy@jobapplier.app.`,
  },
];

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <nav className="sticky top-0 z-50 bg-white/70 dark:bg-gray-950/70 backdrop-blur-2xl border-b border-gray-200 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <motion.div {...fadeIn}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <Cookie className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">Cookie Policy</h1>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-10">Last updated: March 1, 2026</p>
        </motion.div>

        <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="glass-card p-6 sm:p-8 mb-8">
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            This Cookie Policy explains how JobApplier uses cookies and similar technologies to recognize you when you visit our platform. It explains what these technologies are, why we use them, and your rights to control their use.
          </p>
        </motion.div>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <motion.section key={section.title} {...fadeIn} transition={{ delay: 0.15 + i * 0.05 }}>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{section.title}</h2>
              <div className="glass-card p-6 sm:p-8">
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line text-sm">{section.content}</p>
              </div>
            </motion.section>
          ))}
        </div>
      </div>
    </div>
  );
}
