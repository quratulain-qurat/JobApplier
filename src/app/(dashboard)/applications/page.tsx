'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import {
  Search,
  Calendar,
  Building2,
  FileText,
  Edit,
  Trash2,
  X,
  ExternalLink,
  MapPin,
  DollarSign,
  Clock,
  Briefcase,
  ChevronDown,
  Loader2,
  Eye,
  PhoneCall,
  Trophy,
  XCircle,
  ArrowRight,
  Send,
} from 'lucide-react';
import { cn, formatDate, truncate } from '@/lib/utils';
import type { Application, ApplicationStatus, Job } from '@/lib/types';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const STATUS_COLUMNS: { id: ApplicationStatus; label: string; color: string; bgColor: string }[] = [
  { id: 'saved', label: 'Saved', color: 'text-gray-600 dark:text-gray-400', bgColor: 'bg-gray-100 dark:bg-gray-800/50' },
  { id: 'applied', label: 'Applied', color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-900/20' },
  { id: 'viewed', label: 'Viewed', color: 'text-purple-600 dark:text-purple-400', bgColor: 'bg-purple-50 dark:bg-purple-900/20' },
  { id: 'interview', label: 'Interview', color: 'text-yellow-600 dark:text-yellow-400', bgColor: 'bg-yellow-50 dark:bg-yellow-900/20' },
  { id: 'offer', label: 'Offer', color: 'text-green-600 dark:text-green-400', bgColor: 'bg-green-50 dark:bg-green-900/20' },
  { id: 'rejected', label: 'Rejected', color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-900/20' },
];

type FilterPeriod = 'all' | 'week' | 'month';

/* -------------------------------------------------------------------------- */
/*  Helper functions                                                          */
/* -------------------------------------------------------------------------- */

function getRelativeTime(date: string | null): string {
  if (!date) return 'Unknown';

  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return formatDate(date);
}

function filterByPeriod(applications: Application[], period: FilterPeriod): Application[] {
  if (period === 'all') return applications;

  const now = new Date();
  const filtered = applications.filter((app) => {
    if (!app.created_at) return false;
    const created = new Date(app.created_at);
    const diffDays = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));

    if (period === 'week') return diffDays <= 7;
    if (period === 'month') return diffDays <= 30;
    return true;
  });

  return filtered;
}

/* -------------------------------------------------------------------------- */
/*  Next status step (single next move per status)                            */
/* -------------------------------------------------------------------------- */

const NEXT_STATUS: Record<ApplicationStatus, { id: ApplicationStatus; label: string; icon: React.ElementType; cls: string } | null> = {
  saved:     { id: 'applied',   label: 'Applied',   icon: Send,      cls: 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10' },
  applied:   { id: 'viewed',    label: 'Viewed',    icon: Eye,       cls: 'text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10' },
  viewed:    { id: 'interview',  label: 'Interview', icon: PhoneCall, cls: 'text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-500/10' },
  interview: { id: 'offer',     label: 'Offer',     icon: Trophy,    cls: 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10' },
  offer:     { id: 'rejected',  label: 'Rejected',  icon: XCircle,   cls: 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10' },
  rejected:  null,
};

/* -------------------------------------------------------------------------- */
/*  Application Card Component                                                */
/* -------------------------------------------------------------------------- */

interface ApplicationCardProps {
  application: Application;
  index: number;
  onEdit: (app: Application) => void;
  onDelete: (appId: string) => void;
  onStatusChange: (appId: string, newStatus: ApplicationStatus) => void;
  deleting: boolean;
}

function ApplicationCard({ application, index, onEdit, onDelete, onStatusChange, deleting }: ApplicationCardProps) {
  const job = application.job;
  const nextStep = NEXT_STATUS[application.status];

  return (
    <Draggable draggableId={application.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={cn(
            'glass-card p-4 mb-3 cursor-grab active:cursor-grabbing transition-all',
            snapshot.isDragging && 'shadow-2xl ring-2 ring-primary-500/50 scale-105'
          )}
        >
          <div className="space-y-3">
            {/* Job Title */}
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white text-sm leading-tight">
                {job?.title || 'Unknown Position'}
              </h4>
            </div>

            {/* Company */}
            {job?.company && (
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{job.company}</span>
              </div>
            )}

            {/* Applied Date */}
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-500">
              <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{getRelativeTime(application.applied_at || application.created_at)}</span>
            </div>

            {/* Interview Date */}
            {application.interview_date && (
              <div className="flex items-center gap-2 text-xs text-yellow-600 dark:text-yellow-400 font-medium">
                <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Interview: {formatDate(application.interview_date)}</span>
              </div>
            )}

            {/* Notes Preview */}
            {application.notes && (
              <div className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400">
                <FileText className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span className="line-clamp-2">{truncate(application.notes, 80)}</span>
              </div>
            )}

            {/* Move-to next button */}
            {nextStep && (
              <div className="pt-2 border-t border-gray-200 dark:border-white/10">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusChange(application.id, nextStep.id);
                  }}
                  className={cn(
                    'w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    nextStep.cls
                  )}
                  title={`Move to ${nextStep.label}`}
                >
                  <ArrowRight className="w-3 h-3" />
                  Move to {nextStep.label}
                </button>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-white/10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(application);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
              >
                <Edit className="w-3 h-3" />
                Edit
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Are you sure you want to delete this application?')) {
                    onDelete(application.id);
                  }
                }}
                disabled={deleting}
                className="flex items-center justify-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Trash2 className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}

/* -------------------------------------------------------------------------- */
/*  Detail Modal Component                                                    */
/* -------------------------------------------------------------------------- */

interface DetailModalProps {
  application: Application;
  onClose: () => void;
  onSave: (updates: Partial<Application>) => Promise<void>;
}

function DetailModal({ application, onClose, onSave }: DetailModalProps) {
  const [notes, setNotes] = useState(application.notes || '');
  const [interviewDate, setInterviewDate] = useState(application.interview_date || '');
  const [saving, setSaving] = useState(false);

  const job = application.job;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        notes,
        interview_date: interviewDate || null,
      });
      onClose();
    } catch (err) {
      console.error('Error saving:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 glass p-6 border-b border-gray-200 dark:border-white/10 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {job?.title || 'Application Details'}
            </h2>
            {job?.company && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {job.company}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Job Details */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
              Job Details
            </h3>

            {job?.location && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span>{job.location}</span>
              </div>
            )}

            {job?.salary_range && (
              <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                <DollarSign className="w-4 h-4 flex-shrink-0" />
                <span>{job.salary_range}</span>
              </div>
            )}

            {job?.description && (
              <div className="mt-3 p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {job.description}
                </p>
              </div>
            )}

            {job?.job_url && (
              <a
                href={job.job_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                View Job Posting
              </a>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this application..."
              rows={4}
              className="input-field resize-none"
            />
          </div>

          {/* Interview Date */}
          {application.status === 'interview' && (
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
                Interview Date
              </label>
              <input
                type="datetime-local"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="input-field"
              />
            </div>
          )}

          {/* Timeline */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
              Timeline
            </h3>
            {application.timeline && application.timeline.length > 0 ? (
              <div className="space-y-3">
                {application.timeline.map((event, index) => (
                  <div
                    key={index}
                    className="flex gap-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl"
                  >
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5" />
                      {index < application.timeline.length - 1 && (
                        <div className="w-0.5 flex-1 bg-gray-200 dark:bg-white/10 mt-2" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-gray-900 dark:text-white capitalize">
                          {event.status}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(event.date)}
                        </span>
                      </div>
                      {event.note && (
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {event.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                No timeline events yet
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 glass p-6 border-t border-gray-200 dark:border-white/10 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
          <button
            onClick={onClose}
            className="btn-ghost"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main Page Component                                                       */
/* -------------------------------------------------------------------------- */

export default function ApplicationsPage() {
  const supabase = createClient();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('all');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  /* -- Load applications --------------------------------------------------- */
  const loadApplications = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('applications')
        .select('*, job:jobs(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setApplications(data as Application[]);
    } catch (err) {
      console.error('Error loading applications:', err);
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  /* -- Filter applications ------------------------------------------------- */
  const filteredApplications = applications.filter((app) => {
    const matchesSearch = !searchQuery.trim() ||
      app.job?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.job?.company?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const periodFilteredApps = filterByPeriod(filteredApplications, filterPeriod);

  /* -- Group by status ----------------------------------------------------- */
  const groupedApplications = STATUS_COLUMNS.reduce((acc, col) => {
    acc[col.id] = periodFilteredApps.filter((app) => app.status === col.id);
    return acc;
  }, {} as Record<ApplicationStatus, Application[]>);

  /* -- Stats --------------------------------------------------------------- */
  const stats = {
    total: periodFilteredApps.length,
    saved: groupedApplications.saved.length,
    applied: groupedApplications.applied.length,
    viewed: groupedApplications.viewed.length,
    interview: groupedApplications.interview.length,
    offer: groupedApplications.offer.length,
    rejected: groupedApplications.rejected.length,
  };

  /* -- Drag and drop handler ----------------------------------------------- */
  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId as ApplicationStatus;
    const app = applications.find((a) => a.id === draggableId);
    if (!app) return;

    // Optimistic update
    const updatedApps = applications.map((a) =>
      a.id === draggableId ? { ...a, status: newStatus } : a
    );
    setApplications(updatedApps);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Create new timeline event
      const newTimeline = [
        ...(app.timeline || []),
        {
          date: new Date().toISOString(),
          status: newStatus,
          note: `Status changed to ${newStatus}`,
        },
      ];

      const { error } = await supabase
        .from('applications')
        .update({
          status: newStatus,
          status_updated_at: new Date().toISOString(),
          timeline: newTimeline,
        })
        .eq('id', draggableId);

      if (error) {
        console.error('Error updating status:', error);
        setApplications((prev) =>
          prev.map((a) => (a.id === draggableId ? { ...a, status: app.status } : a))
        );
      }
    } catch (err) {
      console.error('Error updating status:', err);
      setApplications((prev) =>
        prev.map((a) => (a.id === draggableId ? { ...a, status: app.status } : a))
      );
    }
  };

  /* -- Quick status change (from card buttons) ------------------------------ */
  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    const app = applications.find((a) => a.id === appId);
    if (!app) return;

    // Optimistic update — immediately move card
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
    );

    try {
      const newTimeline = [
        ...(app.timeline || []),
        { date: new Date().toISOString(), status: newStatus, note: `Status changed to ${newStatus}` },
      ];

      const { error } = await supabase
        .from('applications')
        .update({
          status: newStatus,
          status_updated_at: new Date().toISOString(),
          timeline: newTimeline,
        })
        .eq('id', appId);

      if (error) {
        console.error('Error updating status:', error);
        // Revert on error
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? { ...a, status: app.status } : a))
        );
      }
    } catch (err) {
      console.error('Error updating status:', err);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: app.status } : a))
      );
    }
  };

  /* -- Delete application -------------------------------------------------- */
  const handleDelete = async (appId: string) => {
    setDeletingId(appId);
    try {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', appId);

      if (error) throw error;

      setApplications(applications.filter((a) => a.id !== appId));
    } catch (err) {
      console.error('Error deleting application:', err);
    } finally {
      setDeletingId(null);
    }
  };

  /* -- Save application updates -------------------------------------------- */
  const handleSaveApplication = async (updates: Partial<Application>) => {
    if (!selectedApp) return;

    try {
      const { error } = await supabase
        .from('applications')
        .update(updates)
        .eq('id', selectedApp.id);

      if (error) throw error;

      await loadApplications();
    } catch (err) {
      console.error('Error updating application:', err);
      throw err;
    }
  };

  /* -- Empty state --------------------------------------------------------- */
  if (!loading && applications.length === 0) {
    return (
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="w-24 h-24 rounded-3xl bg-primary-600/10 flex items-center justify-center mb-6">
            <Briefcase className="w-12 h-12 text-primary-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No applications yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">
            Start applying to jobs to see them here. Your applications will be organized by status.
          </p>
          <a
            href="/jobs"
            className="btn-primary"
          >
            Browse Jobs
          </a>
        </motion.div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Render                                                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Application Tracker
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Manage and track your job applications
          </p>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-white/5">
            <span className="text-gray-600 dark:text-gray-400">Total: </span>
            <span className="font-semibold text-gray-900 dark:text-white">{stats.total}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10">
            <span className="text-blue-600 dark:text-blue-400">Applied: </span>
            <span className="font-semibold text-blue-700 dark:text-blue-300">{stats.applied}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-yellow-50 dark:bg-yellow-500/10">
            <span className="text-yellow-600 dark:text-yellow-400">Interview: </span>
            <span className="font-semibold text-yellow-700 dark:text-yellow-300">{stats.interview}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-500/10">
            <span className="text-green-600 dark:text-green-400">Offer: </span>
            <span className="font-semibold text-green-700 dark:text-green-300">{stats.offer}</span>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by job title or company..."
            className="input-field pl-10"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="btn-ghost flex items-center gap-2 w-full sm:w-auto"
          >
            <span className="capitalize">
              {filterPeriod === 'all' ? 'All Time' : filterPeriod === 'week' ? 'This Week' : 'This Month'}
            </span>
            <ChevronDown className={cn('w-4 h-4 transition-transform', showFilterDropdown && 'rotate-180')} />
          </button>

          <AnimatePresence>
            {showFilterDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 mt-2 w-48 glass-card p-2 z-10"
              >
                {(['all', 'week', 'month'] as FilterPeriod[]).map((period) => (
                  <button
                    key={period}
                    onClick={() => {
                      setFilterPeriod(period);
                      setShowFilterDropdown(false);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors capitalize',
                      filterPeriod === period
                        ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5'
                    )}
                  >
                    {period === 'all' ? 'All Time' : period === 'week' ? 'This Week' : 'This Month'}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="overflow-x-auto pb-4 -mx-4 px-4 lg:mx-0 lg:px-0">
            <div className="flex gap-4 min-w-max lg:grid lg:grid-cols-6 lg:min-w-0">
              {STATUS_COLUMNS.map((column) => (
                <div key={column.id} className="flex-shrink-0 w-80 lg:w-auto">
                  {/* Column Header */}
                  <div className={cn('rounded-t-xl p-4 border-b-2', column.bgColor)}>
                    <div className="flex items-center justify-between">
                      <h3 className={cn('font-semibold text-sm uppercase tracking-wide', column.color)}>
                        {column.label}
                      </h3>
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-bold', column.color, column.bgColor)}>
                        {groupedApplications[column.id].length}
                      </span>
                    </div>
                  </div>

                  {/* Column Content */}
                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={cn(
                          'min-h-[600px] p-3 rounded-b-xl transition-colors',
                          snapshot.isDraggingOver
                            ? 'bg-primary-50/50 dark:bg-primary-500/5 ring-2 ring-primary-500/20'
                            : 'bg-gray-50/50 dark:bg-white/[0.02]'
                        )}
                      >
                        <AnimatePresence mode="popLayout">
                          {groupedApplications[column.id].map((app, index) => (
                            <motion.div
                              key={app.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ApplicationCard
                                application={app}
                                index={index}
                                onEdit={setSelectedApp}
                                onDelete={handleDelete}
                                onStatusChange={handleStatusChange}
                                deleting={deletingId === app.id}
                              />
                            </motion.div>
                          ))}
                        </AnimatePresence>
                        {provided.placeholder}

                        {/* Empty state per column */}
                        {groupedApplications[column.id].length === 0 && (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center mb-3', column.bgColor)}>
                              <Briefcase className={cn('w-6 h-6', column.color)} />
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              No applications yet
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </div>
        </DragDropContext>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedApp && (
          <DetailModal
            application={selectedApp}
            onClose={() => setSelectedApp(null)}
            onSave={handleSaveApplication}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
