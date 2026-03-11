'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Search,
  MapPin,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Briefcase,
  Filter,
  Sparkles,
  DollarSign,
  Loader2,
  X,
  ChevronDown,
} from 'lucide-react';
import { cn, truncate } from '@/lib/utils';
import type { Job, WorkPreference, JobSource } from '@/types';

/* -------------------------------------------------------------------------- */
/*  Filter types                                                              */
/* -------------------------------------------------------------------------- */

type WorkFilter = WorkPreference | 'all';
type SourceFilter = JobSource | 'all';

/* -------------------------------------------------------------------------- */
/*  Animation variants                                                        */
/* -------------------------------------------------------------------------- */

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', damping: 20, stiffness: 200 },
  },
};

/* -------------------------------------------------------------------------- */
/*  Skeleton loader                                                           */
/* -------------------------------------------------------------------------- */

function JobCardSkeleton() {
  return (
    <div className="glass-card p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="h-5 w-3/4 bg-gray-200 dark:bg-white/10 rounded-lg mb-2" />
          <div className="h-4 w-1/2 bg-gray-200 dark:bg-white/10 rounded-lg" />
        </div>
        <div className="h-8 w-8 bg-gray-200 dark:bg-white/10 rounded-lg" />
      </div>
      <div className="flex gap-2 mb-4">
        <div className="h-6 w-20 bg-gray-200 dark:bg-white/10 rounded-full" />
        <div className="h-6 w-16 bg-gray-200 dark:bg-white/10 rounded-full" />
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 w-full bg-gray-200 dark:bg-white/10 rounded" />
        <div className="h-3 w-5/6 bg-gray-200 dark:bg-white/10 rounded" />
        <div className="h-3 w-2/3 bg-gray-200 dark:bg-white/10 rounded" />
      </div>
      <div className="h-2 w-full bg-gray-200 dark:bg-white/10 rounded-full mb-4" />
      <div className="flex gap-2">
        <div className="h-9 w-20 bg-gray-200 dark:bg-white/10 rounded-xl" />
        <div className="h-9 w-20 bg-gray-200 dark:bg-white/10 rounded-xl" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Empty state                                                               */
/* -------------------------------------------------------------------------- */

function EmptyState({ hasSearched }: { hasSearched: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-24 h-24 rounded-3xl bg-primary-600/10 flex items-center justify-center mb-6">
        <Briefcase className="w-12 h-12 text-primary-500" />
      </div>
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
        {hasSearched ? 'No jobs found' : 'Discover your next opportunity'}
      </h3>
      <p className="text-gray-500 dark:text-gray-400 max-w-md">
        {hasSearched
          ? 'Try adjusting your search query or filters to find more results.'
          : 'Search for jobs above or use Quick Search to find roles matching your profile.'}
      </p>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Relevance score bar                                                       */
/* -------------------------------------------------------------------------- */

function RelevanceBar({ score }: { score: number }) {
  const color =
    score >= 70
      ? 'bg-emerald-500'
      : score >= 40
      ? 'bg-amber-500'
      : 'bg-red-500';

  const textColor =
    score >= 70
      ? 'text-emerald-600 dark:text-emerald-400'
      : score >= 40
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-red-600 dark:text-red-400';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-500 dark:text-gray-400">Match</span>
        <span className={cn('text-xs font-semibold', textColor)}>{score}%</span>
      </div>
      <div className="h-1.5 w-full bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
        <motion.div
          className={cn('h-full rounded-full', color)}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Source badge                                                              */
/* -------------------------------------------------------------------------- */

function SourceBadge({ source }: { source: JobSource }) {
  const config: Record<JobSource, { label: string; className: string }> = {
    linkedin: {
      label: 'LinkedIn',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
    },
    indeed: {
      label: 'Indeed',
      className: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400',
    },
    glassdoor: {
      label: 'Glassdoor',
      className: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
    },
    other: {
      label: 'Other',
      className: 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-400',
    },
  };

  const { label, className } = config[source] || config.other;

  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium', className)}>
      {label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main page component                                                       */
/* -------------------------------------------------------------------------- */

export default function JobMatchesPage() {
  const supabase = createClient();
  const { profile, jobs: storeJobs, setJobs, updateJob } = useAppStore();

  /* -- Local state --------------------------------------------------------- */
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  const [applyingIds, setApplyingIds] = useState<Set<string>>(new Set());

  /* -- Filters ------------------------------------------------------------- */
  const [workFilter, setWorkFilter] = useState<WorkFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  /* -- Load saved/existing jobs on mount ----------------------------------- */
  useEffect(() => {
    async function loadExistingJobs() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from('jobs')
          .select('*')
          .eq('user_id', user.id)
          .order('relevance_score', { ascending: false })
          .limit(50);

        if (data && data.length > 0) {
          setJobs(data as Job[]);
          setHasSearched(true);
        } else if (profile) {
          // No saved jobs — auto-search from profile preferences
          const desiredTitles = profile.desired_job_titles || [];
          const autoQuery = desiredTitles.length > 0 ? desiredTitles.join(', ') : (profile.skills?.slice(0, 3)?.join(', ') || '');
          const autoLocation = profile.preferred_countries?.length > 0 ? profile.preferred_countries[0] : 'United States';
          if (autoQuery) {
            setQuery(autoQuery);
            setLocation(autoLocation);
            // Delay to let state settle
            setTimeout(() => handleSearch(autoQuery, autoLocation), 100);
          }
        }
      } catch (err) {
        console.error('Error loading jobs:', err);
      } finally {
        setInitialLoading(false);
      }
    }

    loadExistingJobs();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* -- Search jobs --------------------------------------------------------- */
  const handleSearch = useCallback(
    async (searchQuery?: string, searchLocation?: string, pageToken?: string) => {
      const q = searchQuery ?? query;
      if (!q.trim()) return;

      if (!pageToken) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const res = await fetch('/api/jobs/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: q,
            location: searchLocation ?? location,
            nextPageToken: pageToken,
          }),
        });

        if (!res.ok) {
          throw new Error('Search failed');
        }

        const data = await res.json();

        if (!pageToken) {
          setJobs(data.jobs as Job[]);
        } else {
          setJobs([...storeJobs, ...(data.jobs as Job[])]);
        }

        setHasNextPage(data.hasNextPage);
        setTotalResults(data.totalResults);
        setNextPageToken(data.nextPageToken);
        setHasSearched(true);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [query, location, storeJobs, setJobs]
  );

  /* -- Quick Search (auto-fill from profile) ------------------------------- */
  const handleQuickSearch = () => {
    if (!profile) return;

    const desiredTitles = profile.desired_job_titles || [];
    const quickQuery = desiredTitles.length > 0 ? desiredTitles.join(', ') : '';
    const quickLocation =
      profile.preferred_countries?.length > 0
        ? profile.preferred_countries[0]
        : 'United States';

    if (quickQuery) {
      setQuery(quickQuery);
      setLocation(quickLocation);
      handleSearch(quickQuery, quickLocation);
    }
  };

  /* -- Load More ----------------------------------------------------------- */
  const handleLoadMore = () => {
    handleSearch(undefined, undefined, nextPageToken);
  };

  /* -- Toggle bookmark ----------------------------------------------------- */
  const handleToggleSave = async (job: Job) => {
    if (savingIds.has(job.id)) return;

    setSavingIds((prev) => new Set(prev).add(job.id));

    try {
      const newSaved = !job.is_saved;
      const { error } = await supabase
        .from('jobs')
        .update({ is_saved: newSaved })
        .eq('id', job.id);

      if (!error) {
        updateJob(job.id, { is_saved: newSaved });
      }
    } catch (err) {
      console.error('Error toggling save:', err);
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
    }
  };

  /* -- Apply to job -------------------------------------------------------- */
  const handleApply = async (job: Job) => {
    if (applyingIds.has(job.id)) return;

    setApplyingIds((prev) => new Set(prev).add(job.id));

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if application already exists
      const { data: existing } = await supabase
        .from('applications')
        .select('id')
        .eq('user_id', user.id)
        .eq('job_id', job.id)
        .maybeSingle();

      if (existing) {
        // Already applied -- skip
        return;
      }

      const { error } = await supabase.from('applications').insert({
        user_id: user.id,
        job_id: job.id,
        status: 'applied',
        applied_at: new Date().toISOString(),
        timeline: [{ date: new Date().toISOString(), status: 'applied', note: 'Applied to job' }],
      });

      if (!error) {
        updateJob(job.id, { applied_at: new Date().toISOString() });
        toast.success(`Applied to ${job.title}`);
      } else {
        toast.error('Failed to apply');
      }
    } catch (err) {
      console.error('Error applying:', err);
    } finally {
      setApplyingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
    }
  };

  /* -- Filtered jobs ------------------------------------------------------- */
  const filteredJobs = storeJobs.filter((job) => {
    if (workFilter !== 'all' && job.job_type !== workFilter) return false;
    if (sourceFilter !== 'all' && job.source !== sourceFilter) return false;
    return true;
  });

  /* -- Submit handler ------------------------------------------------------ */
  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch();
  };

  /* ------------------------------------------------------------------------ */
  /*  Render                                                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* ------- Header ------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Job Matches
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Discover and track job opportunities tailored for you
          </p>
        </div>
        <button
          onClick={handleQuickSearch}
          disabled={!profile || loading}
          className="btn-primary flex items-center gap-2 self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          Quick Search
        </button>
      </div>

      {/* ------- Search bar ------- */}
      <form onSubmit={onSearchSubmit} className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Job title, keywords, or company..."
              className="input-field pl-10"
            />
          </div>
          <div className="relative sm:w-64">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="input-field pl-10"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="btn-primary flex items-center justify-center gap-2 sm:w-auto"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Search
          </button>
        </div>
      </form>

      {/* ------- Filter chips ------- */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all border',
            showFilters
              ? 'bg-primary-600 text-white border-primary-600'
              : 'bg-white dark:bg-white/5 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:border-primary-400'
          )}
        >
          <Filter className="w-3.5 h-3.5" />
          Filters
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 transition-transform',
              showFilters && 'rotate-180'
            )}
          />
        </button>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-wrap items-center gap-2"
            >
              {/* Work type filter */}
              <div className="flex items-center gap-1 px-1 py-1 rounded-full bg-gray-100 dark:bg-white/5">
                {(['all', 'remote', 'onsite', 'hybrid'] as WorkFilter[]).map(
                  (type) => (
                    <button
                      key={type}
                      onClick={() => setWorkFilter(type)}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium transition-all capitalize',
                        workFilter === type
                          ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                      )}
                    >
                      {type === 'all' ? 'All Types' : type}
                    </button>
                  )
                )}
              </div>

              {/* Source filter */}
              <div className="flex items-center gap-1 px-1 py-1 rounded-full bg-gray-100 dark:bg-white/5">
                {(['all', 'linkedin', 'indeed', 'glassdoor', 'other'] as SourceFilter[]).map(
                  (src) => (
                    <button
                      key={src}
                      onClick={() => setSourceFilter(src)}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium transition-all capitalize',
                        sourceFilter === src
                          ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                      )}
                    >
                      {src === 'all' ? 'All Sources' : src}
                    </button>
                  )
                )}
              </div>

              {/* Clear filters */}
              {(workFilter !== 'all' || sourceFilter !== 'all') && (
                <button
                  onClick={() => {
                    setWorkFilter('all');
                    setSourceFilter('all');
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results count */}
        {hasSearched && !loading && (
          <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
            {filteredJobs.length} job{filteredJobs.length !== 1 ? 's' : ''}
            {totalResults > 0 && ` of ~${totalResults} results`}
          </span>
        )}
      </div>

      {/* ------- Content ------- */}
      {initialLoading ? (
        /* Initial loading skeleton */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      ) : loading ? (
        /* Search loading skeleton */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <EmptyState hasSearched={hasSearched} />
      ) : (
        <>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredJobs.map((job) => (
              <motion.div
                key={job.id}
                variants={cardVariants}
                layout
                className="glass-card p-5 flex flex-col justify-between hover:shadow-xl transition-shadow duration-300"
              >
                {/* Header */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight truncate">
                        {job.title}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                        {job.company || 'Unknown Company'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleSave(job)}
                      disabled={savingIds.has(job.id)}
                      className={cn(
                        'flex-shrink-0 p-1.5 rounded-lg transition-all',
                        job.is_saved
                          ? 'text-primary-500 bg-primary-500/10 hover:bg-primary-500/20'
                          : 'text-gray-400 hover:text-primary-500 hover:bg-primary-500/10'
                      )}
                      title={job.is_saved ? 'Unsave job' : 'Save job'}
                    >
                      {job.is_saved ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    {job.location && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-400">
                        <MapPin className="w-3 h-3" />
                        {truncate(job.location, 24)}
                      </span>
                    )}
                    {job.job_type && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-400 capitalize">
                        {job.job_type}
                      </span>
                    )}
                    <SourceBadge source={job.source} />
                  </div>

                  {/* Salary */}
                  {job.salary_range && (
                    <div className="flex items-center gap-1.5 mb-3 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      <DollarSign className="w-3.5 h-3.5" />
                      {job.salary_range}
                    </div>
                  )}

                  {/* Description */}
                  {job.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-4 line-clamp-3">
                      {truncate(job.description, 180)}
                    </p>
                  )}

                  {/* Relevance bar */}
                  <div className="mb-4">
                    <RelevanceBar score={job.relevance_score ?? 0} />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-white/5">
                  <button
                    onClick={() => handleApply(job)}
                    disabled={applyingIds.has(job.id) || !!job.applied_at}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all',
                      job.applied_at
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 cursor-default'
                        : 'btn-primary text-xs'
                    )}
                  >
                    {applyingIds.has(job.id) ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Briefcase className="w-3.5 h-3.5" />
                    )}
                    {job.applied_at ? 'Applied' : 'Apply'}
                  </button>
                  {job.job_url && (
                    <a
                      href={job.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 transition-all border border-gray-200 dark:border-white/10"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Load More */}
          {hasNextPage && (
            <div className="flex justify-center pt-4">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn-primary flex items-center gap-2 px-8"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
                {loadingMore ? 'Loading...' : 'Load More Jobs'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
