'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Sparkles,
  Layout,
  Download,
  Save,
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Target,
  CheckCircle2,
  AlertTriangle,
  X,
  FileDown,
  Upload,
  User,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Globe,
  Briefcase,
  GraduationCap,
  Award,
  Brain,
  Star,
  Clock,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type {
  Resume,
  ResumeContent,
  WorkExperience,
  Education,
  Certification,
} from '@/types';
import {
  TEMPLATES,
  type TemplateName,
} from './templates';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const EMPTY_PERSONAL = {
  name: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  portfolio: '',
};

const EMPTY_EXPERIENCE: WorkExperience = {
  company: '',
  title: '',
  location: '',
  start_date: '',
  end_date: null,
  is_current: false,
  description: '',
  achievements: [],
};

const EMPTY_EDUCATION: Education = {
  institution: '',
  degree: '',
  field: '',
  start_date: '',
  end_date: null,
};

const EMPTY_CERTIFICATION: Certification = {
  name: '',
  issuer: '',
  date: '',
};

const EMPTY_CONTENT: ResumeContent = {
  personal: { ...EMPTY_PERSONAL },
  summary: '',
  experience: [],
  education: [],
  skills: [],
  certifications: [],
};

const EDITOR_TABS = ['Content', 'AI Generate', 'Templates'] as const;
type EditorTab = (typeof EDITOR_TABS)[number];

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.2 },
};

/* ------------------------------------------------------------------ */
/*  Collapsible Section                                                */
/* ------------------------------------------------------------------ */

function CollapsibleSection({
  title,
  icon: Icon,
  defaultOpen = true,
  children,
  badge,
}: {
  title: string;
  icon: React.ElementType;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: string | number;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50/50 dark:bg-white/[0.02] hover:bg-gray-100/50 dark:hover:bg-white/[0.04] transition-colors text-left"
      >
        <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex-1">
          {title}
        </span>
        {badge !== undefined && (
          <Badge variant="info" size="sm">
            {badge}
          </Badge>
        )}
        {open ? (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-400" />
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 py-4 space-y-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  ATS Score Ring                                                     */
/* ------------------------------------------------------------------ */

function ATSScoreRing({ score }: { score: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 80 ? 'text-green-500' : score >= 60 ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="88" height="88" className="-rotate-90">
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          strokeWidth="6"
          className="stroke-gray-200 dark:stroke-white/10"
        />
        <motion.circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className={cn('stroke-current', color)}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          strokeDasharray={circumference}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('text-lg font-bold', color)}>{score}</span>
        <span className="text-[10px] text-gray-500 dark:text-gray-400">ATS</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tag Input                                                          */
/* ------------------------------------------------------------------ */

function TagInput({
  tags,
  onChange,
  placeholder = 'Type and press Enter...',
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState('');

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const value = input.trim();
      if (value && !tags.includes(value)) {
        onChange([...tags, value]);
      }
      setInput('');
    } else if (e.key === 'Backspace' && input === '' && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  }

  function removeTag(index: number) {
    onChange(tags.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/5 backdrop-blur-xl min-h-[42px]">
      {tags.map((tag, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-xs font-medium"
        >
          {tag}
          <button
            type="button"
            onClick={() => removeTag(i)}
            className="hover:text-red-500 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={tags.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
      />
    </div>
  );
}

/* ================================================================== */
/*  Main Page Component                                                */
/* ================================================================== */

export default function ResumeBuilderPage() {
  const supabase = createClient();
  const profile = useAppStore((s) => s.profile);

  /* ── Core state ─────────────────────────────────────────────────── */
  const [content, setContent] = useState<ResumeContent>({ ...EMPTY_CONTENT });
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateName>('professional');
  const [activeTab, setActiveTab] = useState<EditorTab>('Content');
  const [resumeTitle, setResumeTitle] = useState('Untitled Resume');
  const [isBase, setIsBase] = useState(false);

  /* ── Saved resumes ──────────────────────────────────────────────── */
  const [savedResumes, setSavedResumes] = useState<Resume[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [loadingResumes, setLoadingResumes] = useState(true);

  /* ── Save/export state ──────────────────────────────────────────── */
  const [saving, setSaving] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);

  /* ── AI state ───────────────────────────────────────────────────── */
  const [aiJobDescription, setAiJobDescription] = useState('');
  const [generating, setGenerating] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [atsScore, setAtsScore] = useState<{
    score: number;
    feedback: string[];
    missingKeywords: string[];
    suggestions: string[];
  } | null>(null);

  /* ── Refs ────────────────────────────────────────────────────────── */
  const previewRef = useRef<HTMLDivElement>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Memoized template component ────────────────────────────────── */
  const TemplateComponent = useMemo(
    () => TEMPLATES[selectedTemplate].component,
    [selectedTemplate]
  );

  /* ---------------------------------------------------------------- */
  /*  Fetch saved resumes                                              */
  /* ---------------------------------------------------------------- */

  const fetchResumes = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (data) {
        setSavedResumes(data as Resume[]);
      }
    } catch (err) {
      console.error('Failed to fetch resumes:', err);
    } finally {
      setLoadingResumes(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  /* ---------------------------------------------------------------- */
  /*  Load a saved resume into the editor                              */
  /* ---------------------------------------------------------------- */

  function loadResume(resume: Resume) {
    const c = resume.content as unknown as ResumeContent;
    setContent(c);
    setResumeTitle(resume.title || 'Untitled Resume');
    setSelectedTemplate((resume.template as TemplateName) || 'professional');
    setIsBase(resume.is_base);
    setActiveResumeId(resume.id);
    setAtsScore(resume.ats_score != null ? { score: resume.ats_score, feedback: [], missingKeywords: [], suggestions: [] } : null);
    toast.success('Resume loaded');
  }

  /* ---------------------------------------------------------------- */
  /*  Import from profile                                              */
  /* ---------------------------------------------------------------- */

  function importFromProfile() {
    if (!profile) {
      toast.error('Profile not found');
      return;
    }

    setContent({
      personal: {
        name: profile.full_name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        location: profile.location || '',
        linkedin: profile.linkedin_url || '',
        portfolio: profile.portfolio_url || '',
      },
      summary: '',
      experience: (profile.work_experience || []).map((exp) => ({
        company: exp.company || '',
        title: exp.title || '',
        location: exp.location || '',
        start_date: exp.start_date || '',
        end_date: exp.end_date || null,
        is_current: exp.is_current || false,
        description: exp.description || '',
        achievements: exp.achievements || [],
      })),
      education: (profile.education || []).map((edu) => ({
        institution: edu.institution || '',
        degree: edu.degree || '',
        field: edu.field || '',
        start_date: edu.start_date || '',
        end_date: edu.end_date || null,
      })),
      skills: profile.skills || [],
      certifications: (profile.certifications || []).map((c) => ({
        name: c.name || '',
        issuer: c.issuer || '',
        date: c.date || '',
      })),
    });
    toast.success('Imported data from your profile');
  }

  /* ---------------------------------------------------------------- */
  /*  Content update helpers                                           */
  /* ---------------------------------------------------------------- */

  function updatePersonal(field: keyof ResumeContent['personal'], value: string) {
    setContent((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  }

  function updateExperience(index: number, updates: Partial<WorkExperience>) {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.map((exp, i) =>
        i === index ? { ...exp, ...updates } : exp
      ),
    }));
  }

  function addExperience() {
    setContent((prev) => ({
      ...prev,
      experience: [...prev.experience, { ...EMPTY_EXPERIENCE }],
    }));
  }

  function removeExperience(index: number) {
    setContent((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  }

  function updateEducation(index: number, updates: Partial<Education>) {
    setContent((prev) => ({
      ...prev,
      education: prev.education.map((edu, i) =>
        i === index ? { ...edu, ...updates } : edu
      ),
    }));
  }

  function addEducation() {
    setContent((prev) => ({
      ...prev,
      education: [...prev.education, { ...EMPTY_EDUCATION }],
    }));
  }

  function removeEducation(index: number) {
    setContent((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  }

  function updateCertification(index: number, updates: Partial<Certification>) {
    setContent((prev) => ({
      ...prev,
      certifications: prev.certifications.map((cert, i) =>
        i === index ? { ...cert, ...updates } : cert
      ),
    }));
  }

  function addCertification() {
    setContent((prev) => ({
      ...prev,
      certifications: [...prev.certifications, { ...EMPTY_CERTIFICATION }],
    }));
  }

  function removeCertification(index: number) {
    setContent((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index),
    }));
  }

  /* ---------------------------------------------------------------- */
  /*  Auto-save (debounced)                                            */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!activeResumeId) return;

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);

    autoSaveTimer.current = setTimeout(async () => {
      setAutoSaveStatus('saving');
      try {
        await supabase
          .from('resumes')
          .update({
            content: content as unknown as Record<string, unknown>,
            template: selectedTemplate,
            title: resumeTitle,
            is_base: isBase,
            updated_at: new Date().toISOString(),
          })
          .eq('id', activeResumeId);
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus('idle'), 2000);
      } catch {
        setAutoSaveStatus('idle');
      }
    }, 3000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, selectedTemplate, resumeTitle, isBase]);

  /* ---------------------------------------------------------------- */
  /*  Save                                                             */
  /* ---------------------------------------------------------------- */

  async function handleSave() {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const payload = {
        user_id: user.id,
        title: resumeTitle,
        content: content as unknown as Record<string, unknown>,
        template: selectedTemplate,
        is_base: isBase,
        ats_score: atsScore?.score ?? null,
        updated_at: new Date().toISOString(),
      };

      if (activeResumeId) {
        await supabase.from('resumes').update(payload).eq('id', activeResumeId);
      } else {
        const { data } = await supabase
          .from('resumes')
          .insert(payload)
          .select()
          .single();
        if (data) setActiveResumeId(data.id);
      }

      await fetchResumes();
      toast.success('Resume saved');
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Failed to save resume');
    } finally {
      setSaving(false);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  AI Generate                                                      */
  /* ---------------------------------------------------------------- */

  async function handleAIGenerate() {
    setGenerating(true);
    try {
      const res = await fetch('/api/resume/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobDescription: aiJobDescription || undefined,
        }),
      });

      if (!res.ok) throw new Error('Generation failed');

      const generated = await res.json();

      setContent((prev) => ({
        ...prev,
        summary: generated.summary || prev.summary,
        skills: generated.skills || prev.skills,
        experience: (generated.experience || []).map(
          (exp: { title: string; company: string; startDate: string; endDate?: string; bullets: string[] }) => ({
            company: exp.company || '',
            title: exp.title || '',
            location: '',
            start_date: exp.startDate || '',
            end_date: exp.endDate || null,
            is_current: false,
            description: '',
            achievements: exp.bullets || [],
          })
        ),
        education: (generated.education || []).map(
          (edu: { degree: string; institution: string; graduationDate?: string }) => ({
            institution: edu.institution || '',
            degree: edu.degree || '',
            field: '',
            start_date: edu.graduationDate || '',
            end_date: null,
          })
        ),
      }));

      setActiveTab('Content');
      toast.success('Resume generated with AI');
    } catch (err) {
      console.error('AI generation error:', err);
      toast.error('Failed to generate resume');
    } finally {
      setGenerating(false);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Score Resume                                                     */
  /* ---------------------------------------------------------------- */

  async function handleScoreResume() {
    if (!aiJobDescription.trim()) {
      toast.error('Please enter a job description in the AI Generate tab to score against');
      return;
    }

    setScoring(true);
    try {
      const resumeText = JSON.stringify(content);
      const res = await fetch('/api/resume/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeContent: resumeText,
          jobDescription: aiJobDescription,
        }),
      });

      if (!res.ok) throw new Error('Scoring failed');

      const scoreData = await res.json();
      setAtsScore(scoreData);
      toast.success(`ATS Score: ${scoreData.score}/100`);
    } catch (err) {
      console.error('Score error:', err);
      toast.error('Failed to score resume');
    } finally {
      setScoring(false);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Export PDF                                                        */
  /* ---------------------------------------------------------------- */

  async function handleExportPDF() {
    setExporting('pdf');
    try {
      const jsPDF = (await import('jspdf')).default;
      const pdf = new jsPDF('p', 'mm', 'a4');

      const { personal, summary, experience, education: edu, skills: sk, certifications: certs } = content;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 20;
      const usable = pageWidth - margin * 2;
      let y = 20;
      const lineHeight = 5;

      const addText = (text: string, x: number, maxWidth: number, opts?: { bold?: boolean; size?: number; color?: [number, number, number] }) => {
        pdf.setFontSize(opts?.size ?? 10);
        pdf.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
        if (opts?.color) pdf.setTextColor(...opts.color);
        else pdf.setTextColor(50, 50, 50);
        const lines = pdf.splitTextToSize(text, maxWidth);
        pdf.text(lines, x, y);
        y += lines.length * lineHeight + 1;
      };

      const addSection = (title: string) => {
        if (y > 260) { pdf.addPage(); y = 20; }
        y += 3;
        pdf.setDrawColor(79, 70, 229);
        pdf.setLineWidth(0.5);
        pdf.line(margin, y, margin + usable, y);
        y += 5;
        addText(title.toUpperCase(), margin, usable, { bold: true, size: 11, color: [79, 70, 229] });
        y += 1;
      };

      // Name
      addText(personal.name || 'Your Name', margin, usable, { bold: true, size: 20, color: [30, 30, 30] });
      y += 1;

      // Contact line
      const contactParts = [personal.email, personal.phone, personal.location, personal.linkedin].filter(Boolean);
      if (contactParts.length > 0) {
        addText(contactParts.join('  |  '), margin, usable, { size: 9, color: [100, 100, 100] });
      }
      y += 2;

      // Summary
      if (summary) {
        addSection('Professional Summary');
        addText(summary, margin, usable);
      }

      // Experience
      if (experience.length > 0) {
        addSection('Work Experience');
        experience.forEach((exp) => {
          if (y > 250) { pdf.addPage(); y = 20; }
          addText(`${exp.title} at ${exp.company}`, margin, usable, { bold: true, size: 10 });
          const dates = `${exp.start_date}${exp.end_date ? ' - ' + exp.end_date : ' - Present'}`;
          addText(`${exp.location ? exp.location + '  |  ' : ''}${dates}`, margin, usable, { size: 9, color: [100, 100, 100] });
          if (exp.description) addText(exp.description, margin, usable);
          if (exp.achievements?.length) {
            exp.achievements.forEach((a) => {
              if (y > 260) { pdf.addPage(); y = 20; }
              addText(`•  ${a}`, margin + 4, usable - 4);
            });
          }
          y += 2;
        });
      }

      // Education
      if (edu.length > 0) {
        addSection('Education');
        edu.forEach((e) => {
          if (y > 260) { pdf.addPage(); y = 20; }
          addText(`${e.degree}${e.field ? ' in ' + e.field : ''}`, margin, usable, { bold: true, size: 10 });
          addText(`${e.institution}${e.end_date ? '  |  ' + e.end_date : ''}`, margin, usable, { size: 9, color: [100, 100, 100] });
          y += 2;
        });
      }

      // Skills
      if (sk.length > 0) {
        addSection('Skills');
        addText(sk.join('  •  '), margin, usable);
      }

      // Certifications
      if (certs.length > 0) {
        addSection('Certifications');
        certs.forEach((c) => {
          addText(`${c.name} - ${c.issuer}${c.date ? ' (' + c.date + ')' : ''}`, margin, usable);
        });
      }

      pdf.save(`${resumeTitle || 'resume'}.pdf`);
      toast.success('ATS-optimized PDF downloaded');
    } catch (err) {
      console.error('PDF export error:', err);
      toast.error('Failed to export PDF');
    } finally {
      setExporting(null);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Export DOCX                                                       */
  /* ---------------------------------------------------------------- */

  async function handleExportDOCX() {
    setExporting('docx');
    try {
      const docx = await import('docx');
      const { saveAs } = await import('file-saver');

      const { personal, summary, experience, education: edu, skills: sk, certifications: certs } = content;

      const children: InstanceType<typeof docx.Paragraph>[] = [];

      // Title
      children.push(
        new docx.Paragraph({
          children: [
            new docx.TextRun({
              text: personal.name || 'Your Name',
              bold: true,
              size: 32,
              font: 'Calibri',
            }),
          ],
          spacing: { after: 100 },
        })
      );

      // Contact info
      const contactParts = [personal.email, personal.phone, personal.location, personal.linkedin, personal.portfolio].filter(Boolean);
      if (contactParts.length > 0) {
        children.push(
          new docx.Paragraph({
            children: [
              new docx.TextRun({
                text: contactParts.join('  |  '),
                size: 18,
                color: '666666',
                font: 'Calibri',
              }),
            ],
            spacing: { after: 200 },
          })
        );
      }

      // Summary
      if (summary) {
        children.push(
          new docx.Paragraph({
            children: [new docx.TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 22, font: 'Calibri' })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 1, color: '999999' } },
          }),
          new docx.Paragraph({
            children: [new docx.TextRun({ text: summary, size: 20, font: 'Calibri' })],
            spacing: { after: 200 },
          })
        );
      }

      // Experience
      if (experience.length > 0) {
        children.push(
          new docx.Paragraph({
            children: [new docx.TextRun({ text: 'WORK EXPERIENCE', bold: true, size: 22, font: 'Calibri' })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 1, color: '999999' } },
          })
        );
        for (const exp of experience) {
          children.push(
            new docx.Paragraph({
              children: [
                new docx.TextRun({ text: `${exp.title}`, bold: true, size: 20, font: 'Calibri' }),
                new docx.TextRun({ text: ` at ${exp.company}`, size: 20, font: 'Calibri' }),
              ],
              spacing: { before: 120 },
            }),
            new docx.Paragraph({
              children: [
                new docx.TextRun({
                  text: `${exp.start_date}${exp.is_current ? ' - Present' : exp.end_date ? ` - ${exp.end_date}` : ''}${exp.location ? ` | ${exp.location}` : ''}`,
                  size: 18,
                  color: '888888',
                  font: 'Calibri',
                }),
              ],
            })
          );
          if (exp.description) {
            children.push(
              new docx.Paragraph({
                children: [new docx.TextRun({ text: exp.description, size: 20, font: 'Calibri' })],
                spacing: { before: 60 },
              })
            );
          }
          for (const bullet of exp.achievements || []) {
            children.push(
              new docx.Paragraph({
                children: [new docx.TextRun({ text: bullet, size: 20, font: 'Calibri' })],
                bullet: { level: 0 },
              })
            );
          }
        }
      }

      // Education
      if (edu.length > 0) {
        children.push(
          new docx.Paragraph({
            children: [new docx.TextRun({ text: 'EDUCATION', bold: true, size: 22, font: 'Calibri' })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 1, color: '999999' } },
          })
        );
        for (const e of edu) {
          children.push(
            new docx.Paragraph({
              children: [
                new docx.TextRun({ text: `${e.degree}${e.field ? ` in ${e.field}` : ''}`, bold: true, size: 20, font: 'Calibri' }),
                new docx.TextRun({ text: ` - ${e.institution}`, size: 20, font: 'Calibri' }),
              ],
              spacing: { before: 80 },
            })
          );
        }
      }

      // Skills
      if (sk.length > 0) {
        children.push(
          new docx.Paragraph({
            children: [new docx.TextRun({ text: 'SKILLS', bold: true, size: 22, font: 'Calibri' })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 1, color: '999999' } },
          }),
          new docx.Paragraph({
            children: [new docx.TextRun({ text: sk.join(', '), size: 20, font: 'Calibri' })],
          })
        );
      }

      // Certifications
      if (certs.length > 0) {
        children.push(
          new docx.Paragraph({
            children: [new docx.TextRun({ text: 'CERTIFICATIONS', bold: true, size: 22, font: 'Calibri' })],
            spacing: { before: 200, after: 100 },
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 1, color: '999999' } },
          })
        );
        for (const c of certs) {
          children.push(
            new docx.Paragraph({
              children: [
                new docx.TextRun({ text: c.name, bold: true, size: 20, font: 'Calibri' }),
                new docx.TextRun({ text: ` - ${c.issuer}${c.date ? ` (${c.date})` : ''}`, size: 20, font: 'Calibri' }),
              ],
              bullet: { level: 0 },
            })
          );
        }
      }

      const doc = new docx.Document({
        sections: [{ properties: {}, children }],
      });

      const blob = await docx.Packer.toBlob(doc);
      saveAs(blob, `${resumeTitle || 'resume'}.docx`);
      toast.success('DOCX downloaded');
    } catch (err) {
      console.error('DOCX export error:', err);
      toast.error('Failed to export DOCX');
    } finally {
      setExporting(null);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  New Resume                                                       */
  /* ---------------------------------------------------------------- */

  function handleNewResume() {
    setContent({ ...EMPTY_CONTENT, personal: { ...EMPTY_PERSONAL } });
    setResumeTitle('Untitled Resume');
    setActiveResumeId(null);
    setIsBase(false);
    setAtsScore(null);
    setSelectedTemplate('professional');
  }

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */

  return (
    <motion.div {...fadeIn} className="space-y-6">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Resume Builder
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Build, customize, and export ATS-optimized resumes
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Auto-save indicator */}
          <AnimatePresence mode="wait">
            {autoSaveStatus !== 'idle' && (
              <motion.span
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-1.5 text-xs text-gray-400"
              >
                {autoSaveStatus === 'saving' && (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Saving...
                  </>
                )}
                {autoSaveStatus === 'saved' && (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                    Saved
                  </>
                )}
              </motion.span>
            )}
          </AnimatePresence>

          <Button
            variant="outline"
            size="sm"
            onClick={handleNewResume}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            New
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            loading={saving}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save
          </Button>
        </div>
      </div>

      {/* ── Saved Resumes Bar ───────────────────────────────────────── */}
      {loadingResumes ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} shape="rect" width="200px" height="56px" />
          ))}
        </div>
      ) : savedResumes.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {savedResumes.map((resume) => (
            <motion.button
              key={resume.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => loadResume(resume)}
              className={cn(
                'flex-shrink-0 px-4 py-3 rounded-xl border text-left transition-all min-w-[180px]',
                activeResumeId === resume.id
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10'
                  : 'border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/5 hover:border-gray-300 dark:hover:border-white/20'
              )}
            >
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {resume.title || 'Untitled'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                {resume.is_base && (
                  <Badge variant="purple" size="sm">
                    Base
                  </Badge>
                )}
                {resume.ats_score != null && (
                  <Badge
                    variant={resume.ats_score >= 80 ? 'success' : resume.ats_score >= 60 ? 'warning' : 'danger'}
                    size="sm"
                  >
                    ATS {resume.ats_score}
                  </Badge>
                )}
                <span className="text-[10px] text-gray-400">
                  {new Date(resume.updated_at).toLocaleDateString()}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      ) : null}

      {/* ── Title + Base toggle ─────────────────────────────────────── */}
      <Card variant="glass" className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={resumeTitle}
            onChange={(e) => setResumeTitle(e.target.value)}
            placeholder="Resume Title"
            className="flex-1 text-lg font-semibold bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder-gray-400"
          />
          <button
            type="button"
            onClick={() => setIsBase(!isBase)}
            className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            {isBase ? (
              <ToggleRight className="w-5 h-5 text-primary-500" />
            ) : (
              <ToggleLeft className="w-5 h-5" />
            )}
            Base Resume
          </button>
        </div>
      </Card>

      {/* ── Split Pane: Editor + Preview ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ============================================================ */}
        {/*  LEFT PANEL: Editor                                          */}
        {/* ============================================================ */}
        <Card variant="glass" className="overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b border-gray-200 dark:border-white/10">
            {EDITOR_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'flex-1 px-4 py-3 text-sm font-medium transition-colors relative',
                  activeTab === tab
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                )}
              >
                <span className="flex items-center justify-center gap-1.5">
                  {tab === 'Content' && <FileText className="w-4 h-4" />}
                  {tab === 'AI Generate' && <Sparkles className="w-4 h-4" />}
                  {tab === 'Templates' && <Layout className="w-4 h-4" />}
                  {tab}
                </span>
                {activeTab === tab && (
                  <motion.div
                    layoutId="editor-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="p-4 max-h-[calc(100vh-320px)] overflow-y-auto">
            <AnimatePresence mode="wait">
              {/* ──────────────────────────────────────────────────────── */}
              {/*  Content Tab                                            */}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'Content' && (
                <motion.div key="content" {...fadeIn} className="space-y-4">
                  {/* Import from profile */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={importFromProfile}
                    leftIcon={<Upload className="w-4 h-4" />}
                    className="w-full"
                  >
                    Import from Profile
                  </Button>

                  {/* Personal Info */}
                  <CollapsibleSection title="Personal Information" icon={User}>
                    <Input
                      label="Full Name"
                      placeholder="John Doe"
                      value={content.personal.name}
                      onChange={(e) => updatePersonal('name', e.target.value)}
                      leftIcon={<User className="w-4 h-4" />}
                    />
                    <Input
                      label="Email"
                      type="email"
                      placeholder="john@example.com"
                      value={content.personal.email}
                      onChange={(e) => updatePersonal('email', e.target.value)}
                      leftIcon={<Mail className="w-4 h-4" />}
                    />
                    <Input
                      label="Phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={content.personal.phone}
                      onChange={(e) => updatePersonal('phone', e.target.value)}
                      leftIcon={<Phone className="w-4 h-4" />}
                    />
                    <Input
                      label="Location"
                      placeholder="City, State"
                      value={content.personal.location}
                      onChange={(e) => updatePersonal('location', e.target.value)}
                      leftIcon={<MapPin className="w-4 h-4" />}
                    />
                    <Input
                      label="LinkedIn"
                      placeholder="linkedin.com/in/johndoe"
                      value={content.personal.linkedin}
                      onChange={(e) => updatePersonal('linkedin', e.target.value)}
                      leftIcon={<Linkedin className="w-4 h-4" />}
                    />
                    <Input
                      label="Portfolio"
                      placeholder="johndoe.com"
                      value={content.personal.portfolio}
                      onChange={(e) => updatePersonal('portfolio', e.target.value)}
                      leftIcon={<Globe className="w-4 h-4" />}
                    />
                  </CollapsibleSection>

                  {/* Summary */}
                  <CollapsibleSection title="Professional Summary" icon={FileText}>
                    <textarea
                      rows={4}
                      placeholder="A brief professional summary highlighting your expertise..."
                      value={content.summary}
                      onChange={(e) =>
                        setContent((prev) => ({ ...prev, summary: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-xl text-sm text-gray-900 dark:text-white bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 resize-none transition-all duration-200"
                    />
                  </CollapsibleSection>

                  {/* Work Experience */}
                  <CollapsibleSection
                    title="Work Experience"
                    icon={Briefcase}
                    badge={content.experience.length}
                  >
                    {content.experience.map((exp, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg border border-gray-100 dark:border-white/5 space-y-2 relative group"
                      >
                        <button
                          type="button"
                          onClick={() => removeExperience(i)}
                          className="absolute top-2 right-2 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Job Title"
                            value={exp.title}
                            onChange={(e) =>
                              updateExperience(i, { title: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Company"
                            value={exp.company}
                            onChange={(e) =>
                              updateExperience(i, { company: e.target.value })
                            }
                          />
                        </div>
                        <Input
                          placeholder="Location"
                          value={exp.location}
                          onChange={(e) =>
                            updateExperience(i, { location: e.target.value })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Start Date"
                            value={exp.start_date}
                            onChange={(e) =>
                              updateExperience(i, { start_date: e.target.value })
                            }
                          />
                          <Input
                            placeholder="End Date"
                            value={exp.end_date || ''}
                            onChange={(e) =>
                              updateExperience(i, { end_date: e.target.value || null })
                            }
                            disabled={exp.is_current}
                          />
                        </div>
                        <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={exp.is_current}
                            onChange={(e) =>
                              updateExperience(i, {
                                is_current: e.target.checked,
                                end_date: e.target.checked ? null : exp.end_date,
                              })
                            }
                            className="rounded border-gray-300 text-primary-500 focus:ring-primary-500"
                          />
                          Currently working here
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Description"
                          value={exp.description}
                          onChange={(e) =>
                            updateExperience(i, { description: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg text-sm text-gray-900 dark:text-white bg-white/70 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 resize-none"
                        />
                        {/* Achievements */}
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Achievements / Bullets
                          </p>
                          {(exp.achievements || []).map((ach, j) => (
                            <div key={j} className="flex gap-1.5 items-start">
                              <span className="text-gray-400 mt-2.5 text-xs">-</span>
                              <input
                                type="text"
                                value={ach}
                                onChange={(e) => {
                                  const updated = [...(exp.achievements || [])];
                                  updated[j] = e.target.value;
                                  updateExperience(i, { achievements: updated });
                                }}
                                className="flex-1 px-2 py-1.5 rounded-lg text-sm bg-transparent border border-gray-100 dark:border-white/5 focus:outline-none focus:ring-1 focus:ring-primary-500 text-gray-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = (exp.achievements || []).filter(
                                    (_, k) => k !== j
                                  );
                                  updateExperience(i, { achievements: updated });
                                }}
                                className="p-1 text-gray-400 hover:text-red-500 transition-colors mt-1"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateExperience(i, {
                                achievements: [...(exp.achievements || []), ''],
                              })
                            }
                            className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 mt-1"
                          >
                            <Plus className="w-3 h-3" /> Add bullet
                          </button>
                        </div>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={addExperience}
                      leftIcon={<Plus className="w-4 h-4" />}
                      className="w-full"
                    >
                      Add Experience
                    </Button>
                  </CollapsibleSection>

                  {/* Education */}
                  <CollapsibleSection
                    title="Education"
                    icon={GraduationCap}
                    badge={content.education.length}
                  >
                    {content.education.map((edu, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg border border-gray-100 dark:border-white/5 space-y-2 relative group"
                      >
                        <button
                          type="button"
                          onClick={() => removeEducation(i)}
                          className="absolute top-2 right-2 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Input
                          placeholder="Institution"
                          value={edu.institution}
                          onChange={(e) =>
                            updateEducation(i, { institution: e.target.value })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Degree"
                            value={edu.degree}
                            onChange={(e) =>
                              updateEducation(i, { degree: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Field of Study"
                            value={edu.field}
                            onChange={(e) =>
                              updateEducation(i, { field: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Start Date"
                            value={edu.start_date}
                            onChange={(e) =>
                              updateEducation(i, { start_date: e.target.value })
                            }
                          />
                          <Input
                            placeholder="End Date"
                            value={edu.end_date || ''}
                            onChange={(e) =>
                              updateEducation(i, {
                                end_date: e.target.value || null,
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={addEducation}
                      leftIcon={<Plus className="w-4 h-4" />}
                      className="w-full"
                    >
                      Add Education
                    </Button>
                  </CollapsibleSection>

                  {/* Skills */}
                  <CollapsibleSection
                    title="Skills"
                    icon={Brain}
                    badge={content.skills.length}
                  >
                    <TagInput
                      tags={content.skills}
                      onChange={(skills) =>
                        setContent((prev) => ({ ...prev, skills }))
                      }
                      placeholder="Type a skill and press Enter..."
                    />
                  </CollapsibleSection>

                  {/* Certifications */}
                  <CollapsibleSection
                    title="Certifications"
                    icon={Award}
                    badge={content.certifications.length}
                  >
                    {content.certifications.map((cert, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg border border-gray-100 dark:border-white/5 space-y-2 relative group"
                      >
                        <button
                          type="button"
                          onClick={() => removeCertification(i)}
                          className="absolute top-2 right-2 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Input
                          placeholder="Certification Name"
                          value={cert.name}
                          onChange={(e) =>
                            updateCertification(i, { name: e.target.value })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Issuer"
                            value={cert.issuer}
                            onChange={(e) =>
                              updateCertification(i, { issuer: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Date"
                            value={cert.date}
                            onChange={(e) =>
                              updateCertification(i, { date: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={addCertification}
                      leftIcon={<Plus className="w-4 h-4" />}
                      className="w-full"
                    >
                      Add Certification
                    </Button>
                  </CollapsibleSection>
                </motion.div>
              )}

              {/* ──────────────────────────────────────────────────────── */}
              {/*  AI Generate Tab                                        */}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'AI Generate' && (
                <motion.div key="ai" {...fadeIn} className="space-y-5">
                  <div className="text-center py-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3">
                      <Sparkles className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      AI Resume Generator
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
                      Generate an ATS-optimized resume from your profile. Optionally paste a
                      job description to tailor it.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      Job Description (optional)
                    </label>
                    <textarea
                      rows={8}
                      placeholder="Paste a job description here to tailor your resume..."
                      value={aiJobDescription}
                      onChange={(e) => setAiJobDescription(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-sm text-gray-900 dark:text-white bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 resize-none transition-all duration-200"
                    />
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleAIGenerate}
                    loading={generating}
                    leftIcon={<Sparkles className="w-5 h-5" />}
                    className="w-full"
                  >
                    {generating ? 'Generating...' : 'Generate ATS-Optimized Resume'}
                  </Button>

                  {generating && (
                    <div className="text-center py-4 space-y-3">
                      <div className="flex justify-center">
                        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Our AI is crafting your resume. This may take a moment...
                      </p>
                    </div>
                  )}

                  <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                    <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                      The AI uses your profile data to generate tailored content.
                      Make sure your profile is up to date for best results.
                    </p>
                  </div>
                </motion.div>
              )}

              {/* ──────────────────────────────────────────────────────── */}
              {/*  Templates Tab                                          */}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'Templates' && (
                <motion.div key="templates" {...fadeIn} className="space-y-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Choose a template for your resume. The preview will update
                    instantly.
                  </p>
                  <div className="grid gap-4">
                    {(Object.entries(TEMPLATES) as [TemplateName, typeof TEMPLATES[TemplateName]][]).map(
                      ([key, tmpl]) => (
                        <motion.button
                          key={key}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => setSelectedTemplate(key)}
                          className={cn(
                            'w-full rounded-xl border-2 overflow-hidden text-left transition-all',
                            selectedTemplate === key
                              ? 'border-primary-500 ring-2 ring-primary-500/20'
                              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                          )}
                        >
                          {/* Template thumbnail preview */}
                          <div className="relative h-40 bg-white overflow-hidden">
                            <div className="transform scale-[0.28] origin-top-left w-[356%]">
                              <tmpl.component content={content.personal.name ? content : {
                                ...EMPTY_CONTENT,
                                personal: { ...EMPTY_PERSONAL, name: 'John Doe', email: 'john@example.com', phone: '(555) 123-4567', location: 'New York, NY', linkedin: 'linkedin.com/in/johndoe', portfolio: 'johndoe.com' },
                                summary: 'Results-driven software engineer with 5+ years of experience building scalable web applications. Expert in React, Node.js, and cloud technologies.',
                                experience: [{ company: 'Tech Corp', title: 'Senior Software Engineer', location: 'New York, NY', start_date: 'Jan 2020', end_date: null, is_current: true, description: '', achievements: ['Led development of microservices architecture', 'Improved API response times by 40%'] }],
                                education: [{ institution: 'MIT', degree: 'B.S.', field: 'Computer Science', start_date: '2014', end_date: '2018' }],
                                skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'Python'],
                                certifications: [{ name: 'AWS Solutions Architect', issuer: 'Amazon', date: '2023' }],
                              }} />
                            </div>
                            {selectedTemplate === key && (
                              <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                                <CheckCircle2 className="w-4 h-4 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="px-4 py-3 bg-gray-50 dark:bg-white/[0.02]">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {tmpl.label}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                              {tmpl.description}
                            </p>
                          </div>
                        </motion.button>
                      )
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>

        {/* ============================================================ */}
        {/*  RIGHT PANEL: Live Preview                                   */}
        {/* ============================================================ */}
        <div className="space-y-4">
          {/* Export bar + ATS score */}
          <Card variant="glass" className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPDF}
                loading={exporting === 'pdf'}
                leftIcon={<Download className="w-4 h-4" />}
              >
                PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportDOCX}
                loading={exporting === 'docx'}
                leftIcon={<FileDown className="w-4 h-4" />}
              >
                DOCX
              </Button>

              <div className="flex-1" />

              <Button
                variant="secondary"
                size="sm"
                onClick={handleScoreResume}
                loading={scoring}
                leftIcon={<Target className="w-4 h-4" />}
              >
                Score Resume
              </Button>

              {atsScore && <ATSScoreRing score={atsScore.score} />}
            </div>

            {/* ATS Feedback */}
            <AnimatePresence>
              {atsScore && (atsScore.feedback.length > 0 || atsScore.suggestions.length > 0 || atsScore.missingKeywords.length > 0) && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 space-y-3">
                    {atsScore.feedback.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-green-600 dark:text-green-400 flex items-center gap-1 mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
                        </p>
                        <ul className="space-y-0.5">
                          {atsScore.feedback.map((f, i) => (
                            <li key={i} className="text-xs text-gray-600 dark:text-gray-400 pl-5">
                              {f}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {atsScore.missingKeywords.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-yellow-600 dark:text-yellow-400 flex items-center gap-1 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Missing Keywords
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {atsScore.missingKeywords.map((kw, i) => (
                            <Badge key={i} variant="warning" size="sm">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {atsScore.suggestions.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 mb-1">
                          <Star className="w-3.5 h-3.5" /> Suggestions
                        </p>
                        <ul className="space-y-0.5">
                          {atsScore.suggestions.map((s, i) => (
                            <li key={i} className="text-xs text-gray-600 dark:text-gray-400 pl-5">
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          {/* Live Preview */}
          <Card variant="glass" className="overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 dark:border-white/10 flex items-center gap-2">
              <Eye className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Live Preview
              </span>
              <Badge variant="info" size="sm" className="ml-auto">
                {TEMPLATES[selectedTemplate].label}
              </Badge>
            </div>
            <div className="p-4 bg-gray-100 dark:bg-gray-900/50 max-h-[calc(100vh-440px)] overflow-y-auto">
              <div
                ref={previewRef}
                className="mx-auto shadow-xl rounded-sm overflow-hidden"
                style={{ maxWidth: '640px' }}
              >
                <TemplateComponent content={content} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
