'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import type { ResumeContent } from '@/types';

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                     */
/* ------------------------------------------------------------------ */

function formatDateRange(start: string, end: string | null, isCurrent?: boolean): string {
  if (isCurrent) return `${start} - Present`;
  return end ? `${start} - ${end}` : start;
}

function SectionDivider({ className }: { className?: string }) {
  return <hr className={cn('border-gray-300', className)} />;
}

/* ================================================================== */
/*  1. Professional Template                                           */
/*     Classic two-column layout with a dark header                    */
/* ================================================================== */

export function ProfessionalTemplate({ content }: { content: ResumeContent }) {
  const { personal, summary, experience, education, skills, certifications } = content;

  return (
    <div className="w-full bg-white text-gray-900 font-serif text-[11px] leading-relaxed">
      {/* ── Dark Header ─────────────────────────────────────────────── */}
      <div className="bg-gray-900 text-white px-8 py-6">
        <h1 className="text-2xl font-bold tracking-wide uppercase">
          {personal.name || 'Your Name'}
        </h1>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-gray-300 text-[10px]">
          {personal.email && <span>{personal.email}</span>}
          {personal.phone && <span>{personal.phone}</span>}
          {personal.location && <span>{personal.location}</span>}
          {personal.linkedin && (
            <span className="truncate max-w-[180px]">{personal.linkedin}</span>
          )}
          {personal.portfolio && (
            <span className="truncate max-w-[180px]">{personal.portfolio}</span>
          )}
        </div>
      </div>

      {/* ── Body: Two columns ───────────────────────────────────────── */}
      <div className="flex gap-6 px-8 py-6">
        {/* Left column (main) */}
        <div className="flex-1 space-y-5 min-w-0">
          {/* Summary */}
          {summary && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                Professional Summary
              </h2>
              <p className="text-gray-700 whitespace-pre-line">{summary}</p>
            </div>
          )}

          {/* Experience */}
          {experience.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                Work Experience
              </h2>
              <div className="space-y-4">
                {experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-gray-900">{exp.title}</p>
                        <p className="text-gray-600 italic">{exp.company}{exp.location ? `, ${exp.location}` : ''}</p>
                      </div>
                      <p className="text-gray-500 text-[10px] whitespace-nowrap ml-4">
                        {formatDateRange(exp.start_date, exp.end_date, exp.is_current)}
                      </p>
                    </div>
                    {exp.description && (
                      <p className="mt-1 text-gray-700">{exp.description}</p>
                    )}
                    {exp.achievements && exp.achievements.length > 0 && (
                      <ul className="mt-1 list-disc list-inside text-gray-700 space-y-0.5">
                        {exp.achievements.map((a, j) => (
                          <li key={j}>{a}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {education.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                Education
              </h2>
              <div className="space-y-2">
                {education.map((edu, i) => (
                  <div key={i} className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-gray-900">
                        {edu.degree}{edu.field ? ` in ${edu.field}` : ''}
                      </p>
                      <p className="text-gray-600 italic">{edu.institution}</p>
                    </div>
                    <p className="text-gray-500 text-[10px] whitespace-nowrap ml-4">
                      {formatDateRange(edu.start_date, edu.end_date)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column (sidebar) */}
        <div className="w-44 flex-shrink-0 space-y-5">
          {/* Skills */}
          {skills.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                Skills
              </h2>
              <ul className="space-y-1 text-gray-700">
                {skills.map((skill, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-500 flex-shrink-0" />
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-900 border-b-2 border-gray-900 pb-1 mb-2">
                Certifications
              </h2>
              <ul className="space-y-1.5 text-gray-700">
                {certifications.map((cert, i) => (
                  <li key={i}>
                    <p className="font-semibold">{cert.name}</p>
                    <p className="text-[10px] text-gray-500">
                      {cert.issuer}{cert.date ? ` - ${cert.date}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  2. Modern Template                                                 */
/*     Colorful accent bar with clean sections                         */
/* ================================================================== */

export function ModernTemplate({ content }: { content: ResumeContent }) {
  const { personal, summary, experience, education, skills, certifications } = content;

  return (
    <div className="w-full bg-white text-gray-800 font-sans text-[11px] leading-relaxed">
      {/* ── Accent Header ───────────────────────────────────────────── */}
      <div className="relative px-8 py-6 overflow-hidden">
        {/* Gradient accent bar */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-600 via-purple-500 to-pink-500" />

        <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
          {personal.name || 'Your Name'}
        </h1>

        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-gray-500">
          {personal.email && (
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-blue-500" />
              {personal.email}
            </span>
          )}
          {personal.phone && (
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-purple-500" />
              {personal.phone}
            </span>
          )}
          {personal.location && (
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-pink-500" />
              {personal.location}
            </span>
          )}
          {personal.linkedin && (
            <span className="flex items-center gap-1 truncate max-w-[180px]">
              <span className="w-1 h-1 rounded-full bg-blue-400" />
              {personal.linkedin}
            </span>
          )}
          {personal.portfolio && (
            <span className="flex items-center gap-1 truncate max-w-[180px]">
              <span className="w-1 h-1 rounded-full bg-emerald-500" />
              {personal.portfolio}
            </span>
          )}
        </div>
      </div>

      <div className="px-8 pb-6 space-y-5">
        {/* Summary */}
        {summary && (
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
              <span className="w-5 h-0.5 bg-blue-600 rounded" />
              Summary
            </h2>
            <p className="text-gray-600 whitespace-pre-line">{summary}</p>
          </div>
        )}

        {/* Skills as tags */}
        {skills.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 mb-2">
              <span className="w-5 h-0.5 bg-purple-600 rounded" />
              Skills
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200/60 text-[10px] font-medium text-blue-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
              <span className="w-5 h-0.5 bg-blue-600 rounded" />
              Experience
            </h2>
            <div className="space-y-4 relative">
              {/* Timeline line */}
              <div className="absolute left-[3px] top-2 bottom-2 w-px bg-gradient-to-b from-blue-300 to-purple-300" />

              {experience.map((exp, i) => (
                <div key={i} className="pl-5 relative">
                  {/* Timeline dot */}
                  <div className="absolute left-0 top-1.5 w-[7px] h-[7px] rounded-full bg-blue-500 ring-2 ring-white" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-gray-900">{exp.title}</p>
                      <p className="text-blue-600 font-medium text-[10px]">
                        {exp.company}{exp.location ? ` | ${exp.location}` : ''}
                      </p>
                    </div>
                    <p className="text-[10px] text-gray-400 whitespace-nowrap ml-3 font-medium">
                      {formatDateRange(exp.start_date, exp.end_date, exp.is_current)}
                    </p>
                  </div>
                  {exp.description && (
                    <p className="mt-1 text-gray-600">{exp.description}</p>
                  )}
                  {exp.achievements && exp.achievements.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-gray-600">
                      {exp.achievements.map((a, j) => (
                        <li key={j} className="flex items-start gap-1.5">
                          <span className="mt-1.5 w-1 h-1 rounded-full bg-purple-400 flex-shrink-0" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {education.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 mb-2">
              <span className="w-5 h-0.5 bg-purple-600 rounded" />
              Education
            </h2>
            <div className="space-y-2">
              {education.map((edu, i) => (
                <div key={i} className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-gray-900">
                      {edu.degree}{edu.field ? ` in ${edu.field}` : ''}
                    </p>
                    <p className="text-purple-600 font-medium text-[10px]">{edu.institution}</p>
                  </div>
                  <p className="text-[10px] text-gray-400 whitespace-nowrap ml-3">
                    {formatDateRange(edu.start_date, edu.end_date)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-600 mb-2">
              <span className="w-5 h-0.5 bg-pink-600 rounded" />
              Certifications
            </h2>
            <div className="flex flex-wrap gap-2">
              {certifications.map((cert, i) => (
                <div
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-pink-50 border border-pink-200/60"
                >
                  <p className="font-semibold text-pink-700 text-[10px]">{cert.name}</p>
                  <p className="text-[9px] text-pink-500">
                    {cert.issuer}{cert.date ? ` - ${cert.date}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  3. Minimal Template                                                */
/*     Simple layout, lots of whitespace                               */
/* ================================================================== */

export function MinimalTemplate({ content }: { content: ResumeContent }) {
  const { personal, summary, experience, education, skills, certifications } = content;

  return (
    <div className="w-full bg-white text-gray-800 font-sans text-[11px] leading-relaxed">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="px-10 pt-8 pb-4 text-center">
        <h1 className="text-2xl font-light tracking-[0.2em] uppercase text-gray-900">
          {personal.name || 'Your Name'}
        </h1>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-2.5 text-[10px] text-gray-500">
          {personal.email && <span>{personal.email}</span>}
          {personal.email && personal.phone && <span className="text-gray-300">|</span>}
          {personal.phone && <span>{personal.phone}</span>}
          {personal.phone && personal.location && <span className="text-gray-300">|</span>}
          {personal.location && <span>{personal.location}</span>}
        </div>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1 text-[10px] text-gray-400">
          {personal.linkedin && (
            <span className="truncate max-w-[200px]">{personal.linkedin}</span>
          )}
          {personal.linkedin && personal.portfolio && <span className="text-gray-300">|</span>}
          {personal.portfolio && (
            <span className="truncate max-w-[200px]">{personal.portfolio}</span>
          )}
        </div>
      </div>

      <SectionDivider className="mx-10 border-gray-200" />

      <div className="px-10 py-5 space-y-5">
        {/* Summary */}
        {summary && (
          <div>
            <h2 className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 mb-2">
              Summary
            </h2>
            <p className="text-gray-600 whitespace-pre-line leading-[1.7]">{summary}</p>
          </div>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <div>
            <h2 className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 mb-3">
              Experience
            </h2>
            <div className="space-y-4">
              {experience.map((exp, i) => (
                <div key={i}>
                  <div className="flex justify-between items-baseline">
                    <p className="font-medium text-gray-900">{exp.title}</p>
                    <p className="text-[10px] text-gray-400 whitespace-nowrap ml-4">
                      {formatDateRange(exp.start_date, exp.end_date, exp.is_current)}
                    </p>
                  </div>
                  <p className="text-gray-500 text-[10px] mt-0.5">
                    {exp.company}{exp.location ? `, ${exp.location}` : ''}
                  </p>
                  {exp.description && (
                    <p className="mt-1.5 text-gray-600">{exp.description}</p>
                  )}
                  {exp.achievements && exp.achievements.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-gray-600">
                      {exp.achievements.map((a, j) => (
                        <li key={j} className="pl-3 relative before:content-['-'] before:absolute before:left-0 before:text-gray-400">
                          {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {education.length > 0 && (
          <div>
            <h2 className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 mb-3">
              Education
            </h2>
            <div className="space-y-2">
              {education.map((edu, i) => (
                <div key={i} className="flex justify-between items-baseline">
                  <div>
                    <p className="font-medium text-gray-900">
                      {edu.degree}{edu.field ? `, ${edu.field}` : ''}
                    </p>
                    <p className="text-gray-500 text-[10px]">{edu.institution}</p>
                  </div>
                  <p className="text-[10px] text-gray-400 whitespace-nowrap ml-4">
                    {formatDateRange(edu.start_date, edu.end_date)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div>
            <h2 className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 mb-2">
              Skills
            </h2>
            <p className="text-gray-600">{skills.join('  /  ')}</p>
          </div>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <div>
            <h2 className="text-[10px] font-medium uppercase tracking-[0.25em] text-gray-400 mb-2">
              Certifications
            </h2>
            <div className="space-y-1">
              {certifications.map((cert, i) => (
                <p key={i} className="text-gray-600">
                  <span className="font-medium text-gray-900">{cert.name}</span>
                  {cert.issuer && <span className="text-gray-400"> - {cert.issuer}</span>}
                  {cert.date && <span className="text-gray-400 text-[10px]"> ({cert.date})</span>}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Template map + metadata for the selector UI                        */
/* ================================================================== */

export type TemplateName = 'professional' | 'modern' | 'minimal';

export const TEMPLATES: Record<
  TemplateName,
  {
    label: string;
    description: string;
    component: React.FC<{ content: ResumeContent }>;
  }
> = {
  professional: {
    label: 'Professional',
    description: 'Classic two-column layout with a dark header',
    component: ProfessionalTemplate,
  },
  modern: {
    label: 'Modern',
    description: 'Colorful accents with a timeline layout',
    component: ModernTemplate,
  },
  minimal: {
    label: 'Minimal',
    description: 'Clean and simple with generous whitespace',
    component: MinimalTemplate,
  },
};
