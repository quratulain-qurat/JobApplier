'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Shield } from 'lucide-react';

const fadeIn = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5 } };

const sections = [
  {
    title: '1. Information We Collect',
    content: `We collect information you provide directly to us when you create an account, complete your profile, or use our services. This includes:\n\n• Personal information: name, email address, phone number, and location.\n• Professional information: work experience, education, skills, certifications, and resume content.\n• Job preferences: desired roles, locations, salary expectations, and work type preferences.\n• Usage data: application history, search queries, and interactions with the platform.\n\nWe also automatically collect certain information when you use our services, including IP address, browser type, device information, and pages visited.`,
  },
  {
    title: '2. How We Use Your Information',
    content: `We use the information we collect to:\n\n• Provide, maintain, and improve our services.\n• Match you with relevant job opportunities based on your profile and preferences.\n• Generate tailored resumes and cover letters using AI technology.\n• Track and manage your job applications.\n• Send you notifications about application status updates, new job matches, and platform updates.\n• Analyze usage patterns to improve user experience.\n• Protect against fraud and unauthorized access.`,
  },
  {
    title: '3. Information Sharing',
    content: `We do not sell your personal information to third parties. We may share your information in the following circumstances:\n\n• With your consent, when you apply to jobs through our platform.\n• With service providers who assist us in operating our platform (e.g., cloud hosting, AI processing).\n• To comply with legal obligations, court orders, or government requests.\n• To protect the rights, property, or safety of JobApplier, our users, or the public.`,
  },
  {
    title: '4. Data Security',
    content: `We implement industry-standard security measures to protect your personal information, including:\n\n• Encryption of data in transit (TLS/SSL) and at rest.\n• Row-level security policies to ensure users can only access their own data.\n• Regular security audits and vulnerability assessments.\n• Secure authentication with password hashing and session management.\n\nWhile we strive to protect your information, no method of transmission over the Internet is 100% secure.`,
  },
  {
    title: '5. Your Rights',
    content: `You have the right to:\n\n• Access the personal information we hold about you.\n• Correct inaccurate or incomplete information.\n• Delete your account and associated data.\n• Export your data in a portable format.\n• Opt out of non-essential communications.\n\nTo exercise any of these rights, please contact us at privacy@jobapplier.app.`,
  },
  {
    title: '6. Changes to This Policy',
    content: `We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last updated" date. Your continued use of the service after changes constitutes acceptance of the updated policy.`,
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <nav className="sticky top-0 z-50 bg-white/70 dark:bg-gray-950/70 backdrop-blur-2xl border-b border-gray-200 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <motion.div {...fadeIn}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">Privacy Policy</h1>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-10">Last updated: March 1, 2026</p>
        </motion.div>

        <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="glass-card p-6 sm:p-8 mb-8">
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            At JobApplier, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our platform. Please read this policy carefully.
          </p>
        </motion.div>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <motion.section key={section.title} {...fadeIn} transition={{ delay: 0.15 + i * 0.05 }}>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{section.title}</h2>
              <div className="glass-card p-6 sm:p-8">
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line text-sm">{section.content}</p>
              </div>
            </motion.section>
          ))}
        </div>
      </div>
    </div>
  );
}
