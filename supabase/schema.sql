-- ============================================================
-- JobApplier - Complete Supabase Database Schema
-- ============================================================

-- ============================================================
-- 1. ENUM TYPES
-- ============================================================

CREATE TYPE work_preference_type AS ENUM ('remote', 'onsite', 'hybrid');

CREATE TYPE application_status AS ENUM (
  'saved',
  'applied',
  'viewed',
  'interview',
  'offer',
  'rejected'
);

CREATE TYPE auto_apply_mode AS ENUM ('manual', 'approval', 'auto');

CREATE TYPE job_source_type AS ENUM ('linkedin', 'indeed', 'glassdoor', 'other');

-- ============================================================
-- 2. UTILITY: updated_at TRIGGER FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 3. TABLES
-- ============================================================

-- ----- profiles -----
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT,
  email         TEXT,
  phone         TEXT,
  location      TEXT,
  linkedin_url  TEXT,
  portfolio_url TEXT,

  skills              TEXT[]  DEFAULT '{}',
  education           JSONB   DEFAULT '[]'::jsonb,
  work_experience     JSONB   DEFAULT '[]'::jsonb,
  certifications      JSONB   DEFAULT '[]'::jsonb,

  desired_job_titles  TEXT[]  DEFAULT '{}',
  preferred_countries TEXT[]  DEFAULT '{}',

  work_preference     work_preference_type DEFAULT 'remote',

  salary_min      NUMERIC,
  salary_max      NUMERIC,
  salary_currency TEXT DEFAULT 'USD',

  onboarding_completed BOOLEAN DEFAULT FALSE,
  avatar_url           TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- jobs -----
CREATE TABLE jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  title           TEXT NOT NULL,
  company         TEXT,
  location        TEXT,
  description     TEXT,
  salary_range    TEXT,

  job_url         TEXT,
  source          job_source_type DEFAULT 'other',
  job_type        work_preference_type DEFAULT 'remote',

  relevance_score DOUBLE PRECISION DEFAULT 0,
  is_saved        BOOLEAN DEFAULT FALSE,
  applied_at      TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- resumes -----
CREATE TABLE resumes (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  title     TEXT,
  content   JSONB DEFAULT '{}'::jsonb,
  template  TEXT,

  is_base   BOOLEAN DEFAULT FALSE,
  job_id    UUID REFERENCES jobs(id) ON DELETE SET NULL,

  ats_score INTEGER,
  file_url  TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_resumes_updated_at
  BEFORE UPDATE ON resumes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- cover_letters -----
CREATE TABLE cover_letters (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id  UUID REFERENCES jobs(id) ON DELETE SET NULL,

  content TEXT,
  tone    TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_cover_letters_updated_at
  BEFORE UPDATE ON cover_letters
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- applications -----
CREATE TABLE applications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id          UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  resume_id       UUID REFERENCES resumes(id) ON DELETE SET NULL,
  cover_letter_id UUID REFERENCES cover_letters(id) ON DELETE SET NULL,

  status          application_status DEFAULT 'saved',
  notes           TEXT,

  applied_at        TIMESTAMPTZ,
  status_updated_at TIMESTAMPTZ DEFAULT NOW(),

  timeline       JSONB DEFAULT '[]'::jsonb,
  interview_date TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_applications_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- notifications -----
CREATE TABLE notifications (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  title   TEXT,
  message TEXT,
  type    TEXT,

  is_read BOOLEAN DEFAULT FALSE,
  link    TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- analytics_events -----
CREATE TABLE analytics_events (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  event_type TEXT NOT NULL
    CHECK (event_type IN (
      'application_sent',
      'response_received',
      'interview_scheduled',
      'offer_received'
    )),

  metadata   JSONB DEFAULT '{}'::jsonb,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_analytics_events_updated_at
  BEFORE UPDATE ON analytics_events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----- auto_apply_settings -----
CREATE TABLE auto_apply_settings (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,

  mode        auto_apply_mode DEFAULT 'manual',
  daily_limit INTEGER         DEFAULT 10,
  is_active   BOOLEAN         DEFAULT FALSE,

  excluded_companies TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER set_auto_apply_settings_updated_at
  BEFORE UPDATE ON auto_apply_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- 4. INDEXES
-- ============================================================

-- Foreign-key and commonly queried columns
CREATE INDEX idx_jobs_user_id           ON jobs(user_id);
CREATE INDEX idx_jobs_source            ON jobs(source);
CREATE INDEX idx_jobs_is_saved          ON jobs(user_id, is_saved);
CREATE INDEX idx_jobs_relevance         ON jobs(user_id, relevance_score DESC);

CREATE INDEX idx_resumes_user_id        ON resumes(user_id);
CREATE INDEX idx_resumes_job_id         ON resumes(job_id);
CREATE INDEX idx_resumes_is_base        ON resumes(user_id, is_base);

CREATE INDEX idx_cover_letters_user_id  ON cover_letters(user_id);
CREATE INDEX idx_cover_letters_job_id   ON cover_letters(job_id);

CREATE INDEX idx_applications_user_id   ON applications(user_id);
CREATE INDEX idx_applications_job_id    ON applications(job_id);
CREATE INDEX idx_applications_status    ON applications(user_id, status);

CREATE INDEX idx_notifications_user_id  ON notifications(user_id);
CREATE INDEX idx_notifications_unread   ON notifications(user_id, is_read) WHERE is_read = FALSE;

CREATE INDEX idx_analytics_user_id      ON analytics_events(user_id);
CREATE INDEX idx_analytics_event_type   ON analytics_events(user_id, event_type);
CREATE INDEX idx_analytics_created      ON analytics_events(user_id, created_at DESC);

CREATE INDEX idx_auto_apply_user_id     ON auto_apply_settings(user_id);

-- ============================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs               ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE cover_letters      ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications       ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events   ENABLE ROW LEVEL SECURITY;
ALTER TABLE auto_apply_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 6. RLS POLICIES
-- ============================================================

-- ----- profiles -----
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete their own profile"
  ON profiles FOR DELETE
  USING (auth.uid() = id);

-- ----- jobs -----
CREATE POLICY "Users can view their own jobs"
  ON jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own jobs"
  ON jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own jobs"
  ON jobs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own jobs"
  ON jobs FOR DELETE
  USING (auth.uid() = user_id);

-- ----- resumes -----
CREATE POLICY "Users can view their own resumes"
  ON resumes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own resumes"
  ON resumes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own resumes"
  ON resumes FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own resumes"
  ON resumes FOR DELETE
  USING (auth.uid() = user_id);

-- ----- cover_letters -----
CREATE POLICY "Users can view their own cover letters"
  ON cover_letters FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cover letters"
  ON cover_letters FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cover letters"
  ON cover_letters FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cover letters"
  ON cover_letters FOR DELETE
  USING (auth.uid() = user_id);

-- ----- applications -----
CREATE POLICY "Users can view their own applications"
  ON applications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own applications"
  ON applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own applications"
  ON applications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own applications"
  ON applications FOR DELETE
  USING (auth.uid() = user_id);

-- ----- notifications -----
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notifications"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications"
  ON notifications FOR DELETE
  USING (auth.uid() = user_id);

-- ----- analytics_events -----
CREATE POLICY "Users can view their own analytics events"
  ON analytics_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own analytics events"
  ON analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own analytics events"
  ON analytics_events FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analytics events"
  ON analytics_events FOR DELETE
  USING (auth.uid() = user_id);

-- ----- auto_apply_settings -----
CREATE POLICY "Users can view their own auto-apply settings"
  ON auto_apply_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own auto-apply settings"
  ON auto_apply_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own auto-apply settings"
  ON auto_apply_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own auto-apply settings"
  ON auto_apply_settings FOR DELETE
  USING (auth.uid() = user_id);
