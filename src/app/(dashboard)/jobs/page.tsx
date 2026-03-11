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
  Copy,
  Check,
  FileDown,
  User,
  Mail,
  Phone,
  GraduationCap,
  Building2,
} from 'lucide-react';
import { cn, truncate } from '@/lib/utils';
import type { Job, WorkPreference, JobSource, Resume, Profile } from '@/types';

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
/*  Copy-to-clipboard field                                                   */
/* -------------------------------------------------------------------------- */

function CopyField({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ElementType }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!value) return null;

  return (
    <div className="flex items-center gap-2 group">
      {Icon && <Icon className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <span className="text-[10px] uppercase tracking-wider text-gray-400 block">{label}</span>
        <span className="text-xs text-gray-800 dark:text-gray-200 break-all">{value}</span>
      </div>
      <button
        onClick={copy}
        className="flex-shrink-0 p-1 rounded-md text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 transition-all"
        title={`Copy ${label}`}
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Apply helper panel (slide-over)                                           */
/* -------------------------------------------------------------------------- */

function ApplyHelperPanel({
  job,
  profile,
  resume,
  onClose,
  onDownloadResume,
  onConfirmApplied,
  isSubmitting,
}: {
  job: Job;
  profile: Profile;
  resume: Resume | null;
  onClose: () => void;
  onDownloadResume: () => void;
  onConfirmApplied: () => void;
  isSubmitting: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 250 }}
        className="relative w-full max-w-md bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-white/10 shadow-2xl overflow-y-auto"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-white/10 p-4 flex items-center justify-between z-10">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
              Apply: {job.title}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {job.company || 'Unknown Company'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* Open job page CTA */}
          {job.job_url && (
            <a
              href={job.job_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex items-center justify-center gap-2 w-full text-sm"
            >
              <ExternalLink className="w-4 h-4" />
              Open Application Page
            </a>
          )}

          {/* Personal info */}
          <section>
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
              Personal Information
            </h4>
            <div className="glass-card p-3 space-y-2.5">
              <CopyField label="Full Name" value={profile.full_name} icon={User} />
              <CopyField label="Email" value={profile.email} icon={Mail} />
              {profile.phone && <CopyField label="Phone" value={profile.phone} icon={Phone} />}
              {profile.location && <CopyField label="Location" value={profile.location} icon={MapPin} />}
              {profile.linkedin_url && <CopyField label="LinkedIn" value={profile.linkedin_url} />}
              {profile.portfolio_url && <CopyField label="Portfolio" value={profile.portfolio_url} />}
            </div>
          </section>

          {/* Skills */}
          {profile.skills?.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
                Skills
              </h4>
              <div className="glass-card p-3">
                <CopyField label="All Skills" value={profile.skills.join(', ')} />
              </div>
            </section>
          )}

          {/* Work experience */}
          {profile.work_experience?.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
                Work Experience
              </h4>
              <div className="space-y-2">
                {profile.work_experience.map((exp, i) => (
                  <div key={i} className="glass-card p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-900 dark:text-white">{exp.title}</span>
                      <button
                        onClick={() => {
                          const text = `${exp.title} at ${exp.company}, ${exp.location}\n${exp.start_date} – ${exp.end_date || 'Present'}\n${exp.description}`;
                          navigator.clipboard.writeText(text);
                          toast.success('Copied experience');
                        }}
                        className="p-1 rounded-md text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 transition-all"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {exp.company} · {exp.location}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {exp.start_date} – {exp.end_date || 'Present'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {profile.education?.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
                Education
              </h4>
              <div className="space-y-2">
                {profile.education.map((edu, i) => (
                  <div key={i} className="glass-card p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-900 dark:text-white">{edu.degree} in {edu.field}</span>
                      <button
                        onClick={() => {
                          const text = `${edu.degree} in ${edu.field}, ${edu.institution}\n${edu.start_date} – ${edu.end_date || 'Present'}`;
                          navigator.clipboard.writeText(text);
                          toast.success('Copied education');
                        }}
                        className="p-1 rounded-md text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 transition-all"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <GraduationCap className="w-3 h-3" /> {edu.institution}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {edu.start_date} – {edu.end_date || 'Present'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Resume download */}
          <section>
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-2">
              Resume
            </h4>
            {resume ? (
              <button
                onClick={onDownloadResume}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-all"
              >
                <FileDown className="w-4 h-4" />
                Download Resume ({resume.title})
              </button>
            ) : (
              <p className="text-xs text-gray-400 italic">
                No resume found. Create one in Resume Builder first.
              </p>
            )}
          </section>

          {/* Confirm applied */}
          <section className="pt-2 border-t border-gray-200 dark:border-white/10">
            <p className="text-[11px] text-gray-400 mb-3 text-center">
              After you&apos;ve submitted your application on the job site, click below to record it.
            </p>
            <button
              onClick={onConfirmApplied}
              disabled={isSubmitting || !!job.applied_at}
              className={cn(
                'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
                job.applied_at
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              )}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : job.applied_at ? (
                <><Check className="w-4 h-4" /> Already Applied</>
              ) : (
                <><Check className="w-4 h-4" /> I&apos;ve Submitted My Application</>
              )}
            </button>
          </section>
        </div>
      </motion.div>
    </motion.div>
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
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [baseResume, setBaseResume] = useState<Resume | null>(null);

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

  /* -- Load latest resume from resume builder ------------------------------ */
  useEffect(() => {
    async function loadResume() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from('resumes')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1);
        if (data && data.length > 0) setBaseResume(data[0] as Resume);
      } catch { /* ignore */ }
    }
    loadResume();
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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const newSaved = !job.is_saved;
      const { error } = await supabase
        .from('jobs')
        .update({ is_saved: newSaved })
        .eq('id', job.id);

      if (!error) {
        updateJob(job.id, { is_saved: newSaved });

        if (newSaved) {
          // Create a "saved" application record
          const { data: existing } = await supabase
            .from('applications')
            .select('id')
            .eq('user_id', user.id)
            .eq('job_id', job.id)
            .maybeSingle();

          if (!existing) {
            await supabase.from('applications').insert({
              user_id: user.id,
              job_id: job.id,
              status: 'saved',
              timeline: [{ date: new Date().toISOString(), status: 'saved', note: 'Job saved' }],
            });
          }
        } else {
          // Remove the application if it's still in "saved" status
          const { data: existing } = await supabase
            .from('applications')
            .select('id, status')
            .eq('user_id', user.id)
            .eq('job_id', job.id)
            .maybeSingle();

          if (existing && existing.status === 'saved') {
            await supabase.from('applications').delete().eq('id', existing.id);
          }
        }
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

  /* -- Apply to job (opens panel + job URL, does NOT record yet) ----------- */
  const handleApply = (job: Job) => {
    // Show the helper panel with profile details
    setSelectedJob(job);

    // Open the job posting in a new tab
    if (job.job_url) {
      window.open(job.job_url, '_blank', 'noopener,noreferrer');
    }
  };

  /* -- Confirm application submitted --------------------------------------- */
  const handleConfirmApplied = async (job: Job) => {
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
        toast.success('Already recorded');
        setSelectedJob(null);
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
        toast.success(`Marked as applied: ${job.title}`);
        setSelectedJob(null);
      } else {
        toast.error('Failed to record application');
      }
    } catch (err) {
      console.error('Error recording application:', err);
    } finally {
      setApplyingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
    }
  };

  /* -- Download resume as text --------------------------------------------- */
  const handleDownloadResume = () => {
    if (!baseResume) return;
    const c = baseResume.content;
    const lines: string[] = [];
    if (c.personal?.name) lines.push(c.personal.name);
    if (c.personal?.email) lines.push(c.personal.email);
    if (c.personal?.phone) lines.push(c.personal.phone);
    if (c.personal?.location) lines.push(c.personal.location);
    if (c.personal?.linkedin) lines.push(c.personal.linkedin);
    if (c.personal?.portfolio) lines.push(c.personal.portfolio);
    if (c.summary) { lines.push('', '--- Summary ---', c.summary); }
    if (c.experience?.length) {
      lines.push('', '--- Experience ---');
      c.experience.forEach((e) => {
        lines.push(`${e.title} at ${e.company} (${e.start_date} – ${e.end_date || 'Present'})`);
        if (e.description) lines.push(e.description);
      });
    }
    if (c.education?.length) {
      lines.push('', '--- Education ---');
      c.education.forEach((e) => {
        lines.push(`${e.degree} in ${e.field}, ${e.institution} (${e.start_date} – ${e.end_date || 'Present'})`);
      });
    }
    if (c.skills?.length) { lines.push('', '--- Skills ---', c.skills.join(', ')); }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseResume.title || 'resume'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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

      {/* Apply helper panel */}
      <AnimatePresence>
        {selectedJob && profile && (
          <ApplyHelperPanel
            job={selectedJob}
            profile={profile}
            resume={baseResume}
            onClose={() => setSelectedJob(null)}
            onDownloadResume={handleDownloadResume}
            onConfirmApplied={() => handleConfirmApplied(selectedJob)}
            isSubmitting={applyingIds.has(selectedJob.id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
