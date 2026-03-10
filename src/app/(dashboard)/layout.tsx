'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store';
import { ThemeProvider } from '@/components/providers/theme-provider';
import Sidebar from '@/components/layout/sidebar';
import TopBar from '@/components/layout/top-bar';
import { Skeleton } from '@/components/ui/skeleton';
import type { Profile } from '@/types';

// ---------------------------------------------------------------------------
// Loading skeleton for the full dashboard shell
// ---------------------------------------------------------------------------

function DashboardShellSkeleton() {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
      {/* Sidebar skeleton (desktop only) */}
      <div className="hidden lg:flex flex-col w-64 border-r border-gray-200 dark:border-white/10 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl">
        {/* Logo area */}
        <div className="px-6 py-5 flex items-center gap-3">
          <Skeleton shape="rect" width="2.5rem" height="2.5rem" />
          <Skeleton shape="text" width="6rem" height="1.25rem" />
        </div>

        {/* Nav items */}
        <div className="flex-1 px-3 py-4 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <Skeleton shape="rect" width="1.25rem" height="1.25rem" />
              <Skeleton shape="text" width={`${60 + Math.random() * 40}%`} height="0.875rem" />
            </div>
          ))}
        </div>

        {/* User area */}
        <div className="p-4 border-t border-gray-200 dark:border-white/10">
          <div className="flex items-center gap-3 px-3 py-2">
            <Skeleton shape="circle" width="2.25rem" height="2.25rem" />
            <div className="flex-1 space-y-1.5">
              <Skeleton shape="text" width="70%" height="0.75rem" />
              <Skeleton shape="text" width="50%" height="0.625rem" />
            </div>
          </div>
        </div>
      </div>

      {/* Main content skeleton */}
      <div className="flex-1 p-6 lg:p-8 space-y-6 overflow-hidden">
        <Skeleton shape="rect" width="60%" height="2rem" />
        <Skeleton shape="text" width="40%" height="1rem" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} shape="rect" width="100%" height="7rem" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <Skeleton shape="rect" width="100%" height="16rem" />
          <Skeleton shape="rect" width="100%" height="16rem" />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dashboard layout
// ---------------------------------------------------------------------------

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const supabase = createClient();
  const { setProfile, setNotifications, profile } = useAppStore();

  const [loading, setLoading] = useState(true);

  // -------------------------------------------------------------------------
  // Fetch user profile & notifications on mount
  // -------------------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push('/auth/login');
          return;
        }

        // Fetch profile and notifications in parallel
        const [profileRes, notificationsRes] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single(),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(30),
        ]);

        if (cancelled) return;

        // Handle profile
        if (profileRes.data) {
          const userProfile = profileRes.data as Profile;
          setProfile(userProfile);

          // Redirect to onboarding if not completed
          if (!userProfile.onboarding_completed) {
            router.push('/onboarding');
            return;
          }
        } else {
          // No profile found -- redirect to onboarding to create one
          router.push('/onboarding');
          return;
        }

        // Handle notifications
        if (notificationsRes.data) {
          setNotifications(notificationsRes.data);
        }
      } catch (error) {
        console.error('Failed to bootstrap dashboard:', error);
        router.push('/auth/login');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------

  if (loading) {
    return <DashboardShellSkeleton />;
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        {/* Sidebar */}
        <Sidebar />

        {/* Top bar (mobile only) */}
        <TopBar />

        {/* Main content area */}
        <main className="lg:ml-64 min-h-screen">
          <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </ThemeProvider>
  );
}
