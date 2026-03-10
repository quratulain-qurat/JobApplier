import { create } from 'zustand';
import type {
  Profile,
  Job,
  Application,
  Notification,
  AutoApplySettings,
  DashboardStats,
} from '@/types';

interface AppState {
  // User
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;

  // Jobs
  jobs: Job[];
  setJobs: (jobs: Job[]) => void;
  addJobs: (jobs: Job[]) => void;
  updateJob: (id: string, updates: Partial<Job>) => void;

  // Applications
  applications: Application[];
  setApplications: (apps: Application[]) => void;
  updateApplication: (id: string, updates: Partial<Application>) => void;

  // Notifications
  notifications: Notification[];
  setNotifications: (notifs: Notification[]) => void;
  addNotification: (notif: Notification) => void;
  markNotificationRead: (id: string) => void;
  unreadCount: () => number;

  // Auto Apply
  autoApplySettings: AutoApplySettings | null;
  setAutoApplySettings: (settings: AutoApplySettings | null) => void;

  // Dashboard Stats
  stats: DashboardStats;
  setStats: (stats: DashboardStats) => void;

  // UI
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

const defaultStats: DashboardStats = {
  totalApplications: 0,
  responseRate: 0,
  interviewRate: 0,
  offersReceived: 0,
  savedJobs: 0,
  activeApplications: 0,
};

export const useAppStore = create<AppState>((set, get) => ({
  // ── User ──────────────────────────────────────────────────────────────
  profile: null,
  setProfile: (profile) => set({ profile }),

  // ── Jobs ──────────────────────────────────────────────────────────────
  jobs: [],
  setJobs: (jobs) => set({ jobs }),
  addJobs: (jobs) =>
    set((state) => {
      const existingIds = new Set(state.jobs.map((j) => j.id));
      const newJobs = jobs.filter((j) => !existingIds.has(j.id));
      return { jobs: [...state.jobs, ...newJobs] };
    }),
  updateJob: (id, updates) =>
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === id ? { ...job, ...updates } : job
      ),
    })),

  // ── Applications ──────────────────────────────────────────────────────
  applications: [],
  setApplications: (applications) => set({ applications }),
  updateApplication: (id, updates) =>
    set((state) => ({
      applications: state.applications.map((app) =>
        app.id === id ? { ...app, ...updates } : app
      ),
    })),

  // ── Notifications ─────────────────────────────────────────────────────
  notifications: [],
  setNotifications: (notifications) => set({ notifications }),
  addNotification: (notif) =>
    set((state) => ({
      notifications: [notif, ...state.notifications],
    })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
    })),
  unreadCount: () => get().notifications.filter((n) => !n.is_read).length,

  // ── Auto Apply ────────────────────────────────────────────────────────
  autoApplySettings: null,
  setAutoApplySettings: (settings) => set({ autoApplySettings: settings }),

  // ── Dashboard Stats ───────────────────────────────────────────────────
  stats: defaultStats,
  setStats: (stats) => set({ stats }),

  // ── UI ────────────────────────────────────────────────────────────────
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
