'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText } from 'lucide-react';

const fadeIn = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5 } };

const sections = [
  {
    title: '1. Acceptance of Terms',
    content: `By accessing or using JobApplier, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use our services. We reserve the right to modify these terms at any time, and your continued use constitutes acceptance of any changes.`,
  },
  {
    title: '2. Account Registration',
    content: `To use JobApplier, you must create an account and provide accurate, complete information. You are responsible for:\n\n• Maintaining the confidentiality of your account credentials.\n• All activities that occur under your account.\n• Notifying us immediately of any unauthorized use of your account.\n\nYou must be at least 18 years old to create an account and use our services.`,
  },
  {
    title: '3. Acceptable Use',
    content: `You agree to use JobApplier only for lawful purposes and in accordance with these Terms. You agree not to:\n\n• Use the platform to submit false or misleading job applications.\n• Attempt to gain unauthorized access to other accounts or systems.\n• Upload malicious content, viruses, or harmful code.\n• Scrape, crawl, or use automated means to access the platform beyond what is provided by our API.\n• Impersonate another person or entity.\n• Use the platform to spam employers or recruiters.`,
  },
  {
    title: '4. AI-Generated Content',
    content: `JobApplier uses artificial intelligence to generate resumes, cover letters, and other content. While we strive for accuracy:\n\n• AI-generated content is provided as suggestions and should be reviewed before submission.\n• You are responsible for verifying the accuracy of all AI-generated content.\n• JobApplier is not liable for any consequences arising from the use of AI-generated content in job applications.\n• By using our AI features, you agree that generated content may be based on your profile data and job descriptions.`,
  },
  {
    title: '5. Intellectual Property',
    content: `The JobApplier platform, including its design, code, features, and branding, is owned by JobApplier and protected by intellectual property laws. You retain ownership of the content you create and upload to the platform (resumes, profiles, etc.). By using our services, you grant us a limited license to process and store your content as needed to provide our services.`,
  },
  {
    title: '6. Limitation of Liability',
    content: `JobApplier is provided "as is" without warranties of any kind. We do not guarantee:\n\n• That you will receive interviews or job offers through our platform.\n• The accuracy of job listings sourced from third-party platforms.\n• Uninterrupted or error-free service availability.\n\nTo the maximum extent permitted by law, JobApplier shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform.`,
  },
  {
    title: '7. Termination',
    content: `We may suspend or terminate your account at any time if you violate these Terms or engage in behavior that harms the platform or other users. You may delete your account at any time through the Settings page. Upon termination, your right to use the platform ceases immediately, and we may delete your data in accordance with our Privacy Policy.`,
  },
  {
    title: '8. Contact',
    content: `If you have questions about these Terms of Service, please contact us at legal@jobapplier.app.`,
  },
];

export default function TermsOfServicePage() {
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">Terms of Service</h1>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-10">Last updated: March 1, 2026</p>
        </motion.div>

        <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="glass-card p-6 sm:p-8 mb-8">
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            Welcome to JobApplier. These Terms of Service govern your use of our platform and services. By using JobApplier, you agree to comply with and be bound by the following terms and conditions.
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
