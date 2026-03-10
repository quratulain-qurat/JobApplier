'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Sparkles,
  Download,
  Save,
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Target,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  X,
  FileDown,
  GraduationCap,
  Briefcase,
  Award,
  Brain,
  AlignLeft,
  Eye,
  Edit3,
  Copy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { Resume, Profile } from '@/lib/types';
import type { GeneratedResume, ATSScore } from '@/lib/openai';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ExperienceEntry {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

interface EducationEntry {
  degree: string;
  institution: string;
  graduationDate: string;
}

interface ResumeData {
  summary: string;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications: string[];
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const emptyResume: ResumeData = {
  summary: '',
  skills: [],
  experience: [],
  education: [],
  certifications: [],
};

function resumeDataToText(data: ResumeData, profile: Profile | null): string {
  const lines: string[] = [];
  if (profile?.full_name) lines.push(profile.full_name);
  if (profile?.email) lines.push(profile.email);
  if (profile?.phone) lines.push(profile.phone);
  if (profile?.location) lines.push(profile.location);
  lines.push('');
  if (data.summary) {
    lines.push('SUMMARY', data.summary, '');
  }
  if (data.skills.length) {
    lines.push('SKILLS', data.skills.join(', '), '');
  }
  if (data.experience.length) {
    lines.push('EXPERIENCE');
    data.experience.forEach((exp) => {
      lines.push(`${exp.title} at ${exp.company}`);
      lines.push(`${exp.startDate} - ${exp.endDate || 'Present'}`);
      exp.bullets.forEach((b) => lines.push(`  - ${b}`));
      lines.push('');
    });
  }
  if (data.education.length) {
    lines.push('EDUCATION');
    data.education.forEach((edu) => {
      lines.push(`${edu.degree} - ${edu.institution}`);
      if (edu.graduationDate) lines.push(edu.graduationDate);
      lines.push('');
    });
  }
  if (data.certifications.length) {
    lines.push('CERTIFICATIONS');
    data.certifications.forEach((c) => lines.push(`  - ${c}`));
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/*  Section collapse animation                                        */
/* ------------------------------------------------------------------ */

const sectionVariants = {
  open: { height: 'auto', opacity: 1, transition: { duration: 0.3, ease: 'easeOut' } },
  closed: { height: 0, opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } },
};

/* ------------------------------------------------------------------ */
/*  Score Ring Component                                               */
/* ------------------------------------------------------------------ */

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 80 ? 'text-green-500' : score >= 60 ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-gray-200 dark:text-white/10"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={color}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          strokeDasharray={circumference}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('text-2xl font-bold', color)}>{score}</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">/ 100</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page Component                                                */
/* ------------------------------------------------------------------ */

export default function ResumeBuilderPage() {
  const supabase = createClient();
  const { profile } = useAppStore();
  const previewRef = useRef<HTMLDivElement>(null);

  // Saved resumes list
  const [savedResumes, setSavedResumes] = useState<Resume[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [resumeTitle, setResumeTitle] = useState('Untitled Resume');

  // Editor data
  const [resumeData, setResumeData] = useState<ResumeData>({ ...emptyResume });
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');

  // Section collapse state
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    summary: true,
    skills: true,
    experience: true,
    education: true,
    certifications: true,
  });

  // Job description for AI
  const [jobDescription, setJobDescription] = useState('');
  const [showJobDesc, setShowJobDesc] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  // Score
  const [scoreResult, setScoreResult] = useState<ATSScore | null>(null);
  const [showScorePanel, setShowScorePanel] = useState(false);

  // Mobile view toggle
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');

  /* ---------------------------------------------------------------- */
  /*  Load saved resumes & profile data                               */
  /* ---------------------------------------------------------------- */

  const loadResumes = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (data) setSavedResumes(data as Resume[]);
  }, [supabase]);

  useEffect(() => {
    async function init() {
      setLoading(true);
      await loadResumes();

      // Pre-fill from profile if no resume loaded
      if (profile) {
        setResumeData({
          summary: '',
          skills: profile.skills || [],
          experience: (profile.work_experience || []).map((exp) => ({
            title: exp.title,
            company: exp.company,
            startDate: exp.start_date,
            endDate: exp.end_date || '',
            bullets: exp.description ? exp.description.split('\n').filter(Boolean) : [],
          })),
          education: (profile.education || []).map((edu) => ({
            degree: `${edu.degree}${edu.field ? ' in ' + edu.field : ''}`,
            institution: edu.institution,
            graduationDate: edu.end_date || '',
          })),
          certifications: (profile.certifications || []).map((c) => c.name),
        });
      }
      setLoading(false);
    }
    init();
  }, [profile, loadResumes]);

  /* ---------------------------------------------------------------- */
  /*  Load a specific saved resume                                     */
  /* ---------------------------------------------------------------- */

  const loadSavedResume = (resume: Resume) => {
    setActiveResumeId(resume.id);
    setResumeTitle(resume.title || 'Untitled Resume');
    const content = resume.content as unknown as ResumeData;
    if (content) {
      setResumeData({
        summary: content.summary || '',
        skills: content.skills || [],
        experience: (content.experience || []).map((exp: ExperienceEntry) => ({
          title: exp.title || '',
          company: exp.company || '',
          startDate: exp.startDate || '',
          endDate: exp.endDate || '',
          bullets: exp.bullets || [],
        })),
        education: (content.education || []).map((edu: EducationEntry) => ({
          degree: edu.degree || '',
          institution: edu.institution || '',
          graduationDate: edu.graduationDate || '',
        })),
        certifications: content.certifications || [],
      });
    }
    setScoreResult(null);
  };

  /* ---------------------------------------------------------------- */
  /*  Save resume                                                      */
  /* ---------------------------------------------------------------- */

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const payload = {
        user_id: user.id,
        title: resumeTitle,
        content: resumeData as unknown as Record<string, unknown>,
        ats_score: scoreResult?.score ?? null,
        updated_at: new Date().toISOString(),
      };

      if (activeResumeId) {
        const { error } = await supabase
          .from('resumes')
          .update(payload)
          .eq('id', activeResumeId);
        if (error) throw error;
        toast.success('Resume updated');
      } else {
        const { data, error } = await supabase
          .from('resumes')
          .insert({ ...payload, is_base: false })
          .select()
          .single();
        if (error) throw error;
        if (data) setActiveResumeId(data.id);
        toast.success('Resume saved');
      }
      await loadResumes();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save resume');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Generate with AI                                                 */
  /* ---------------------------------------------------------------- */

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/resume/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription: jobDescription || undefined }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Generation failed');
      }
      const generated: GeneratedResume = await res.json();
      setResumeData({
        summary: generated.summary || '',
        skills: generated.skills || [],
        experience: (generated.experience || []).map((exp) => ({
          title: exp.title,
          company: exp.company,
          startDate: exp.startDate,
          endDate: exp.endDate || '',
          bullets: exp.bullets || [],
        })),
        education: (generated.education || []).map((edu) => ({
          degree: edu.degree,
          institution: edu.institution,
          graduationDate: edu.graduationDate || '',
        })),
        certifications: resumeData.certifications,
      });
      toast.success('Resume generated with AI');
    } catch (err: unknown) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to generate resume');
    } finally {
      setGenerating(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Score resume                                                     */
  /* ---------------------------------------------------------------- */

  const handleScore = async () => {
    if (!jobDescription.trim()) {
      toast.error('Please enter a job description to score against');
      setShowJobDesc(true);
      return;
    }
    setScoring(true);
    try {
      const resumeContent = resumeDataToText(resumeData, profile);
      const res = await fetch('/api/resume/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeContent, jobDescription }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Scoring failed');
      }
      const result: ATSScore = await res.json();
      setScoreResult(result);
      setShowScorePanel(true);
      toast.success(`ATS Score: ${result.score}/100`);
    } catch (err: unknown) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to score resume');
    } finally {
      setScoring(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Export PDF                                                        */
  /* ---------------------------------------------------------------- */

  const handleExportPdf = async () => {
    if (!previewRef.current) return;
    setExportingPdf(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = pdfHeight;
      let position = 0;
      const pageHeight = pdf.internal.pageSize.getHeight();

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = -(pdfHeight - heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`${resumeTitle.replace(/\s+/g, '_')}.pdf`);
      toast.success('PDF downloaded');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Export DOCX                                                       */
  /* ---------------------------------------------------------------- */

  const handleExportDocx = async () => {
    setExportingDocx(true);
    try {
      const {
        Document,
        Packer,
        Paragraph,
        TextRun,
        HeadingLevel,
        AlignmentType,
        BorderStyle,
      } = await import('docx');
      const { saveAs } = await import('file-saver');

      const children: InstanceType<typeof Paragraph>[] = [];

      // Name header
      if (profile?.full_name) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: profile.full_name,
                bold: true,
                size: 32,
                font: 'Calibri',
              }),
            ],
          })
        );
      }

      // Contact line
      const contactParts: string[] = [];
      if (profile?.email) contactParts.push(profile.email);
      if (profile?.phone) contactParts.push(profile.phone);
      if (profile?.location) contactParts.push(profile.location);
      if (profile?.linkedin_url) contactParts.push(profile.linkedin_url);
      if (contactParts.length) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: contactParts.join('  |  '),
                size: 18,
                color: '666666',
                font: 'Calibri',
              }),
            ],
          })
        );
      }

      // Divider helper
      const addDivider = () => {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 100 },
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
            },
            children: [],
          })
        );
      };

      // Summary
      if (resumeData.summary) {
        addDivider();
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 24, font: 'Calibri', color: '333333' }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 200 },
            children: [new TextRun({ text: resumeData.summary, size: 20, font: 'Calibri' })],
          })
        );
      }

      // Skills
      if (resumeData.skills.length) {
        addDivider();
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'SKILLS', bold: true, size: 24, font: 'Calibri', color: '333333' }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 200 },
            children: [new TextRun({ text: resumeData.skills.join('  |  '), size: 20, font: 'Calibri' })],
          })
        );
      }

      // Experience
      if (resumeData.experience.length) {
        addDivider();
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'EXPERIENCE', bold: true, size: 24, font: 'Calibri', color: '333333' }),
            ],
          })
        );
        resumeData.experience.forEach((exp) => {
          children.push(
            new Paragraph({
              spacing: { before: 100 },
              children: [
                new TextRun({ text: exp.title, bold: true, size: 22, font: 'Calibri' }),
                new TextRun({ text: `  |  ${exp.company}`, size: 22, font: 'Calibri', color: '555555' }),
              ],
            })
          );
          children.push(
            new Paragraph({
              spacing: { after: 80 },
              children: [
                new TextRun({
                  text: `${exp.startDate} - ${exp.endDate || 'Present'}`,
                  size: 18,
                  italics: true,
                  color: '888888',
                  font: 'Calibri',
                }),
              ],
            })
          );
          exp.bullets.forEach((bullet) => {
            children.push(
              new Paragraph({
                bullet: { level: 0 },
                spacing: { after: 40 },
                children: [new TextRun({ text: bullet, size: 20, font: 'Calibri' })],
              })
            );
          });
        });
      }

      // Education
      if (resumeData.education.length) {
        addDivider();
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'EDUCATION', bold: true, size: 24, font: 'Calibri', color: '333333' }),
            ],
          })
        );
        resumeData.education.forEach((edu) => {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 40 },
              children: [
                new TextRun({ text: edu.degree, bold: true, size: 22, font: 'Calibri' }),
                new TextRun({ text: `  -  ${edu.institution}`, size: 22, font: 'Calibri', color: '555555' }),
              ],
            })
          );
          if (edu.graduationDate) {
            children.push(
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: edu.graduationDate, size: 18, italics: true, color: '888888', font: 'Calibri' }),
                ],
              })
            );
          }
        });
      }

      // Certifications
      if (resumeData.certifications.length) {
        addDivider();
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'CERTIFICATIONS', bold: true, size: 24, font: 'Calibri', color: '333333' }),
            ],
          })
        );
        resumeData.certifications.forEach((cert) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [new TextRun({ text: cert, size: 20, font: 'Calibri' })],
            })
          );
        });
      }

      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                margin: { top: 720, right: 720, bottom: 720, left: 720 },
              },
            },
            children,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, `${resumeTitle.replace(/\s+/g, '_')}.docx`);
      toast.success('DOCX downloaded');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export DOCX');
    } finally {
      setExportingDocx(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Editor helpers                                                   */
  /* ---------------------------------------------------------------- */

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateExperience = (index: number, field: keyof ExperienceEntry, value: string | string[]) => {
    setResumeData((prev) => {
      const experience = [...prev.experience];
      experience[index] = { ...experience[index], [field]: value };
      return { ...prev, experience };
    });
  };

  const addExperience = () => {
    setResumeData((prev) => ({
      ...prev,
      experience: [...prev.experience, { title: '', company: '', startDate: '', endDate: '', bullets: [''] }],
    }));
  };

  const removeExperience = (index: number) => {
    setResumeData((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const updateBullet = (expIndex: number, bulletIndex: number, value: string) => {
    setResumeData((prev) => {
      const experience = [...prev.experience];
      const bullets = [...experience[expIndex].bullets];
      bullets[bulletIndex] = value;
      experience[expIndex] = { ...experience[expIndex], bullets };
      return { ...prev, experience };
    });
  };

  const addBullet = (expIndex: number) => {
    setResumeData((prev) => {
      const experience = [...prev.experience];
      experience[expIndex] = {
        ...experience[expIndex],
        bullets: [...experience[expIndex].bullets, ''],
      };
      return { ...prev, experience };
    });
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    setResumeData((prev) => {
      const experience = [...prev.experience];
      experience[expIndex] = {
        ...experience[expIndex],
        bullets: experience[expIndex].bullets.filter((_, i) => i !== bulletIndex),
      };
      return { ...prev, experience };
    });
  };

  const updateEducation = (index: number, field: keyof EducationEntry, value: string) => {
    setResumeData((prev) => {
      const education = [...prev.education];
      education[index] = { ...education[index], [field]: value };
      return { ...prev, education };
    });
  };

  const addEducation = () => {
    setResumeData((prev) => ({
      ...prev,
      education: [...prev.education, { degree: '', institution: '', graduationDate: '' }],
    }));
  };

  const removeEducation = (index: number) => {
    setResumeData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (resumeData.skills.includes(trimmed)) {
      toast.error('Skill already added');
      return;
    }
    setResumeData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput('');
  };

  const removeSkill = (index: number) => {
    setResumeData((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  const addCertification = () => {
    const trimmed = certInput.trim();
    if (!trimmed) return;
    setResumeData((prev) => ({ ...prev, certifications: [...prev.certifications, trimmed] }));
    setCertInput('');
  };

  const removeCertification = (index: number) => {
    setResumeData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index),
    }));
  };

  const handleNewResume = () => {
    setActiveResumeId(null);
    setResumeTitle('Untitled Resume');
    setScoreResult(null);
    if (profile) {
      setResumeData({
        summary: '',
        skills: profile.skills || [],
        experience: (profile.work_experience || []).map((exp) => ({
          title: exp.title,
          company: exp.company,
          startDate: exp.start_date,
          endDate: exp.end_date || '',
          bullets: exp.description ? exp.description.split('\n').filter(Boolean) : [],
        })),
        education: (profile.education || []).map((edu) => ({
          degree: `${edu.degree}${edu.field ? ' in ' + edu.field : ''}`,
          institution: edu.institution,
          graduationDate: edu.end_date || '',
        })),
        certifications: (profile.certifications || []).map((c) => c.name),
      });
    } else {
      setResumeData({ ...emptyResume });
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Section header component                                        */
  /* ---------------------------------------------------------------- */

  const SectionHeader = ({
    id,
    icon: Icon,
    title,
    count,
  }: {
    id: string;
    icon: React.ElementType;
    title: string;
    count?: number;
  }) => (
    <button
      onClick={() => toggleSection(id)}
      className="w-full flex items-center justify-between py-3 px-1 group"
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-primary-500" />
        <span className="font-semibold text-sm text-gray-900 dark:text-white">{title}</span>
        {count !== undefined && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
            {count}
          </span>
        )}
      </div>
      {openSections[id] ? (
        <ChevronUp className="w-4 h-4 text-gray-400" />
      ) : (
        <ChevronDown className="w-4 h-4 text-gray-400" />
      )}
    </button>
  );

  /* ---------------------------------------------------------------- */
  /*  Loading state                                                    */
  /* ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <p className="text-gray-500 dark:text-gray-400">Loading resume builder...</p>
        </motion.div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col gap-4">
      {/* Top toolbar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-4"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Title */}
          <div className="flex-1 min-w-0 w-full sm:w-auto">
            <input
              type="text"
              value={resumeTitle}
              onChange={(e) => setResumeTitle(e.target.value)}
              className="text-lg font-semibold bg-transparent border-none outline-none text-gray-900 dark:text-white w-full placeholder-gray-400"
              placeholder="Resume title..."
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowJobDesc(!showJobDesc)}
              className={cn(
                'btn-ghost text-xs flex items-center gap-1.5',
                showJobDesc && 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
              )}
            >
              <Target className="w-3.5 h-3.5" />
              Job Description
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="btn-primary text-xs flex items-center gap-1.5"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {generating ? 'Generating...' : 'Generate with AI'}
            </button>
            <button
              onClick={handleScore}
              disabled={scoring}
              className="btn-ghost text-xs flex items-center gap-1.5 border border-gray-200 dark:border-white/10"
            >
              {scoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
              {scoring ? 'Scoring...' : 'Score Resume'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-ghost text-xs flex items-center gap-1.5 border border-gray-200 dark:border-white/10"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>

            {/* Mobile view toggle */}
            <div className="flex lg:hidden items-center border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
              <button
                onClick={() => setMobileView('editor')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-colors',
                  mobileView === 'editor'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                )}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMobileView('preview')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-colors',
                  mobileView === 'preview'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                )}
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Job Description input */}
        <AnimatePresence>
          {showJobDesc && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-white/10">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">
                  Target Job Description (for AI generation & scoring)
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description here to tailor your resume..."
                  rows={4}
                  className="input-field text-sm resize-none"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Main split pane */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">
        {/* LEFT PANEL - Editor */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className={cn(
            'lg:w-1/2 flex flex-col gap-4 min-h-0',
            mobileView !== 'editor' && 'hidden lg:flex'
          )}
        >
          {/* Saved Resumes List */}
          {savedResumes.length > 0 && (
            <div className="glass-card p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Saved Resumes
                </span>
                <button
                  onClick={handleNewResume}
                  className="text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  New
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {savedResumes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => loadSavedResume(r)}
                    className={cn(
                      'flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border',
                      r.id === activeResumeId
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white/50 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-primary-400'
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3 h-3" />
                      <span className="truncate max-w-[120px]">{r.title || 'Untitled'}</span>
                      {r.ats_score != null && (
                        <span className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-bold',
                          r.ats_score >= 80
                            ? 'bg-green-500/20 text-green-600 dark:text-green-400'
                            : r.ats_score >= 60
                              ? 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400'
                              : 'bg-red-500/20 text-red-600 dark:text-red-400'
                        )}>
                          {r.ats_score}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Editor sections */}
          <div className="glass-card flex-1 overflow-y-auto p-4 space-y-1">
            {/* Summary */}
            <div>
              <SectionHeader id="summary" icon={AlignLeft} title="Professional Summary" />
              <AnimatePresence>
                {openSections.summary && (
                  <motion.div variants={sectionVariants} initial="closed" animate="open" exit="closed" className="overflow-hidden">
                    <textarea
                      value={resumeData.summary}
                      onChange={(e) => setResumeData((prev) => ({ ...prev, summary: e.target.value }))}
                      placeholder="Write a compelling summary of your professional background..."
                      rows={4}
                      className="input-field text-sm resize-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Skills */}
            <div>
              <SectionHeader id="skills" icon={Brain} title="Skills" count={resumeData.skills.length} />
              <AnimatePresence>
                {openSections.skills && (
                  <motion.div variants={sectionVariants} initial="closed" animate="open" exit="closed" className="overflow-hidden">
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                        placeholder="Add a skill..."
                        className="input-field text-sm flex-1"
                      />
                      <button onClick={addSkill} className="btn-primary text-xs px-3">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeData.skills.map((skill, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-500/10 text-primary-700 dark:text-primary-300 text-xs font-medium"
                        >
                          {skill}
                          <button onClick={() => removeSkill(i)} className="hover:text-red-500 transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      {resumeData.skills.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-2">No skills added yet</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Experience */}
            <div>
              <SectionHeader id="experience" icon={Briefcase} title="Experience" count={resumeData.experience.length} />
              <AnimatePresence>
                {openSections.experience && (
                  <motion.div variants={sectionVariants} initial="closed" animate="open" exit="closed" className="overflow-hidden">
                    <div className="space-y-4">
                      {resumeData.experience.map((exp, expIdx) => (
                        <div key={expIdx} className="p-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-400">Experience #{expIdx + 1}</span>
                            <button
                              onClick={() => removeExperience(expIdx)}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={exp.title}
                              onChange={(e) => updateExperience(expIdx, 'title', e.target.value)}
                              placeholder="Job title"
                              className="input-field text-sm"
                            />
                            <input
                              type="text"
                              value={exp.company}
                              onChange={(e) => updateExperience(expIdx, 'company', e.target.value)}
                              placeholder="Company"
                              className="input-field text-sm"
                            />
                            <input
                              type="text"
                              value={exp.startDate}
                              onChange={(e) => updateExperience(expIdx, 'startDate', e.target.value)}
                              placeholder="Start date (e.g. Jan 2020)"
                              className="input-field text-sm"
                            />
                            <input
                              type="text"
                              value={exp.endDate}
                              onChange={(e) => updateExperience(expIdx, 'endDate', e.target.value)}
                              placeholder="End date or Present"
                              className="input-field text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Bullet points</span>
                            {exp.bullets.map((bullet, bIdx) => (
                              <div key={bIdx} className="flex gap-1.5">
                                <span className="text-gray-400 mt-2.5 text-xs">-</span>
                                <input
                                  type="text"
                                  value={bullet}
                                  onChange={(e) => updateBullet(expIdx, bIdx, e.target.value)}
                                  placeholder="Describe an achievement or responsibility..."
                                  className="input-field text-sm flex-1"
                                />
                                <button
                                  onClick={() => removeBullet(expIdx, bIdx)}
                                  className="text-gray-400 hover:text-red-500 transition-colors mt-2"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() => addBullet(expIdx)}
                              className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" />
                              Add bullet
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={addExperience}
                        className="w-full py-2 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-xl text-sm text-gray-500 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        Add Experience
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Education */}
            <div>
              <SectionHeader id="education" icon={GraduationCap} title="Education" count={resumeData.education.length} />
              <AnimatePresence>
                {openSections.education && (
                  <motion.div variants={sectionVariants} initial="closed" animate="open" exit="closed" className="overflow-hidden">
                    <div className="space-y-3">
                      {resumeData.education.map((edu, eduIdx) => (
                        <div key={eduIdx} className="p-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-400">Education #{eduIdx + 1}</span>
                            <button
                              onClick={() => removeEducation(eduIdx)}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={edu.degree}
                              onChange={(e) => updateEducation(eduIdx, 'degree', e.target.value)}
                              placeholder="Degree (e.g. B.S. in Computer Science)"
                              className="input-field text-sm"
                            />
                            <input
                              type="text"
                              value={edu.institution}
                              onChange={(e) => updateEducation(eduIdx, 'institution', e.target.value)}
                              placeholder="Institution"
                              className="input-field text-sm"
                            />
                            <input
                              type="text"
                              value={edu.graduationDate}
                              onChange={(e) => updateEducation(eduIdx, 'graduationDate', e.target.value)}
                              placeholder="Graduation date"
                              className="input-field text-sm"
                            />
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={addEducation}
                        className="w-full py-2 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-xl text-sm text-gray-500 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        Add Education
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Certifications */}
            <div>
              <SectionHeader id="certifications" icon={Award} title="Certifications" count={resumeData.certifications.length} />
              <AnimatePresence>
                {openSections.certifications && (
                  <motion.div variants={sectionVariants} initial="closed" animate="open" exit="closed" className="overflow-hidden">
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={certInput}
                        onChange={(e) => setCertInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCertification(); } }}
                        placeholder="Add a certification..."
                        className="input-field text-sm flex-1"
                      />
                      <button onClick={addCertification} className="btn-primary text-xs px-3">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {resumeData.certifications.map((cert, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5"
                        >
                          <div className="flex items-center gap-2">
                            <Award className="w-3.5 h-3.5 text-primary-500" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{cert}</span>
                          </div>
                          <button onClick={() => removeCertification(i)} className="text-gray-400 hover:text-red-500 transition-colors">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {resumeData.certifications.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-2">No certifications added yet</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* RIGHT PANEL - Preview & Score */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className={cn(
            'lg:w-1/2 flex flex-col gap-4 min-h-0',
            mobileView !== 'preview' && 'hidden lg:flex'
          )}
        >
          {/* Export buttons */}
          <div className="glass-card p-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Live Preview
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportPdf}
                disabled={exportingPdf}
                className="btn-ghost text-xs flex items-center gap-1.5 border border-gray-200 dark:border-white/10"
              >
                {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                Download PDF
              </button>
              <button
                onClick={handleExportDocx}
                disabled={exportingDocx}
                className="btn-ghost text-xs flex items-center gap-1.5 border border-gray-200 dark:border-white/10"
              >
                {exportingDocx ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                Download DOCX
              </button>
            </div>
          </div>

          {/* Resume Preview */}
          <div className="flex-1 overflow-y-auto glass-card p-1">
            <div
              ref={previewRef}
              className="bg-white text-gray-900 p-8 sm:p-10 min-h-[800px] shadow-inner"
              style={{ fontFamily: "'Georgia', 'Times New Roman', serif", lineHeight: 1.5 }}
            >
              {/* Header */}
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold tracking-wide text-gray-900" style={{ fontFamily: "'Georgia', serif" }}>
                  {profile?.full_name || 'Your Name'}
                </h1>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-600">
                  {profile?.email && <span>{profile.email}</span>}
                  {profile?.phone && (
                    <>
                      <span className="text-gray-300">|</span>
                      <span>{profile.phone}</span>
                    </>
                  )}
                  {profile?.location && (
                    <>
                      <span className="text-gray-300">|</span>
                      <span>{profile.location}</span>
                    </>
                  )}
                  {profile?.linkedin_url && (
                    <>
                      <span className="text-gray-300">|</span>
                      <span className="text-blue-700">{profile.linkedin_url}</span>
                    </>
                  )}
                  {profile?.portfolio_url && (
                    <>
                      <span className="text-gray-300">|</span>
                      <span className="text-blue-700">{profile.portfolio_url}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Summary */}
              {resumeData.summary && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                    Professional Summary
                  </h2>
                  <p className="text-xs text-gray-700 leading-relaxed">{resumeData.summary}</p>
                </div>
              )}

              {/* Skills */}
              {resumeData.skills.length > 0 && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                    Skills
                  </h2>
                  <p className="text-xs text-gray-700">{resumeData.skills.join('  \u2022  ')}</p>
                </div>
              )}

              {/* Experience */}
              {resumeData.experience.length > 0 && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-900 border-b-2 border-gray-900 pb-1 mb-3">
                    Experience
                  </h2>
                  {resumeData.experience.map((exp, i) => (
                    <div key={i} className="mb-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-sm font-bold text-gray-900">{exp.title || 'Position Title'}</span>
                          {exp.company && (
                            <span className="text-sm text-gray-600"> | {exp.company}</span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 italic flex-shrink-0 ml-3">
                          {exp.startDate}{exp.startDate && ' - '}{exp.endDate || 'Present'}
                        </span>
                      </div>
                      {exp.bullets.filter(Boolean).length > 0 && (
                        <ul className="mt-1 space-y-0.5">
                          {exp.bullets.filter(Boolean).map((bullet, j) => (
                            <li key={j} className="text-xs text-gray-700 flex">
                              <span className="mr-2 flex-shrink-0">&bull;</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Education */}
              {resumeData.education.length > 0 && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-900 border-b-2 border-gray-900 pb-1 mb-3">
                    Education
                  </h2>
                  {resumeData.education.map((edu, i) => (
                    <div key={i} className="mb-2">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-sm font-bold text-gray-900">{edu.degree || 'Degree'}</span>
                          {edu.institution && (
                            <span className="text-sm text-gray-600"> - {edu.institution}</span>
                          )}
                        </div>
                        {edu.graduationDate && (
                          <span className="text-xs text-gray-500 italic flex-shrink-0 ml-3">
                            {edu.graduationDate}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Certifications */}
              {resumeData.certifications.length > 0 && (
                <div className="mb-5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                    Certifications
                  </h2>
                  <ul className="space-y-0.5">
                    {resumeData.certifications.map((cert, i) => (
                      <li key={i} className="text-xs text-gray-700 flex">
                        <span className="mr-2 flex-shrink-0">&bull;</span>
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Empty state */}
              {!resumeData.summary &&
                resumeData.skills.length === 0 &&
                resumeData.experience.length === 0 &&
                resumeData.education.length === 0 &&
                resumeData.certifications.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                    <FileText className="w-12 h-12 mb-3 opacity-40" />
                    <p className="text-sm">Start editing to see your resume preview</p>
                    <p className="text-xs mt-1">or use &quot;Generate with AI&quot; to get started</p>
                  </div>
                )}
            </div>
          </div>

          {/* ATS Score Panel */}
          <AnimatePresence>
            {showScorePanel && scoreResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="glass-card p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <Target className="w-4 h-4 text-primary-500" />
                    ATS Compatibility Score
                  </h3>
                  <button
                    onClick={() => setShowScorePanel(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <ScoreRing score={scoreResult.score} />
                  <div className="flex-1 space-y-3 min-w-0">
                    {/* Feedback */}
                    {scoreResult.feedback.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-green-600 dark:text-green-400 flex items-center gap-1 mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Strengths
                        </h4>
                        <ul className="space-y-0.5">
                          {scoreResult.feedback.slice(0, 3).map((f, i) => (
                            <li key={i} className="text-xs text-gray-600 dark:text-gray-400">{f}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {/* Missing Keywords */}
                    {scoreResult.missingKeywords.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-yellow-600 dark:text-yellow-400 flex items-center gap-1 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Missing Keywords
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {scoreResult.missingKeywords.map((kw, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 border border-yellow-500/20"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Suggestions */}
                    {scoreResult.suggestions.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 mb-1">
                          <Lightbulb className="w-3.5 h-3.5" />
                          Suggestions
                        </h4>
                        <ul className="space-y-0.5">
                          {scoreResult.suggestions.slice(0, 3).map((s, i) => (
                            <li key={i} className="text-xs text-gray-600 dark:text-gray-400">{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
