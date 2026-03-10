'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  FileText,
  Target,
  Bot,
  CheckCircle2,
  Zap,
  Shield,
  BarChart3,
  Github,
  Twitter,
  Linkedin,
  Upload,
  Search,
  Send,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Fade-in-up wrapper for scroll animations
// ---------------------------------------------------------------------------

function FadeInUp({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Floating particle decoration
// ---------------------------------------------------------------------------

function FloatingParticle({
  size,
  x,
  y,
  delay,
  duration,
}: {
  size: number;
  x: string;
  y: string;
  delay: number;
  duration: number;
}) {
  return (
    <motion.div
      className="absolute rounded-full bg-primary-400/20 dark:bg-primary-400/10"
      style={{ width: size, height: size, left: x, top: y }}
      animate={{
        y: [0, -20, 0],
        opacity: [0.3, 0.7, 0.3],
        scale: [1, 1.1, 1],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// Feature card
// ---------------------------------------------------------------------------

function FeatureCard({
  icon: Icon,
  title,
  description,
  gradient,
  index,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  gradient: string;
  index: number;
}) {
  return (
    <FadeInUp delay={0.1 * index}>
      <div className="group relative glass-card p-8 hover:scale-[1.02] transition-all duration-300">
        {/* Gradient hover glow */}
        <div
          className={cn(
            'absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl -z-10',
            gradient
          )}
        />

        <div
          className={cn(
            'w-14 h-14 rounded-2xl flex items-center justify-center mb-6',
            gradient
          )}
        >
          <Icon className="w-7 h-7 text-white" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
          {title}
        </h3>
        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
          {description}
        </p>
      </div>
    </FadeInUp>
  );
}

// ---------------------------------------------------------------------------
// Step card for "How It Works"
// ---------------------------------------------------------------------------

function StepCard({
  icon: Icon,
  step,
  title,
  description,
  index,
}: {
  icon: React.ElementType;
  step: number;
  title: string;
  description: string;
  index: number;
}) {
  return (
    <FadeInUp delay={0.15 * index} className="relative">
      <div className="flex flex-col items-center text-center">
        {/* Step number + icon */}
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/25">
            <Icon className="w-9 h-9 text-white" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white dark:bg-gray-900 border-2 border-primary-500 flex items-center justify-center text-sm font-bold text-primary-600 dark:text-primary-400 shadow-md">
            {step}
          </div>
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
          {title}
        </h3>
        <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-xs">
          {description}
        </p>
      </div>

      {/* Connector arrow (hidden on last item and mobile) */}
      {index < 2 && (
        <div className="hidden lg:block absolute top-10 -right-8 z-10">
          <ChevronRight className="w-6 h-6 text-primary-300 dark:text-primary-600" />
        </div>
      )}
    </FadeInUp>
  );
}

// ---------------------------------------------------------------------------
// Main landing page
// ---------------------------------------------------------------------------

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* ================================================================= */}
      {/* Navigation                                                        */}
      {/* ================================================================= */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/70 dark:bg-gray-950/70 backdrop-blur-2xl border-b border-white/20 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/25 group-hover:shadow-primary-500/40 transition-shadow">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
              JobApplier
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              How It Works
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/signup"
              className="px-5 py-2.5 text-sm font-medium bg-gradient-to-r from-primary-500 to-primary-700 text-white rounded-xl shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all duration-200 hover:scale-105"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ================================================================= */}
      {/* Hero Section                                                      */}
      {/* ================================================================= */}
      <section
        ref={heroRef}
        className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 lg:pt-48 lg:pb-36"
      >
        {/* Animated gradient background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-950 dark:to-primary-950/30" />

          {/* Animated gradient orbs */}
          <motion.div
            className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-400/20 dark:bg-primary-600/10 rounded-full blur-3xl"
            animate={{
              x: [0, 50, 0],
              y: [0, -30, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-400/15 dark:bg-purple-600/10 rounded-full blur-3xl"
            animate={{
              x: [0, -40, 0],
              y: [0, 40, 0],
              scale: [1, 1.15, 1],
            }}
            transition={{
              duration: 10,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 1,
            }}
          />
          <motion.div
            className="absolute top-1/2 right-1/3 w-64 h-64 bg-emerald-400/10 dark:bg-emerald-600/5 rounded-full blur-3xl"
            animate={{
              x: [0, 30, 0],
              y: [0, 50, 0],
            }}
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 2,
            }}
          />

          {/* Floating particles */}
          <FloatingParticle size={8} x="15%" y="25%" delay={0} duration={4} />
          <FloatingParticle size={6} x="80%" y="30%" delay={1.5} duration={5} />
          <FloatingParticle size={10} x="60%" y="65%" delay={0.8} duration={6} />
          <FloatingParticle size={5} x="25%" y="70%" delay={2} duration={4.5} />
          <FloatingParticle size={7} x="70%" y="15%" delay={1} duration={5.5} />
          <FloatingParticle size={4} x="45%" y="80%" delay={0.5} duration={3.5} />
        </div>

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-100 dark:bg-primary-500/10 text-primary-700 dark:text-primary-300 text-sm font-medium mb-8"
            >
              <Zap className="w-4 h-4" />
              Powered by AI
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight"
            >
              <span className="text-gray-900 dark:text-white">Your </span>
              <span className="bg-gradient-to-r from-primary-500 via-purple-500 to-primary-600 bg-clip-text text-transparent">
                AI Job Search
              </span>
              <br />
              <span className="text-gray-900 dark:text-white">Agent</span>
            </motion.h1>

            {/* Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-6 text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed"
            >
              Let AI find, apply, and track jobs for you. Build tailored resumes,
              get smart job matches, and automate your entire application process.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link
                href="/auth/signup"
                className="group inline-flex items-center gap-2.5 px-8 py-4 text-base font-semibold bg-gradient-to-r from-primary-500 to-primary-700 text-white rounded-2xl shadow-xl shadow-primary-500/25 hover:shadow-primary-500/40 hover:scale-105 transition-all duration-300"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center gap-2 px-8 py-4 text-base font-semibold text-gray-700 dark:text-gray-200 bg-white/80 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-2xl hover:bg-white dark:hover:bg-white/10 transition-all duration-200"
              >
                Learn More
              </Link>
            </motion.div>

            {/* Social proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-12 flex items-center justify-center gap-6 text-sm text-gray-400 dark:text-gray-500"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Free to start</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span>Privacy-first</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-500" />
                <span>AI-powered</span>
              </div>
            </motion.div>
          </div>

          {/* Mock dashboard illustration */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-16 sm:mt-20 max-w-5xl mx-auto"
          >
            <div className="relative">
              {/* Glow effect behind the card */}
              <div className="absolute -inset-4 bg-gradient-to-r from-primary-500/20 via-purple-500/20 to-primary-500/20 rounded-3xl blur-2xl opacity-50" />

              {/* Dashboard mock */}
              <div className="relative glass-card p-6 sm:p-8 overflow-hidden">
                {/* Mock header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <div className="h-5 w-48 rounded-full bg-gray-200 dark:bg-white/10" />
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-white/10" />
                </div>

                {/* Mock stat cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
                  {[
                    { label: 'Applications', value: '142', color: 'from-primary-500/20 to-primary-600/20' },
                    { label: 'Response Rate', value: '34%', color: 'from-emerald-500/20 to-emerald-600/20' },
                    { label: 'Interviews', value: '12', color: 'from-amber-500/20 to-amber-600/20' },
                    { label: 'Offers', value: '3', color: 'from-rose-500/20 to-rose-600/20' },
                  ].map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.7 + i * 0.1 }}
                      className={cn(
                        'p-4 rounded-xl bg-gradient-to-br',
                        stat.color,
                        'dark:from-white/5 dark:to-white/[0.02]'
                      )}
                    >
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {stat.label}
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {stat.value}
                      </p>
                    </motion.div>
                  ))}
                </div>

                {/* Mock content rows */}
                <div className="space-y-3">
                  {[72, 85, 60].map((width, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.1 + i * 0.1 }}
                      className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 dark:bg-white/[0.03]"
                    >
                      <div className="w-10 h-10 rounded-xl bg-gray-200 dark:bg-white/10 flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div
                          className="h-3 rounded bg-gray-200 dark:bg-white/10"
                          style={{ width: `${width}%` }}
                        />
                        <div
                          className="h-2 rounded bg-gray-100 dark:bg-white/5"
                          style={{ width: `${width - 20}%` }}
                        />
                      </div>
                      <div className="w-16 h-6 rounded-full bg-gray-200 dark:bg-white/10" />
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ================================================================= */}
      {/* Features Section                                                  */}
      {/* ================================================================= */}
      <section id="features" className="relative py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeInUp className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-100 dark:bg-primary-500/10 text-primary-700 dark:text-primary-300 text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              Features
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 dark:text-white mt-4">
              Everything you need to{' '}
              <span className="bg-gradient-to-r from-primary-500 to-purple-500 bg-clip-text text-transparent">
                land your dream job
              </span>
            </h2>
            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
              From AI-powered resume building to automated applications, we handle the
              heavy lifting so you can focus on interview prep.
            </p>
          </FadeInUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            <FeatureCard
              icon={FileText}
              title="AI Resume Builder"
              description="Generate tailored resumes for each job application. Our AI analyzes job descriptions and optimizes your resume for ATS systems, boosting your callback rate."
              gradient="bg-gradient-to-br from-primary-500 to-primary-700"
              index={0}
            />
            <FeatureCard
              icon={Target}
              title="Smart Job Matching"
              description="Our AI scans thousands of listings across LinkedIn, Indeed, and Glassdoor, then ranks them by relevance to your skills, experience, and preferences."
              gradient="bg-gradient-to-br from-emerald-500 to-emerald-700"
              index={1}
            />
            <FeatureCard
              icon={Bot}
              title="Auto Apply Agent"
              description="Set your preferences and let our AI agent apply to matching jobs automatically. Review and approve applications, or go fully hands-free with auto mode."
              gradient="bg-gradient-to-br from-purple-500 to-purple-700"
              index={2}
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* How It Works Section                                              */}
      {/* ================================================================= */}
      <section id="how-it-works" className="relative py-24 sm:py-32 bg-white/50 dark:bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeInUp className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-sm font-medium mb-4">
              <CheckCircle2 className="w-4 h-4" />
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 dark:text-white mt-4">
              Three steps to your{' '}
              <span className="bg-gradient-to-r from-emerald-500 to-primary-500 bg-clip-text text-transparent">
                next job
              </span>
            </h2>
            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
              Get started in minutes and let AI take care of the rest.
            </p>
          </FadeInUp>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-8 max-w-4xl mx-auto">
            <StepCard
              icon={Upload}
              step={1}
              title="Upload Your Resume"
              description="Import your existing resume or build one from scratch with our AI-powered builder. We will analyze your skills and experience automatically."
              index={0}
            />
            <StepCard
              icon={Search}
              step={2}
              title="Discover Matches"
              description="Our AI scans job boards in real-time and surfaces the most relevant opportunities based on your profile, preferences, and career goals."
              index={1}
            />
            <StepCard
              icon={Send}
              step={3}
              title="Apply Automatically"
              description="Review matched jobs and apply with one click, or enable auto-apply mode to have our AI agent submit tailored applications on your behalf."
              index={2}
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* CTA Section                                                       */}
      {/* ================================================================= */}
      <section className="relative py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeInUp>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 p-12 sm:p-16 lg:p-20 text-center">
              {/* Background decorations */}
              <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
              <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-400/10 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />

              <div className="relative">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">
                  Ready to supercharge your job search?
                </h2>
                <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
                  Join thousands of job seekers who have landed their dream roles
                  with JobApplier. Start your free account today.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link
                    href="/auth/signup"
                    className="group inline-flex items-center gap-2.5 px-8 py-4 text-base font-semibold bg-white text-primary-700 rounded-2xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
                  >
                    Get Started Free
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    href="/auth/login"
                    className="inline-flex items-center gap-2 px-8 py-4 text-base font-semibold text-white/90 border border-white/20 rounded-2xl hover:bg-white/10 transition-all duration-200"
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* ================================================================= */}
      {/* Footer                                                            */}
      {/* ================================================================= */}
      <footer className="border-t border-gray-200 dark:border-white/10 bg-white/50 dark:bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <Link href="/" className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                  <Sparkles className="w-4.5 h-4.5 text-white" />
                </div>
                <span className="text-lg font-bold text-gray-900 dark:text-white">
                  JobApplier
                </span>
              </Link>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                AI-powered job search automation. Find, apply, and track jobs
                effortlessly.
              </p>
            </div>

            {/* Product links */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Product
              </h4>
              <ul className="space-y-3">
                {[
                  { label: 'Features', href: '#features' },
                  { label: 'How It Works', href: '#how-it-works' },
                  { label: 'Get Started', href: '/auth/signup' },
                  { label: 'Sign In', href: '/auth/login' },
                ].map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources links */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Resources
              </h4>
              <ul className="space-y-3">
                {[
                  { label: 'Documentation', href: '/documentation' },
                  { label: 'API Reference', href: '/api-reference' },
                  { label: 'Support', href: '/support' },
                  { label: 'Status', href: '/status' },
                ].map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal links */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Legal
              </h4>
              <ul className="space-y-3">
                {[
                  { label: 'Privacy Policy', href: '/privacy-policy' },
                  { label: 'Terms of Service', href: '/terms-of-service' },
                  { label: 'Cookie Policy', href: '/cookie-policy' },
                ].map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-12 pt-8 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-400 dark:text-gray-500">
              &copy; {new Date().getFullYear()} JobApplier. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a
                href="https://twitter.com/jobapplier"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://github.com/jobapplier"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                aria-label="GitHub"
              >
                <Github className="w-5 h-5" />
              </a>
              <a
                href="https://linkedin.com/company/jobapplier"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
