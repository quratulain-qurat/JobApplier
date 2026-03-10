// Database row types (matching Supabase schema)
export type WorkPreference = 'remote' | 'onsite' | 'hybrid';
export type ApplicationStatus = 'saved' | 'applied' | 'viewed' | 'interview' | 'offer' | 'rejected';
export type AutoApplyMode = 'manual' | 'approval' | 'auto';
export type JobSource = 'linkedin' | 'indeed' | 'glassdoor' | 'other';

export interface Education {
  institution: string;
  degree: string;
  field: string;
  start_date: string;
  end_date: string | null;
  gpa?: string;
}

export interface WorkExperience {
  company: string;
  title: string;
  location: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string;
  achievements: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  date: string;
  url?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  skills: string[];
  education: Education[];
  work_experience: WorkExperience[];
  certifications: Certification[];
  desired_job_titles: string[];
  preferred_countries: string[];
  work_preference: WorkPreference;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  onboarding_completed: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  user_id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  salary_range: string | null;
  job_url: string | null;
  source: JobSource;
  job_type: WorkPreference | null;
  relevance_score: number | null;
  is_saved: boolean;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  title: string;
  content: ResumeContent;
  template: string;
  is_base: boolean;
  job_id: string | null;
  ats_score: number | null;
  file_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResumeContent {
  personal: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    portfolio: string;
  };
  summary: string;
  experience: WorkExperience[];
  education: Education[];
  skills: string[];
  certifications: Certification[];
}

export interface CoverLetter {
  id: string;
  user_id: string;
  job_id: string | null;
  content: string;
  tone: string;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  user_id: string;
  job_id: string;
  resume_id: string | null;
  cover_letter_id: string | null;
  status: ApplicationStatus;
  notes: string | null;
  applied_at: string | null;
  status_updated_at: string;
  timeline: TimelineEvent[];
  interview_date: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  job?: Job;
  resume?: Resume;
  cover_letter?: CoverLetter;
}

export interface TimelineEvent {
  status: ApplicationStatus;
  date: string;
  note?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  user_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AutoApplySettings {
  id: string;
  user_id: string;
  mode: AutoApplyMode;
  daily_limit: number;
  is_active: boolean;
  excluded_companies: string[];
  created_at: string;
  updated_at: string;
}

// UI types
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  fields: string[];
}

export interface DashboardStats {
  totalApplications: number;
  responseRate: number;
  interviewRate: number;
  offersReceived: number;
  savedJobs: number;
  activeApplications: number;
}

export interface KanbanColumn {
  id: ApplicationStatus;
  title: string;
  color: string;
  applications: Application[];
}
