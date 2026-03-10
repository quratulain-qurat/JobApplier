'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Briefcase,
  FileText,
  TrendingUp,
  Award,
  Search,
  Plus,
  ArrowRight,
  Clock,
  Sparkles,
  Target,
  Building2,
  MapPin,
  ExternalLink,
  Zap,
  ClipboardList,
  Send,
  Eye,
  MessageSquare,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { cn, formatDate, truncate } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import type { Application, Job, ApplicationStatus } from '@/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DashboardStats {
  totalApplications: number;
  responseRate: number;
  interviews: number;
  offers: number;
}

interface DashboardData {
  stats: DashboardStats;
  recentApplications: (Application & { job?: Job })[];
  topJobs: Job[];
}

interface TimelineItem {
  id: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  title: string;
  description: string;
  time: string;
}

// ---------------------------------------------------------------------------
// Animated counter hook
// ---------------------------------------------------------------------------

function useAnimatedCounter(target: number, duration = 1200) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number>();

  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return;
    }

    const startTime = performance.now();

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      }
    }

    frameRef.current = requestAnimationFrame(animate);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return value;
}

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

const statusBadgeConfig: Record<
  ApplicationStatus,
  { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' }
> = {
  saved: { label: 'Saved', variant: 'default' },
  applied: { label: 'Applied', variant: 'info' },
  viewed: { label: 'Viewed', variant: 'warning' },
  interview: { label: 'Interview', variant: 'purple' },
  offer: { label: 'Offer', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const config = statusBadgeConfig[status] ?? statusBadgeConfig.saved;
  return (
    <Badge variant={config.variant} size="sm" dot>
      {config.label}
    </Badge>
  );
}

// ---------------------------------------------------------------------------
// Stat card component
// ---------------------------------------------------------------------------

function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  change,
  color,
  index,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  suffix?: string;
  change?: { value: number; positive: boolean };
  color: string;
  index: number;
}) {
  const animated = useAnimatedCounter(value);

  const colorVariants: Record<string, { bg: string; icon: string }> = {
    indigo: {
      bg: 'from-primary-500/20 to-primary-600/20 dark:from-primary-500/10 dark:to-primary-600/10',
      icon: 'text-primary-600 dark:text-primary-400',
    },
    emerald: {
      bg: 'from-emerald-500/20 to-emerald-600/20 dark:from-emerald-500/10 dark:to-emerald-600/10',
      icon: 'text-emerald-600 dark:text-emerald-400',
    },
    amber: {
      bg: 'from-amber-500/20 to-amber-600/20 dark:from-amber-500/10 dark:to-amber-600/10',
      icon: 'text-amber-600 dark:text-amber-400',
    },
    rose: {
      bg: 'from-rose-500/20 to-rose-600/20 dark:from-rose-500/10 dark:to-rose-600/10',
      icon: 'text-rose-600 dark:text-rose-400',
    },
  };

  const variant = colorVariants[color] ?? colorVariants.indigo;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="stat-card group hover:scale-[1.02] transition-transform duration-200"
    >
      <div className="flex items-center justify-between">
        <div
          className={cn(
            'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center',
            variant.bg
          )}
        >
          <Icon className={cn('w-6 h-6', variant.icon)} />
        </div>
        {change && (
          <span
            className={cn(
              'text-xs font-semibold px-2 py-1 rounded-lg',
              change.positive
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/10'
                : 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-500/10'
            )}
          >
            {change.positive ? '+' : ''}
            {change.value}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
          {animated.toLocaleString()}
          {suffix && (
            <span className="text-lg font-semibold text-gray-400 ml-0.5">
              {suffix}
            </span>
          )}
        </p>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Quick action card
// ---------------------------------------------------------------------------

function QuickActionCard({
  icon: Icon,
  label,
  description,
  href,
  color,
  index,
}: {
  icon: React.ElementType;
  label: string;
  description: string;
  href: string;
  color: string;
  index: number;
}) {
  const colorVariants: Record<string, string> = {
    indigo:
      'group-hover:bg-primary-600 group-hover:text-white text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-500/10',
    emerald:
      'group-hover:bg-emerald-600 group-hover:text-white text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/10',
    amber:
      'group-hover:bg-amber-600 group-hover:text-white text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.6 + index * 0.08 }}
    >
      <Link
        href={href}
        className="glass-card p-5 flex items-center gap-4 group hover:scale-[1.02] transition-all duration-200 cursor-pointer block"
      >
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-200',
            colorVariants[color]
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {label}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {description}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 group-hover:translate-x-1 transition-all duration-200" />
      </Link>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Activity timeline
// ---------------------------------------------------------------------------

function buildTimeline(
  applications: (Application & { job?: Job })[]
): TimelineItem[] {
  const statusIcons: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
    saved: { icon: Briefcase, color: 'text-gray-500', bg: 'bg-gray-100 dark:bg-white/10' },
    applied: { icon: Send, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-500/10' },
    viewed: { icon: Eye, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-500/10' },
    interview: { icon: MessageSquare, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-500/10' },
    offer: { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-500/10' },
    rejected: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-100 dark:bg-red-500/10' },
  };

  return applications
    .flatMap((app) => {
      const events = app.timeline ?? [];
      return events.map((ev) => {
        const si = statusIcons[ev.status] ?? statusIcons.saved;
        return {
          id: `${app.id}-${ev.date}-${ev.status}`,
          icon: si.icon,
          iconColor: si.color,
          iconBg: si.bg,
          title: `${ev.status.charAt(0).toUpperCase() + ev.status.slice(1)} - ${app.job?.title ?? 'Unknown Position'}`,
          description: ev.note ?? `${app.job?.company ?? 'Unknown Company'}`,
          time: ev.date,
        };
      });
    })
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 8);
}

function ActivityTimeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-3">
          <Clock className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          No activity yet
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Start applying to see your timeline here
        </p>
      </div>
    );
  }

  return (
    <div className="relative space-y-0">
      {/* Vertical line */}
      <div className="absolute left-5 top-3 bottom-3 w-px bg-gray-200 dark:bg-white/10" />

      {items.map((item, index) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.1 * index }}
          className="relative flex items-start gap-4 py-3 pl-1"
        >
          <div
            className={cn(
              'relative z-10 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
              item.iconBg
            )}
          >
            <item.icon className={cn('w-4 h-4', item.iconColor)} />
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {item.title}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
              {item.description}
            </p>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap pt-1 flex-shrink-0">
            {formatDate(item.time)}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Welcome skeleton */}
      <div className="glass-card p-8">
        <div className="h-8 bg-gray-200 dark:bg-white/10 rounded-lg w-72 mb-3" />
        <div className="h-5 bg-gray-200 dark:bg-white/10 rounded-lg w-96" />
      </div>

      {/* Stats skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="stat-card">
            <div className="w-12 h-12 bg-gray-200 dark:bg-white/10 rounded-xl" />
            <div className="mt-3 space-y-2">
              <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24" />
              <div className="h-8 bg-gray-200 dark:bg-white/10 rounded w-16" />
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass-card p-5 h-20" />
        ))}
      </div>

      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <div className="h-6 bg-gray-200 dark:bg-white/10 rounded w-40 mb-6" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 py-4 border-b border-gray-100 dark:border-white/5 last:border-0"
            >
              <div className="w-10 h-10 bg-gray-200 dark:bg-white/10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-48" />
                <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-32" />
              </div>
              <div className="h-6 bg-gray-200 dark:bg-white/10 rounded-full w-16" />
            </div>
          ))}
        </div>
        <div className="glass-card p-6">
          <div className="h-6 bg-gray-200 dark:bg-white/10 rounded w-40 mb-6" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-20 bg-gray-200 dark:bg-white/10 rounded-xl mb-3"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Motivational messages
// ---------------------------------------------------------------------------

const motivationalMessages = [
  'Every application brings you closer to your dream job.',
  'Consistency is key -- keep pushing forward!',
  'Your next opportunity is just around the corner.',
  'Great things take time. Stay focused and persistent.',
  'You are building something amazing with every step.',
  'Success is the sum of small efforts repeated daily.',
  'Stay confident -- the right role is looking for you too.',
  'Today is a great day to land your next interview.',
];

function getMotivationalMessage(): string {
  const index = Math.floor(Date.now() / 86400000) % motivationalMessages.length;
  return motivationalMessages[index];
}

// ---------------------------------------------------------------------------
// Main Dashboard Page
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData>({
    stats: { totalApplications: 0, responseRate: 0, interviews: 0, offers: 0 },
    recentApplications: [],
    topJobs: [],
  });

  // -------------------------------------------------------------------------
  // Fetch dashboard data
  // -------------------------------------------------------------------------

  const fetchDashboardData = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/auth/login');
        return;
      }

      const userId = user.id;

      // Fire all queries in parallel
      const [
        applicationsCountRes,
        viewedCountRes,
        interviewCountRes,
        offersCountRes,
        recentAppsRes,
        topJobsRes,
      ] = await Promise.all([
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .in('status', ['viewed', 'interview', 'offer']),
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('status', 'interview'),
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('status', 'offer'),
        supabase
          .from('applications')
          .select('*, job:jobs(*)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('jobs')
          .select('*')
          .eq('user_id', userId)
          .order('relevance_score', { ascending: false })
          .limit(3),
      ]);

      const totalApplications = applicationsCountRes.count ?? 0;
      const responseCount = viewedCountRes.count ?? 0;
      const interviewCount = interviewCountRes.count ?? 0;
      const offersCount = offersCountRes.count ?? 0;

      const responseRate =
        totalApplications > 0
          ? Math.round((responseCount / totalApplications) * 100)
          : 0;

      setData({
        stats: {
          totalApplications,
          responseRate,
          interviews: interviewCount,
          offers: offersCount,
        },
        recentApplications:
          (recentAppsRes.data as (Application & { job?: Job })[]) ?? [],
        topJobs: (topJobsRes.data as Job[]) ?? [],
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [supabase, router]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // -------------------------------------------------------------------------
  // Greeting helpers
  // -------------------------------------------------------------------------

  function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';

  // -------------------------------------------------------------------------
  // Build activity timeline from recent applications
  // -------------------------------------------------------------------------

  const timelineItems = buildTimeline(data.recentApplications);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  if (loading) {
    return <DashboardSkeleton />;
  }

  const { stats, recentApplications, topJobs } = data;

  return (
    <div className="space-y-8 pb-8">
      {/* ── Welcome Section ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-card p-8 relative overflow-hidden"
      >
        {/* Decorative gradient blobs */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary-500/20 dark:bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-primary-500" />
            <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
              Dashboard Overview
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Welcome back, <span className="text-gradient">{firstName}</span>{' '}
            <span className="inline-block animate-[wave_1.8s_ease-in-out_infinite] origin-[70%_70%]">
              &#128075;
            </span>
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-xl">
            {getMotivationalMessage()}
          </p>
        </div>
      </motion.div>

      {/* ── Stats Cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Briefcase}
          label="Total Applications"
          value={stats.totalApplications}
          color="indigo"
          index={0}
        />
        <StatCard
          icon={TrendingUp}
          label="Response Rate"
          value={stats.responseRate}
          suffix="%"
          color="emerald"
          index={1}
        />
        <StatCard
          icon={Target}
          label="Interviews"
          value={stats.interviews}
          color="amber"
          index={2}
        />
        <StatCard
          icon={Award}
          label="Offers"
          value={stats.offers}
          color="rose"
          index={3}
        />
      </div>

      {/* ── Quick Actions ────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <QuickActionCard
            icon={Search}
            label="Search Jobs"
            description="Find new opportunities"
            href="/jobs"
            color="indigo"
            index={0}
          />
          <QuickActionCard
            icon={FileText}
            label="Build Resume"
            description="Create or edit resumes"
            href="/resume-builder"
            color="emerald"
            index={1}
          />
          <QuickActionCard
            icon={ClipboardList}
            label="View Applications"
            description="Track your application status"
            href="/applications"
            color="amber"
            index={2}
          />
        </div>
      </motion.div>

      {/* ── Recent Applications + Top Job Matches ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Recent Applications
              </h3>
            </div>
            <Link
              href="/applications"
              className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1 transition-colors"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentApplications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
                <Briefcase className="w-7 h-7 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No applications yet
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Start applying to see your activity here
              </p>
              <Link href="/jobs" className="btn-primary mt-4 text-sm">
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Browse Jobs
                </span>
              </Link>
            </div>
          ) : (
            <div className="space-y-1">
              {recentApplications.map((app, index) => (
                <motion.div
                  key={app.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.8 + index * 0.07 }}
                  className="flex items-center gap-4 py-3 px-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/5 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {app.job?.title ?? 'Untitled Position'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {app.job?.company ?? 'Unknown Company'}
                      {app.job?.location ? ` -- ${app.job.location}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <StatusBadge status={app.status} />
                    <span className="text-xs text-gray-400 hidden sm:block whitespace-nowrap">
                      {formatDate(app.created_at)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Top Job Matches */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Top Job Matches
              </h3>
            </div>
            <Link
              href="/jobs"
              className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1 transition-colors"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
                <Search className="w-7 h-7 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No matched jobs yet
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Search for jobs to see your top matches
              </p>
              <Link href="/jobs" className="btn-primary mt-4 text-sm">
                <span className="flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Find Jobs
                </span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {topJobs.map((job, index) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.9 + index * 0.07 }}
                  className="p-4 rounded-xl bg-gray-50/50 dark:bg-white/[0.03] border border-gray-100 dark:border-white/5 hover:border-primary-200 dark:hover:border-primary-500/20 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {job.title}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                        {job.company && (
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {job.company}
                          </span>
                        )}
                        {job.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {truncate(job.location, 20)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {job.relevance_score != null && (
                        <span
                          className={cn(
                            'text-xs font-bold px-2 py-1 rounded-lg',
                            job.relevance_score >= 80
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : job.relevance_score >= 60
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                          )}
                        >
                          {job.relevance_score}%
                        </span>
                      )}
                      {job.job_url && (
                        <a
                          href={job.job_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-primary-500 transition-all"
                          aria-label="Open job listing"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                  {job.salary_range && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                      {job.salary_range}
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Activity Timeline ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.9 }}
        className="glass-card p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Activity Timeline
            </h3>
          </div>
        </div>
        <ActivityTimeline items={timelineItems} />
      </motion.div>
    </div>
  );
}
