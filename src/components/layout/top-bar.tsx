'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Menu, Bell } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import { useAppStore } from '@/lib/store';

// ---------------------------------------------------------------------------
// TopBar -- visible only on mobile (lg:hidden)
// ---------------------------------------------------------------------------

export default function TopBar() {
  const { setSidebarOpen, profile } = useAppStore();
  const unreadCount = useAppStore((s) => s.unreadCount());

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/70 dark:bg-gray-950/70 backdrop-blur-2xl border-b border-white/20 dark:border-white/10 lg:hidden"
    >
      {/* ── Left: Hamburger menu ───────────────────────────────────────── */}
      <button
        onClick={() => setSidebarOpen(true)}
        className="p-2 -ml-1 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
        aria-label="Open navigation menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* ── Center: App title ──────────────────────────────────────────── */}
      <Link href="/dashboard" className="flex items-center gap-2">
        <span className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
          JobApplier
        </span>
      </Link>

      {/* ── Right: Notification bell + Avatar ──────────────────────────── */}
      <div className="flex items-center gap-2">
        {/* Notification bell */}
        <Link
          href="/notifications"
          className="relative p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full px-1 shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User avatar */}
        <Link
          href="/settings"
          className="flex-shrink-0"
          aria-label="User settings"
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name ?? 'User avatar'}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-white/20"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-xs font-semibold">
              {profile?.full_name ? getInitials(profile.full_name) : '?'}
            </div>
          )}
        </Link>
      </div>
    </motion.header>
  );
}
