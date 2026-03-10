'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Code2, Copy, Check } from 'lucide-react';
import { useState } from 'react';

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative group">
      <button onClick={handleCopy} className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors opacity-0 group-hover:opacity-100">
        {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-400" />}
      </button>
      <pre className="bg-gray-900 dark:bg-black/50 text-gray-300 rounded-xl p-4 sm:p-6 text-sm overflow-x-auto border border-gray-800">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const fadeIn = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5 } };

const endpoints = [
  {
    method: 'POST',
    path: '/api/jobs/search',
    description: 'Search for jobs matching keywords and location.',
    request: `{
  "query": "Senior Frontend Engineer",
  "location": "San Francisco, CA",
  "page": 1
}`,
    response: `{
  "jobs": [
    {
      "id": "uuid-1234",
      "title": "Senior Frontend Engineer",
      "company": "Google",
      "location": "Mountain View, CA",
      "salary_range": "$190,000 - $260,000",
      "relevance_score": 95,
      "source": "linkedin"
    }
  ],
  "hasNextPage": true,
  "totalResults": 42
}`,
  },
  {
    method: 'POST',
    path: '/api/resume/generate',
    description: 'Generate a tailored resume using AI based on your profile and a job description.',
    request: `{
  "jobDescription": "We are looking for a Senior React Engineer..."
}`,
    response: `{
  "summary": "Senior Frontend Engineer with 6+ years...",
  "experience": [...],
  "skills": ["React", "TypeScript", "Node.js"],
  "education": [...]
}`,
  },
  {
    method: 'POST',
    path: '/api/resume/score',
    description: 'Score your resume against a job description for ATS compatibility.',
    request: `{
  "resumeContent": "Your resume text...",
  "jobDescription": "Job requirements..."
}`,
    response: `{
  "score": 87,
  "categories": {
    "keywords": 92,
    "formatting": 85,
    "experience": 80,
    "skills": 90
  },
  "suggestions": [
    "Add more quantified achievements",
    "Include relevant certifications"
  ]
}`,
  },
];

export default function ApiReferencePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <nav className="sticky top-0 z-50 bg-white/70 dark:bg-gray-950/70 backdrop-blur-2xl border-b border-gray-200 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <Link href="/auth/signup" className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-primary-500 to-primary-700 text-white rounded-xl shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all">
            Get Started
          </Link>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <motion.div {...fadeIn}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">API Reference</h1>
          </div>
          <p className="text-lg text-gray-500 dark:text-gray-400 mb-12 max-w-2xl">
            Explore the JobApplier API endpoints. All endpoints require authentication via a valid Supabase session.
          </p>
        </motion.div>

        <div className="space-y-8">
          {endpoints.map((ep, i) => (
            <motion.section key={ep.path} {...fadeIn} transition={{ delay: 0.1 * (i + 1) }} className="glass-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className="px-3 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  {ep.method}
                </span>
                <code className="text-sm font-mono text-gray-900 dark:text-white">{ep.path}</code>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{ep.description}</p>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">Request Body</h4>
                  <CodeBlock code={ep.request} />
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">Response</h4>
                  <CodeBlock code={ep.response} />
                </div>
              </div>
            </motion.section>
          ))}
        </div>
      </div>
    </div>
  );
}
