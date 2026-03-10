export type WorkPreference = 'remote' | 'onsite' | 'hybrid';
export type ApplicationStatus = 'saved' | 'applied' | 'viewed' | 'interview' | 'offer' | 'rejected';
export type AutoApplyMode = 'manual' | 'approval' | 'auto';
export type JobSource = 'linkedin' | 'indeed' | 'glassdoor' | 'other';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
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

export interface Education {
  degree: string;
  institution: string;
  field: string;
  start_date: string;
  end_date: string | null;
  gpa?: string;
}

export interface WorkExperience {
  title: string;
  company: string;
  location: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  current?: boolean;
  description: string;
  achievements?: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  date: string;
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
  job_type: WorkPreference;
  relevance_score: number;
  is_saved: boolean;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  title: string | null;
  content: Record<string, unknown>;
  template: string | null;
  is_base: boolean;
  job_id: string | null;
  ats_score: number | null;
  file_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoverLetter {
  id: string;
  user_id: string;
  job_id: string | null;
  content: string | null;
  tone: string | null;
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
  job?: Job;
}

export interface TimelineEvent {
  date: string;
  status: string;
  note?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string | null;
  message: string | null;
  type: string | null;
  is_read: boolean;
  link: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsEvent {
  id: string;
  user_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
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
