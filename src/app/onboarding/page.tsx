'use client';

import { useState, useEffect, useCallback, useRef, KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Globe,
  Briefcase,
  GraduationCap,
  Sparkles,
  ClipboardCheck,
  ChevronRight,
  ChevronLeft,
  Check,
  Plus,
  X,
  Loader2,
  MapPin,
  Mail,
  Phone,
  Linkedin,
  Calendar,
  Building2,
  DollarSign,
  Tag,
  Award,
  Link2,
  Camera,
  ExternalLink,
  Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type {
  Education,
  WorkExperience,
  Certification,
  WorkPreference,
} from '@/types';

/* ------------------------------------------------------------------ */
/*  Constants & Configuration                                          */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    id: 'personal',
    title: 'Personal Info',
    description: 'Tell us about yourself so employers can reach you',
    icon: User,
  },
  {
    id: 'presence',
    title: 'Online Presence',
    description: 'Connect your professional profiles and portfolio',
    icon: Globe,
  },
  {
    id: 'experience',
    title: 'Experience & Education',
    description: 'Highlight your career journey and academic background',
    icon: Briefcase,
  },
  {
    id: 'skills',
    title: 'Skills & Certifications',
    description: 'Showcase your expertise and professional credentials',
    icon: Sparkles,
  },
  {
    id: 'preferences',
    title: 'Job Preferences',
    description: 'Define what you are looking for in your next role',
    icon: ClipboardCheck,
  },
  {
    id: 'review',
    title: 'Review & Submit',
    description: 'Double-check your information before completing setup',
    icon: Check,
  },
] as const;

const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP'] as const;

/* ------------------------------------------------------------------ */
/*  Animation Variants                                                 */
/* ------------------------------------------------------------------ */

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 400 : -400,
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 400 : -400,
    opacity: 0,
    scale: 0.96,
  }),
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: 'easeOut' },
  }),
};

/* ------------------------------------------------------------------ */
/*  Blank Templates                                                    */
/* ------------------------------------------------------------------ */

const blankExperience: WorkExperience = {
  company: '',
  title: '',
  location: '',
  start_date: '',
  end_date: null,
  is_current: false,
  description: '',
  achievements: [],
};

const blankEducation: Education = {
  institution: '',
  degree: '',
  field: '',
  start_date: '',
  end_date: null,
};

const blankCertification: Certification = {
  name: '',
  issuer: '',
  date: '',
  url: '',
};

/* ------------------------------------------------------------------ */
/*  Reusable Sub-components                                            */
/* ------------------------------------------------------------------ */

function StepField({
  label,
  icon: Icon,
  required,
  custom: _custom,
  ...props
}: {
  label: string;
  icon?: React.ElementType;
  required?: boolean;
  custom?: number;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <motion.div variants={fadeUp} className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
        )}
        <input
          {...props}
          className={`w-full rounded-xl border border-gray-200 bg-white/60 px-4 py-2.5 text-sm
            backdrop-blur-sm transition-all placeholder:text-gray-400
            focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/30
            dark:border-white/10 dark:bg-white/5 dark:text-gray-100 dark:placeholder:text-gray-500
            dark:focus:border-primary-400 dark:focus:ring-primary-400/20
            disabled:opacity-50 disabled:cursor-not-allowed
            ${Icon ? 'pl-10' : ''} ${props.className ?? ''}`}
        />
      </div>
    </motion.div>
  );
}

function StepTextArea({
  label,
  ...props
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <motion.div variants={fadeUp} className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <textarea
        {...props}
        className={`w-full rounded-xl border border-gray-200 bg-white/60 px-4 py-2.5 text-sm
          backdrop-blur-sm transition-all placeholder:text-gray-400 resize-none
          focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/30
          dark:border-white/10 dark:bg-white/5 dark:text-gray-100 dark:placeholder:text-gray-500
          dark:focus:border-primary-400 dark:focus:ring-primary-400/20 ${props.className ?? ''}`}
        rows={3}
      />
    </motion.div>
  );
}

function TagInput({
  label,
  tags,
  setTags,
  placeholder,
  icon: Icon,
  required,
}: {
  label: string;
  tags: string[];
  setTags: (t: string[]) => void;
  placeholder?: string;
  icon?: React.ElementType;
  required?: boolean;
}) {
  const [value, setValue] = useState('');

  const addTag = () => {
    const trimmed = value.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
    if (e.key === 'Backspace' && value === '' && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  };

  return (
    <motion.div variants={fadeUp} className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>
      <div
        className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white/60
          px-3 py-2 backdrop-blur-sm transition-all min-h-[44px]
          focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-400/30
          dark:border-white/10 dark:bg-white/5
          dark:focus-within:border-primary-400 dark:focus-within:ring-primary-400/20"
      >
        {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-400 dark:text-gray-500" />}
        <AnimatePresence mode="popLayout">
          {tags.map((tag) => (
            <motion.span
              key={tag}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1 rounded-lg bg-primary-500/10 px-2.5 py-1
                text-xs font-medium text-primary-600 dark:bg-primary-400/15 dark:text-primary-300"
            >
              {tag}
              <button
                type="button"
                onClick={() => setTags(tags.filter((t) => t !== tag))}
                className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-primary-500/20"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={addTag}
          placeholder={tags.length === 0 ? placeholder : 'Add more...'}
          className="min-w-[120px] flex-1 border-none bg-transparent py-1 text-sm outline-none
            placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500"
        />
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500">
        Press Enter to add, click tag or Backspace to remove
      </p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating Background Blobs                                          */
/* ------------------------------------------------------------------ */

function FloatingBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -right-32 -top-32 h-96 w-96 rounded-full opacity-30 dark:opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
        }}
        animate={{
          x: [0, -30, 0],
          y: [0, 20, 0],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-20 left-10 h-80 w-80 rounded-full opacity-30 dark:opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)',
        }}
        animate={{
          x: [0, 25, 0],
          y: [0, -25, 0],
        }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute left-1/3 top-1/4 h-64 w-64 rounded-full opacity-20 dark:opacity-10"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.35) 0%, transparent 70%)',
        }}
        animate={{
          x: [0, -20, 20, 0],
          y: [0, 15, -15, 0],
        }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-1/4 right-1/4 h-48 w-48 rounded-full opacity-20 dark:opacity-10"
        style={{
          background:
            'radial-gradient(circle, rgba(99,102,241,0.3) 0%, transparent 70%)',
        }}
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.2, 0.35, 0.2],
        }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute right-1/2 top-2/3 h-56 w-56 rounded-full opacity-15 dark:opacity-[0.08]"
        style={{
          background:
            'radial-gradient(circle, rgba(236,72,153,0.3) 0%, transparent 70%)',
        }}
        animate={{
          x: [0, 30, -10, 0],
          y: [0, -20, 10, 0],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ---- Core wizard state ---- */
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  /* ---- Step 1: Personal Info ---- */
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  /* ---- Step 2: Online Presence ---- */
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  /* ---- Step 3: Experience & Education ---- */
  const [experienceList, setExperienceList] = useState<WorkExperience[]>([
    { ...blankExperience },
  ]);
  const [educationList, setEducationList] = useState<Education[]>([
    { ...blankEducation },
  ]);

  /* ---- Step 4: Skills & Certifications ---- */
  const [skills, setSkills] = useState<string[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);

  /* ---- Step 5: Job Preferences ---- */
  const [desiredJobTitles, setDesiredJobTitles] = useState<string[]>([]);
  const [preferredCountries, setPreferredCountries] = useState<string[]>([]);
  const [workPreference, setWorkPreference] = useState<WorkPreference>('remote');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryCurrency, setSalaryCurrency] = useState('USD');

  /* ---------------------------------------------------------------- */
  /*  Load existing profile from Supabase                              */
  /* ---------------------------------------------------------------- */

  const loadProfile = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) {
        setFullName(profile.full_name ?? '');
        setEmail(profile.email ?? user.email ?? '');
        setPhone(profile.phone ?? '');
        // Parse location "city, country" or just fill from profile
        const loc = (profile.location ?? '') as string;
        if (loc.includes(',')) {
          const parts = loc.split(',').map((s: string) => s.trim());
          setCity(parts[0] ?? '');
          setCountry(parts.slice(1).join(', '));
        } else {
          setCity(loc);
        }
        setAvatarUrl(profile.avatar_url ?? null);
        setAvatarPreview(profile.avatar_url ?? null);
        setLinkedinUrl(profile.linkedin_url ?? '');
        setPortfolioUrl(profile.portfolio_url ?? '');
        setSkills(profile.skills ?? []);
        if (Array.isArray(profile.education) && profile.education.length > 0) {
          setEducationList(profile.education as Education[]);
        }
        if (
          Array.isArray(profile.work_experience) &&
          profile.work_experience.length > 0
        ) {
          setExperienceList(profile.work_experience as WorkExperience[]);
        }
        if (
          Array.isArray(profile.certifications) &&
          profile.certifications.length > 0
        ) {
          setCertifications(profile.certifications as Certification[]);
        }
        setDesiredJobTitles(profile.desired_job_titles ?? []);
        setPreferredCountries(profile.preferred_countries ?? []);
        setWorkPreference(profile.work_preference ?? 'remote');
        setSalaryMin(profile.salary_min?.toString() ?? '');
        setSalaryMax(profile.salary_max?.toString() ?? '');
        setSalaryCurrency(profile.salary_currency ?? 'USD');
      } else {
        // Pre-fill email from auth
        setEmail(user.email ?? '');
        setFullName(user.user_metadata?.full_name ?? '');
      }
    } catch {
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  /* ---------------------------------------------------------------- */
  /*  Navigation helpers                                               */
  /* ---------------------------------------------------------------- */

  const goToStep = (idx: number) => {
    setDirection(idx > currentStep ? 1 : -1);
    setCurrentStep(idx);
  };

  const goNext = () => {
    if (currentStep < STEPS.length - 1) {
      setDirection(1);
      setCurrentStep((s) => s + 1);
    }
  };

  const goBack = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep((s) => s - 1);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Validation                                                       */
  /* ---------------------------------------------------------------- */

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 0: {
        if (!fullName.trim()) {
          toast.error('Full name is required');
          return false;
        }
        if (!email.trim()) {
          toast.error('Email is required');
          return false;
        }
        return true;
      }
      case 1:
        // Links are optional
        if (linkedinUrl.trim() && !linkedinUrl.trim().startsWith('http')) {
          toast.error('Please enter a valid LinkedIn URL (starting with http)');
          return false;
        }
        if (portfolioUrl.trim() && !portfolioUrl.trim().startsWith('http')) {
          toast.error('Please enter a valid portfolio URL (starting with http)');
          return false;
        }
        return true;
      case 2:
        // Experience and education are optional
        return true;
      case 3:
        if (skills.length === 0) {
          toast.error('Please add at least one skill');
          return false;
        }
        return true;
      case 4:
        if (desiredJobTitles.length === 0) {
          toast.error('Please add at least one desired job title');
          return false;
        }
        return true;
      case 5:
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      goNext();
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Experience helpers                                               */
  /* ---------------------------------------------------------------- */

  const addExperience = () =>
    setExperienceList([...experienceList, { ...blankExperience }]);

  const updateExperience = (
    index: number,
    field: keyof WorkExperience,
    value: string | boolean | string[] | null
  ) => {
    const updated = [...experienceList];
    (updated[index] as unknown as Record<string, unknown>)[field] = value;
    if (field === 'is_current' && value === true) {
      updated[index].end_date = null;
    }
    setExperienceList(updated);
  };

  const removeExperience = (index: number) => {
    if (experienceList.length > 1) {
      setExperienceList(experienceList.filter((_, i) => i !== index));
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Education helpers                                                */
  /* ---------------------------------------------------------------- */

  const addEducation = () =>
    setEducationList([...educationList, { ...blankEducation }]);

  const updateEducation = (
    index: number,
    field: keyof Education,
    value: string | null
  ) => {
    const updated = [...educationList];
    (updated[index] as unknown as Record<string, unknown>)[field] = value;
    setEducationList(updated);
  };

  const removeEducation = (index: number) => {
    if (educationList.length > 1) {
      setEducationList(educationList.filter((_, i) => i !== index));
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Certification helpers                                            */
  /* ---------------------------------------------------------------- */

  const addCertification = () =>
    setCertifications([...certifications, { ...blankCertification }]);

  const updateCertification = (
    index: number,
    field: keyof Certification,
    value: string
  ) => {
    const updated = [...certifications];
    (updated[index] as unknown as Record<string, unknown>)[field] = value;
    setCertifications(updated);
  };

  const removeCertification = (index: number) => {
    setCertifications(certifications.filter((_, i) => i !== index));
  };

  /* ---------------------------------------------------------------- */
  /*  Avatar upload handler                                            */
  /* ---------------------------------------------------------------- */

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB');
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const uploadAvatar = async (userId: string): Promise<string | null> => {
    if (!avatarFile) return avatarUrl;

    const ext = avatarFile.name.split('.').pop();
    const filePath = `avatars/${userId}.${ext}`;

    const { error } = await supabase.storage
      .from('avatars')
      .upload(filePath, avatarFile, { upsert: true });

    if (error) {
      console.error('Avatar upload error:', error);
      return avatarUrl;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(filePath);

    return publicUrl;
  };

  /* ---------------------------------------------------------------- */
  /*  Submit handler                                                   */
  /* ---------------------------------------------------------------- */

  const handleSubmit = async () => {
    // Validate all steps before submitting
    for (let i = 0; i < STEPS.length; i++) {
      if (!validateStep(i)) {
        goToStep(i);
        return;
      }
    }

    setSubmitting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error('Not authenticated');

      // Upload avatar if a new one was selected
      const finalAvatarUrl = await uploadAvatar(user.id);

      // Filter out empty entries
      const filteredExperience = experienceList.filter(
        (e) => e.company.trim() || e.title.trim()
      );
      const filteredEducation = educationList.filter(
        (e) => e.institution.trim() || e.degree.trim()
      );
      const filteredCerts = certifications.filter(
        (c) => c.name.trim() || c.issuer.trim()
      );

      // Build location string
      const locationString = [city.trim(), country.trim()]
        .filter(Boolean)
        .join(', ') || null;

      const payload = {
        id: user.id,
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        location: locationString,
        avatar_url: finalAvatarUrl,
        linkedin_url: linkedinUrl.trim() || null,
        portfolio_url: portfolioUrl.trim() || null,
        skills,
        education: filteredEducation,
        work_experience: filteredExperience,
        certifications: filteredCerts,
        desired_job_titles: desiredJobTitles,
        preferred_countries: preferredCountries,
        work_preference: workPreference,
        salary_min: salaryMin ? parseInt(salaryMin, 10) : null,
        salary_max: salaryMax ? parseInt(salaryMax, 10) : null,
        salary_currency: salaryCurrency,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' });

      if (error) throw error;

      toast.success('Profile completed! Redirecting to dashboard...');
      setTimeout(() => router.push('/dashboard'), 1200);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to save profile';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Computed                                                         */
  /* ---------------------------------------------------------------- */

  const progress = ((currentStep + 1) / STEPS.length) * 100;
  const isLastStep = currentStep === STEPS.length - 1;

  /* ================================================================ */
  /*  RENDER: Loading State                                            */
  /* ================================================================ */

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950">
        <FloatingBackground />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 flex flex-col items-center gap-4"
        >
          <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Loading your profile...
          </p>
        </motion.div>
      </div>
    );
  }

  /* ================================================================ */
  /*  RENDER: Main Wizard                                              */
  /* ================================================================ */

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950">
      <FloatingBackground />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        {/* ============================================================ */}
        {/*  Header                                                       */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2.5">
            <div className="gradient-primary flex h-10 w-10 items-center justify-center rounded-xl shadow-lg">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              JobApplier
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="gradient-text">Complete Your Profile</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Let&apos;s set up your profile so we can find the perfect jobs for
            you
          </p>
        </motion.div>

        {/* ============================================================ */}
        {/*  Progress Bar                                                  */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-6"
        >
          <div className="h-2 overflow-hidden rounded-full bg-gray-200/60 dark:bg-white/5">
            <motion.div
              className="h-full rounded-full gradient-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>

        {/* ============================================================ */}
        {/*  Step Indicators (numbered circles)                            */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            {STEPS.map((step, idx) => {
              const isActive = idx === currentStep;
              const isCompleted = idx < currentStep;

              return (
                <div key={step.id} className="flex flex-1 items-center">
                  {/* Circle */}
                  <button
                    onClick={() => {
                      // Only allow navigating to completed or current steps
                      if (idx <= currentStep) goToStep(idx);
                    }}
                    className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full
                      text-sm font-semibold transition-all duration-300
                      ${
                        isCompleted
                          ? 'gradient-primary text-white shadow-lg shadow-primary-500/25 cursor-pointer'
                          : isActive
                            ? 'border-2 border-primary-500 bg-primary-50 text-primary-600 shadow-md dark:border-primary-400 dark:bg-primary-500/10 dark:text-primary-300'
                            : 'border border-gray-300 bg-white/60 text-gray-400 dark:border-white/15 dark:bg-white/5 dark:text-gray-500'
                      }`}
                  >
                    {isCompleted ? (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 300,
                          damping: 20,
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </motion.div>
                    ) : (
                      <span>{idx + 1}</span>
                    )}

                    {/* Tooltip on hover */}
                    <span
                      className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2
                        whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[10px] font-medium
                        text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100
                        dark:bg-gray-100 dark:text-gray-900"
                    >
                      {step.title}
                    </span>
                  </button>

                  {/* Connecting line between circles */}
                  {idx < STEPS.length - 1 && (
                    <div className="mx-1 h-0.5 flex-1 rounded-full bg-gray-200 dark:bg-white/10 sm:mx-2">
                      <motion.div
                        className="h-full rounded-full gradient-primary"
                        initial={{ width: '0%' }}
                        animate={{
                          width: isCompleted ? '100%' : '0%',
                        }}
                        transition={{ duration: 0.4, ease: 'easeInOut' }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* ============================================================ */}
        {/*  Step Content Card                                             */}
        {/* ============================================================ */}
        <div className="flex-1">
          <div className="glass-card overflow-hidden rounded-2xl p-6 sm:p-8">
            {/* Step header */}
            <motion.div
              key={`header-${currentStep}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6"
            >
              <div className="flex items-center gap-3">
                {(() => {
                  const StepIcon = STEPS[currentStep].icon;
                  return (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 dark:bg-primary-500/15">
                      <StepIcon className="h-4.5 w-4.5 text-primary-600 dark:text-primary-400" />
                    </div>
                  );
                })()}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {STEPS[currentStep].title}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {STEPS[currentStep].description}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Animated step content */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentStep}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
              >
                {/* ================================================== */}
                {/*  STEP 1: Personal Info                               */}
                {/* ================================================== */}
                {currentStep === 0 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-6"
                  >
                    {/* Avatar upload */}
                    <motion.div
                      variants={fadeUp}
                      custom={0}
                      className="flex flex-col items-center gap-3"
                    >
                      <div className="relative">
                        <div
                          className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full
                            border-2 border-dashed border-gray-300 bg-gray-100/50
                            dark:border-white/20 dark:bg-white/5"
                        >
                          {avatarPreview ? (
                            <img
                              src={avatarPreview}
                              alt="Avatar preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center
                            rounded-full border-2 border-white bg-primary-500 text-white shadow-md
                            transition-transform hover:scale-110 dark:border-gray-900"
                        >
                          <Camera className="h-3.5 w-3.5" />
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarSelect}
                          className="hidden"
                        />
                      </div>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Click to upload a profile photo (max 5MB)
                      </p>
                    </motion.div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <StepField
                        label="Full Name"
                        required
                        icon={User}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Doe"
                        custom={1}
                      />
                      <StepField
                        label="Email"
                        required
                        icon={Mail}
                        type="email"
                        value={email}
                        disabled
                        custom={2}
                      />
                      <StepField
                        label="Phone Number"
                        icon={Phone}
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        custom={3}
                      />
                      <div className="sm:col-span-1 grid grid-cols-2 gap-3">
                        <StepField
                          label="City"
                          icon={MapPin}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="San Francisco"
                          custom={4}
                        />
                        <StepField
                          label="Country"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder="United States"
                          custom={5}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ================================================== */}
                {/*  STEP 2: Online Presence                             */}
                {/* ================================================== */}
                {currentStep === 1 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-5"
                  >
                    <StepField
                      label="LinkedIn URL"
                      icon={Linkedin}
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/yourprofile"
                      custom={0}
                    />
                    <StepField
                      label="Portfolio / GitHub URL"
                      icon={Globe}
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="https://github.com/yourhandle"
                      custom={1}
                    />
                    <motion.div
                      variants={fadeUp}
                      custom={2}
                      className="rounded-xl border border-dashed border-primary-300/40
                        bg-primary-50/30 p-4 dark:border-primary-500/20 dark:bg-primary-500/5"
                    >
                      <p className="text-sm text-primary-700 dark:text-primary-300">
                        <Sparkles className="mr-1.5 inline-block h-4 w-4" />
                        These links help us tailor your applications and
                        auto-fill forms. Both fields are optional.
                      </p>
                    </motion.div>
                  </motion.div>
                )}

                {/* ================================================== */}
                {/*  STEP 3: Experience & Education                       */}
                {/* ================================================== */}
                {currentStep === 2 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-8"
                  >
                    {/* -- Work Experience -- */}
                    <div className="space-y-4">
                      <motion.h3
                        variants={fadeUp}
                        custom={0}
                        className="flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-gray-200"
                      >
                        <Briefcase className="h-4 w-4 text-primary-500" />
                        Work Experience
                      </motion.h3>

                      {experienceList.map((exp, idx) => (
                        <motion.div
                          key={idx}
                          variants={fadeUp}
                          custom={idx + 1}
                          className="relative rounded-xl border border-gray-200/60 bg-white/40
                            p-5 dark:border-white/5 dark:bg-white/[0.02]"
                        >
                          {experienceList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeExperience(idx)}
                              className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-400
                                transition-colors hover:bg-red-50 hover:text-red-500
                                dark:hover:bg-red-500/10 dark:hover:text-red-400"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            Experience {idx + 1}
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <StepField
                              label="Company"
                              icon={Building2}
                              value={exp.company}
                              onChange={(e) =>
                                updateExperience(idx, 'company', e.target.value)
                              }
                              placeholder="Google"
                              custom={0}
                            />
                            <StepField
                              label="Job Title"
                              value={exp.title}
                              onChange={(e) =>
                                updateExperience(idx, 'title', e.target.value)
                              }
                              placeholder="Senior Software Engineer"
                              custom={1}
                            />
                            <StepField
                              label="Location"
                              icon={MapPin}
                              value={exp.location}
                              onChange={(e) =>
                                updateExperience(
                                  idx,
                                  'location',
                                  e.target.value
                                )
                              }
                              placeholder="Mountain View, CA"
                              custom={2}
                            />
                            <div className="grid grid-cols-2 gap-3">
                              <StepField
                                label="Start Date"
                                icon={Calendar}
                                type="month"
                                value={exp.start_date}
                                onChange={(e) =>
                                  updateExperience(
                                    idx,
                                    'start_date',
                                    e.target.value
                                  )
                                }
                                custom={3}
                              />
                              {!exp.is_current && (
                                <StepField
                                  label="End Date"
                                  icon={Calendar}
                                  type="month"
                                  value={exp.end_date ?? ''}
                                  onChange={(e) =>
                                    updateExperience(
                                      idx,
                                      'end_date',
                                      e.target.value || null
                                    )
                                  }
                                  custom={4}
                                />
                              )}
                            </div>
                            <motion.div
                              variants={fadeUp}
                              custom={5}
                              className="flex items-center gap-2"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateExperience(
                                    idx,
                                    'is_current',
                                    !exp.is_current
                                  )
                                }
                                className={`relative h-5 w-9 rounded-full transition-colors ${
                                  exp.is_current
                                    ? 'bg-primary-500'
                                    : 'bg-gray-300 dark:bg-gray-600'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm
                                    transition-transform ${
                                      exp.is_current
                                        ? 'left-[18px]'
                                        : 'left-0.5'
                                    }`}
                                />
                              </button>
                              <span className="text-sm text-gray-600 dark:text-gray-300">
                                Currently working here
                              </span>
                            </motion.div>
                            <div className="sm:col-span-2">
                              <StepTextArea
                                label="Description"
                                value={exp.description}
                                onChange={(e) =>
                                  updateExperience(
                                    idx,
                                    'description',
                                    e.target.value
                                  )
                                }
                                placeholder="Describe your responsibilities and achievements..."
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <StepField
                                label="Achievements (comma separated)"
                                value={exp.achievements.join(', ')}
                                onChange={(e) =>
                                  updateExperience(
                                    idx,
                                    'achievements',
                                    e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean)
                                  )
                                }
                                placeholder="Led team of 5, Reduced latency by 40%, Shipped v2.0"
                                custom={6}
                              />
                            </div>
                          </div>
                        </motion.div>
                      ))}

                      <motion.button
                        variants={fadeUp}
                        custom={experienceList.length + 1}
                        type="button"
                        onClick={addExperience}
                        className="inline-flex items-center gap-2 rounded-xl border border-dashed
                          border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-500
                          transition-all hover:border-primary-400 hover:text-primary-600
                          dark:border-white/10 dark:text-gray-400 dark:hover:border-primary-400
                          dark:hover:text-primary-300"
                      >
                        <Plus className="h-4 w-4" />
                        Add Another Experience
                      </motion.button>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-200/50 dark:border-white/5" />

                    {/* -- Education -- */}
                    <div className="space-y-4">
                      <motion.h3
                        variants={fadeUp}
                        custom={0}
                        className="flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-gray-200"
                      >
                        <GraduationCap className="h-4 w-4 text-primary-500" />
                        Education
                      </motion.h3>

                      {educationList.map((edu, idx) => (
                        <motion.div
                          key={idx}
                          variants={fadeUp}
                          custom={idx + 1}
                          className="relative rounded-xl border border-gray-200/60 bg-white/40
                            p-5 dark:border-white/5 dark:bg-white/[0.02]"
                        >
                          {educationList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeEducation(idx)}
                              className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-400
                                transition-colors hover:bg-red-50 hover:text-red-500
                                dark:hover:bg-red-500/10 dark:hover:text-red-400"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            Education {idx + 1}
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <StepField
                              label="Institution"
                              icon={Building2}
                              value={edu.institution}
                              onChange={(e) =>
                                updateEducation(
                                  idx,
                                  'institution',
                                  e.target.value
                                )
                              }
                              placeholder="MIT"
                              custom={0}
                            />
                            <StepField
                              label="Degree"
                              value={edu.degree}
                              onChange={(e) =>
                                updateEducation(idx, 'degree', e.target.value)
                              }
                              placeholder="Bachelor of Science"
                              custom={1}
                            />
                            <StepField
                              label="Field of Study"
                              value={edu.field}
                              onChange={(e) =>
                                updateEducation(idx, 'field', e.target.value)
                              }
                              placeholder="Computer Science"
                              custom={2}
                            />
                            <StepField
                              label="GPA (optional)"
                              value={edu.gpa ?? ''}
                              onChange={(e) =>
                                updateEducation(
                                  idx,
                                  'gpa' as keyof Education,
                                  e.target.value || null
                                )
                              }
                              placeholder="3.8"
                              custom={3}
                            />
                            <StepField
                              label="Start Date"
                              icon={Calendar}
                              type="month"
                              value={edu.start_date}
                              onChange={(e) =>
                                updateEducation(
                                  idx,
                                  'start_date',
                                  e.target.value
                                )
                              }
                              custom={4}
                            />
                            <StepField
                              label="End Date"
                              icon={Calendar}
                              type="month"
                              value={edu.end_date ?? ''}
                              onChange={(e) =>
                                updateEducation(
                                  idx,
                                  'end_date',
                                  e.target.value || null
                                )
                              }
                              custom={5}
                            />
                          </div>
                        </motion.div>
                      ))}

                      <motion.button
                        variants={fadeUp}
                        custom={educationList.length + 1}
                        type="button"
                        onClick={addEducation}
                        className="inline-flex items-center gap-2 rounded-xl border border-dashed
                          border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-500
                          transition-all hover:border-primary-400 hover:text-primary-600
                          dark:border-white/10 dark:text-gray-400 dark:hover:border-primary-400
                          dark:hover:text-primary-300"
                      >
                        <Plus className="h-4 w-4" />
                        Add Another Education
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ================================================== */}
                {/*  STEP 4: Skills & Certifications                     */}
                {/* ================================================== */}
                {currentStep === 3 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-8"
                  >
                    {/* -- Skills -- */}
                    <div className="space-y-3">
                      <TagInput
                        label="Skills"
                        required
                        tags={skills}
                        setTags={setSkills}
                        placeholder="Type a skill and press Enter (e.g. React, Python, AWS)"
                        icon={Tag}
                      />
                      {skills.length > 0 && (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xs text-gray-400 dark:text-gray-500"
                        >
                          {skills.length} skill
                          {skills.length !== 1 ? 's' : ''} added
                        </motion.p>
                      )}
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-200/50 dark:border-white/5" />

                    {/* -- Certifications -- */}
                    <div className="space-y-4">
                      <motion.h3
                        variants={fadeUp}
                        custom={0}
                        className="flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-gray-200"
                      >
                        <Award className="h-4 w-4 text-primary-500" />
                        Certifications
                      </motion.h3>

                      {certifications.length === 0 && (
                        <motion.p
                          variants={fadeUp}
                          custom={1}
                          className="text-sm text-gray-400 dark:text-gray-500"
                        >
                          No certifications added yet. Click below to add one.
                        </motion.p>
                      )}

                      {certifications.map((cert, idx) => (
                        <motion.div
                          key={idx}
                          variants={fadeUp}
                          custom={idx + 1}
                          className="relative rounded-xl border border-gray-200/60 bg-white/40
                            p-5 dark:border-white/5 dark:bg-white/[0.02]"
                        >
                          <button
                            type="button"
                            onClick={() => removeCertification(idx)}
                            className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-400
                              transition-colors hover:bg-red-50 hover:text-red-500
                              dark:hover:bg-red-500/10 dark:hover:text-red-400"
                          >
                            <X className="h-4 w-4" />
                          </button>
                          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            Certification {idx + 1}
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <StepField
                              label="Certification Name"
                              value={cert.name}
                              onChange={(e) =>
                                updateCertification(
                                  idx,
                                  'name',
                                  e.target.value
                                )
                              }
                              placeholder="AWS Solutions Architect"
                              custom={0}
                            />
                            <StepField
                              label="Issuing Organization"
                              icon={Building2}
                              value={cert.issuer}
                              onChange={(e) =>
                                updateCertification(
                                  idx,
                                  'issuer',
                                  e.target.value
                                )
                              }
                              placeholder="Amazon Web Services"
                              custom={1}
                            />
                            <StepField
                              label="Date Obtained"
                              icon={Calendar}
                              type="month"
                              value={cert.date}
                              onChange={(e) =>
                                updateCertification(
                                  idx,
                                  'date',
                                  e.target.value
                                )
                              }
                              custom={2}
                            />
                            <StepField
                              label="Credential URL (optional)"
                              icon={Link2}
                              type="url"
                              value={cert.url ?? ''}
                              onChange={(e) =>
                                updateCertification(
                                  idx,
                                  'url',
                                  e.target.value
                                )
                              }
                              placeholder="https://credential.net/..."
                              custom={3}
                            />
                          </div>
                        </motion.div>
                      ))}

                      <motion.button
                        variants={fadeUp}
                        custom={certifications.length + 2}
                        type="button"
                        onClick={addCertification}
                        className="inline-flex items-center gap-2 rounded-xl border border-dashed
                          border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-500
                          transition-all hover:border-primary-400 hover:text-primary-600
                          dark:border-white/10 dark:text-gray-400 dark:hover:border-primary-400
                          dark:hover:text-primary-300"
                      >
                        <Plus className="h-4 w-4" />
                        Add Certification
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ================================================== */}
                {/*  STEP 5: Job Preferences                             */}
                {/* ================================================== */}
                {currentStep === 4 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-6"
                  >
                    <TagInput
                      label="Desired Job Titles"
                      required
                      tags={desiredJobTitles}
                      setTags={setDesiredJobTitles}
                      placeholder="e.g. Software Engineer, Frontend Developer"
                      icon={Briefcase}
                    />

                    <TagInput
                      label="Preferred Countries"
                      tags={preferredCountries}
                      setTags={setPreferredCountries}
                      placeholder="e.g. United States, Canada, Germany"
                      icon={Globe}
                    />

                    {/* Work Preference Radio */}
                    <motion.div
                      variants={fadeUp}
                      custom={2}
                      className="space-y-2"
                    >
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Work Preference
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {(
                          ['remote', 'onsite', 'hybrid'] as WorkPreference[]
                        ).map((pref) => (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => setWorkPreference(pref)}
                            className={`rounded-xl border px-4 py-3.5 text-sm font-medium capitalize
                              transition-all text-center
                              ${
                                workPreference === pref
                                  ? 'border-primary-400 bg-primary-50 text-primary-700 shadow-sm ring-1 ring-primary-400/30 dark:border-primary-500 dark:bg-primary-500/10 dark:text-primary-300'
                                  : 'border-gray-200 bg-white/50 text-gray-500 hover:border-gray-300 dark:border-white/10 dark:bg-white/5 dark:text-gray-400 dark:hover:border-white/20'
                              }`}
                          >
                            {pref === 'remote' && (
                              <MapPin className="mx-auto mb-1.5 h-4 w-4" />
                            )}
                            {pref === 'onsite' && (
                              <Building2 className="mx-auto mb-1.5 h-4 w-4" />
                            )}
                            {pref === 'hybrid' && (
                              <Briefcase className="mx-auto mb-1.5 h-4 w-4" />
                            )}
                            {pref}
                          </button>
                        ))}
                      </div>
                    </motion.div>

                    {/* Salary Range */}
                    <motion.div
                      variants={fadeUp}
                      custom={3}
                      className="space-y-2"
                    >
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Salary Expectation (Annual)
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="relative">
                          <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            type="number"
                            value={salaryMin}
                            onChange={(e) => setSalaryMin(e.target.value)}
                            placeholder="Min"
                            className="w-full rounded-xl border border-gray-200 bg-white/60 py-2.5 pl-10 pr-4
                              text-sm backdrop-blur-sm transition-all placeholder:text-gray-400
                              focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/30
                              dark:border-white/10 dark:bg-white/5 dark:text-gray-100
                              dark:placeholder:text-gray-500 dark:focus:border-primary-400
                              dark:focus:ring-primary-400/20"
                          />
                        </div>
                        <div className="relative">
                          <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            type="number"
                            value={salaryMax}
                            onChange={(e) => setSalaryMax(e.target.value)}
                            placeholder="Max"
                            className="w-full rounded-xl border border-gray-200 bg-white/60 py-2.5 pl-10 pr-4
                              text-sm backdrop-blur-sm transition-all placeholder:text-gray-400
                              focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/30
                              dark:border-white/10 dark:bg-white/5 dark:text-gray-100
                              dark:placeholder:text-gray-500 dark:focus:border-primary-400
                              dark:focus:ring-primary-400/20"
                          />
                        </div>
                        <select
                          value={salaryCurrency}
                          onChange={(e) => setSalaryCurrency(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white/60 px-4 py-2.5
                            text-sm backdrop-blur-sm transition-all
                            focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/30
                            dark:border-white/10 dark:bg-white/5 dark:text-gray-100
                            dark:focus:border-primary-400 dark:focus:ring-primary-400/20"
                        >
                          {CURRENCY_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {/* ================================================== */}
                {/*  STEP 6: Review & Submit                             */}
                {/* ================================================== */}
                {currentStep === 5 && (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    className="space-y-6"
                  >
                    {/* Personal Info Review */}
                    <ReviewSection
                      title="Personal Info"
                      icon={User}
                      onEdit={() => goToStep(0)}
                    >
                      <ReviewRow label="Full Name" value={fullName} />
                      <ReviewRow label="Email" value={email} />
                      <ReviewRow label="Phone" value={phone || 'Not provided'} />
                      <ReviewRow
                        label="Location"
                        value={
                          [city, country].filter(Boolean).join(', ') ||
                          'Not provided'
                        }
                      />
                      {avatarPreview && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 w-24">
                            Avatar
                          </span>
                          <img
                            src={avatarPreview}
                            alt="Avatar"
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        </div>
                      )}
                    </ReviewSection>

                    {/* Online Presence Review */}
                    <ReviewSection
                      title="Online Presence"
                      icon={Globe}
                      onEdit={() => goToStep(1)}
                    >
                      <ReviewRow
                        label="LinkedIn"
                        value={linkedinUrl || 'Not provided'}
                        isLink={!!linkedinUrl}
                      />
                      <ReviewRow
                        label="Portfolio"
                        value={portfolioUrl || 'Not provided'}
                        isLink={!!portfolioUrl}
                      />
                    </ReviewSection>

                    {/* Experience Review */}
                    <ReviewSection
                      title="Work Experience"
                      icon={Briefcase}
                      onEdit={() => goToStep(2)}
                    >
                      {experienceList.filter(
                        (e) => e.company.trim() || e.title.trim()
                      ).length > 0 ? (
                        experienceList
                          .filter((e) => e.company.trim() || e.title.trim())
                          .map((exp, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-white/30 p-3 dark:bg-white/[0.02]"
                            >
                              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                {exp.title || 'Untitled'} at{' '}
                                {exp.company || 'Unknown'}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {exp.location && `${exp.location} | `}
                                {exp.start_date && exp.start_date}
                                {exp.start_date &&
                                  (exp.is_current
                                    ? ' - Present'
                                    : exp.end_date
                                      ? ` - ${exp.end_date}`
                                      : '')}
                              </p>
                            </div>
                          ))
                      ) : (
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                          No experience added
                        </p>
                      )}
                    </ReviewSection>

                    {/* Education Review */}
                    <ReviewSection
                      title="Education"
                      icon={GraduationCap}
                      onEdit={() => goToStep(2)}
                    >
                      {educationList.filter(
                        (e) => e.institution.trim() || e.degree.trim()
                      ).length > 0 ? (
                        educationList
                          .filter(
                            (e) => e.institution.trim() || e.degree.trim()
                          )
                          .map((edu, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-white/30 p-3 dark:bg-white/[0.02]"
                            >
                              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                {edu.degree || 'Unknown degree'}
                                {edu.field ? ` in ${edu.field}` : ''}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {edu.institution || 'Unknown institution'}
                                {edu.gpa ? ` | GPA: ${edu.gpa}` : ''}
                              </p>
                            </div>
                          ))
                      ) : (
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                          No education added
                        </p>
                      )}
                    </ReviewSection>

                    {/* Skills Review */}
                    <ReviewSection
                      title="Skills"
                      icon={Sparkles}
                      onEdit={() => goToStep(3)}
                    >
                      {skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {skills.map((skill) => (
                            <Badge
                              key={skill}
                              variant="purple"
                              size="sm"
                            >
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                          No skills added
                        </p>
                      )}
                    </ReviewSection>

                    {/* Certifications Review */}
                    {certifications.filter(
                      (c) => c.name.trim() || c.issuer.trim()
                    ).length > 0 && (
                      <ReviewSection
                        title="Certifications"
                        icon={Award}
                        onEdit={() => goToStep(3)}
                      >
                        {certifications
                          .filter((c) => c.name.trim() || c.issuer.trim())
                          .map((cert, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-white/30 p-3 dark:bg-white/[0.02]"
                            >
                              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                {cert.name || 'Unnamed'}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {cert.issuer}
                                {cert.date ? ` | ${cert.date}` : ''}
                              </p>
                            </div>
                          ))}
                      </ReviewSection>
                    )}

                    {/* Preferences Review */}
                    <ReviewSection
                      title="Job Preferences"
                      icon={ClipboardCheck}
                      onEdit={() => goToStep(4)}
                    >
                      <ReviewRow
                        label="Job Titles"
                        value={
                          desiredJobTitles.length > 0
                            ? desiredJobTitles.join(', ')
                            : 'Not specified'
                        }
                      />
                      <ReviewRow
                        label="Countries"
                        value={
                          preferredCountries.length > 0
                            ? preferredCountries.join(', ')
                            : 'Not specified'
                        }
                      />
                      <ReviewRow
                        label="Work Type"
                        value={
                          workPreference.charAt(0).toUpperCase() +
                          workPreference.slice(1)
                        }
                      />
                      <ReviewRow
                        label="Salary"
                        value={
                          salaryMin || salaryMax
                            ? `${salaryCurrency} ${salaryMin || '?'} - ${salaryMax || '?'}`
                            : 'Not specified'
                        }
                      />
                    </ReviewSection>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* ======================================================== */}
            {/*  Navigation Buttons                                        */}
            {/* ======================================================== */}
            <div className="mt-8 flex items-center justify-between border-t border-gray-200/50 pt-6 dark:border-white/5">
              <Button
                variant="ghost"
                size="md"
                onClick={goBack}
                disabled={currentStep === 0}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
                className={currentStep === 0 ? 'opacity-0 pointer-events-none' : ''}
              >
                Back
              </Button>

              {!isLastStep ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleNext}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSubmit}
                  loading={submitting}
                  leftIcon={
                    !submitting ? <Check className="h-4 w-4" /> : undefined
                  }
                >
                  {submitting ? 'Saving...' : 'Complete Profile'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/*  Step Counter Footer                                           */}
        {/* ============================================================ */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500"
        >
          Step {currentStep + 1} of {STEPS.length}
        </motion.p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Review Step Sub-components                                         */
/* ------------------------------------------------------------------ */

function ReviewSection({
  title,
  icon: Icon,
  onEdit,
  children,
}: {
  title: string;
  icon: React.ElementType;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      variants={fadeUp}
      className="rounded-xl border border-gray-200/60 bg-white/30 p-4
        dark:border-white/5 dark:bg-white/[0.02]"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary-500" />
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium
            text-primary-600 transition-colors hover:bg-primary-50
            dark:text-primary-400 dark:hover:bg-primary-500/10"
        >
          <Pencil className="h-3 w-3" />
          Edit
        </button>
      </div>
      <div className="space-y-2">{children}</div>
    </motion.div>
  );
}

function ReviewRow({
  label,
  value,
  isLink,
}: {
  label: string;
  value: string;
  isLink?: boolean;
}) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="w-24 shrink-0 text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
      </span>
      {isLink && value.startsWith('http') ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-sm text-primary-600 hover:underline
            dark:text-primary-400 truncate"
        >
          {value}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      ) : (
        <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
          {value}
        </span>
      )}
    </div>
  );
}
