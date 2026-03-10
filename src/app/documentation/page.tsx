'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen, Sparkles, ArrowLeft, Code, Rocket, Layers } from 'lucide-react';

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

export default function DocumentationPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">Documentation</h1>
          </div>
          <p className="text-lg text-gray-500 dark:text-gray-400 mb-12 max-w-2xl">
            Everything you need to get started with JobApplier. Learn how to set up your profile, search for jobs, and automate your applications.
          </p>
        </motion.div>

        {/* Introduction */}
        <motion.section {...fadeIn} transition={{ delay: 0.1 }} className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-primary-500" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Introduction</h2>
          </div>
          <div className="glass-card p-6 sm:p-8 space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
            <p>
              JobApplier is an AI-powered job search automation platform that helps you find, apply, and track job applications efficiently. Our platform combines smart job matching, automated resume tailoring, and application tracking into one seamless experience.
            </p>
            <p>
              Whether you are actively searching for a new position or passively exploring opportunities, JobApplier streamlines the entire process so you can focus on what matters most — preparing for interviews and landing your dream role.
            </p>
          </div>
        </motion.section>

        {/* Getting Started */}
        <motion.section {...fadeIn} transition={{ delay: 0.2 }} className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Rocket className="w-5 h-5 text-emerald-500" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Getting Started</h2>
          </div>
          <div className="glass-card p-6 sm:p-8 space-y-6">
            {[
              { step: '1', title: 'Create Your Account', desc: 'Sign up with your email or Google account. It takes less than a minute.' },
              { step: '2', title: 'Complete Onboarding', desc: 'Fill in your personal information, work experience, education, skills, and job preferences through our guided onboarding wizard.' },
              { step: '3', title: 'Upload or Build a Resume', desc: 'Use our AI-powered resume builder to create a tailored resume or upload your existing one.' },
              { step: '4', title: 'Search for Jobs', desc: 'Browse AI-matched job listings from top platforms. Each listing is scored based on how well it matches your profile.' },
              { step: '5', title: 'Apply & Track', desc: 'Apply to jobs with one click and track every application through our Kanban-style board.' },
            ].map((item) => (
              <div key={item.step} className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center text-sm font-bold text-primary-600 dark:text-primary-400">
                  {item.step}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Basic Usage */}
        <motion.section {...fadeIn} transition={{ delay: 0.3 }} className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Code className="w-5 h-5 text-purple-500" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Basic Usage</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { icon: Layers, title: 'Dashboard', desc: 'View your application stats, recent activity, and quick actions at a glance.' },
              { icon: BookOpen, title: 'Job Search', desc: 'Search by keywords, location, and job type. Results are ranked by AI relevance score.' },
              { icon: Code, title: 'Resume Builder', desc: 'Build ATS-optimized resumes with AI suggestions. Score your resume against job descriptions.' },
              { icon: Rocket, title: 'Auto Apply', desc: 'Configure auto-apply preferences and let the AI agent submit applications for you.' },
            ].map((item) => (
              <div key={item.title} className="glass-card p-6 hover:scale-[1.02] transition-transform">
                <item.icon className="w-6 h-6 text-primary-500 mb-3" />
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
