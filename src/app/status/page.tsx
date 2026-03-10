'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Activity, CheckCircle2, Server, Database, Shield, Globe } from 'lucide-react';

const fadeIn = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5 } };

const systems = [
  { name: 'API Server', icon: Server, status: 'operational', uptime: '99.98%' },
  { name: 'Database', icon: Database, status: 'operational', uptime: '99.99%' },
  { name: 'Authentication', icon: Shield, status: 'operational', uptime: '99.97%' },
  { name: 'Job Search Engine', icon: Globe, status: 'operational', uptime: '99.95%' },
  { name: 'AI Resume Builder', icon: Activity, status: 'operational', uptime: '99.90%' },
  { name: 'Notification Service', icon: CheckCircle2, status: 'operational', uptime: '99.99%' },
];

const statusColors: Record<string, { dot: string; bg: string; text: string; label: string }> = {
  operational: { dot: 'bg-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-400', label: 'Operational' },
  degraded: { dot: 'bg-amber-500', bg: 'bg-amber-100 dark:bg-amber-500/10', text: 'text-amber-700 dark:text-amber-400', label: 'Degraded' },
  outage: { dot: 'bg-red-500', bg: 'bg-red-100 dark:bg-red-500/10', text: 'text-red-700 dark:text-red-400', label: 'Outage' },
};

export default function StatusPage() {
  const allOperational = systems.every((s) => s.status === 'operational');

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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">System Status</h1>
          </div>
          <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-2xl">
            Current operational status of all JobApplier services.
          </p>
        </motion.div>

        {/* Overall Status Banner */}
        <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="mb-8">
          <div className={`glass-card p-6 flex items-center gap-4 ${allOperational ? 'border-emerald-200 dark:border-emerald-500/20' : 'border-amber-200 dark:border-amber-500/20'}`}>
            <div className={`w-4 h-4 rounded-full ${allOperational ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`} />
            <span className={`text-lg font-semibold ${allOperational ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
              {allOperational ? 'All Systems Operational' : 'Some Systems Experiencing Issues'}
            </span>
          </div>
        </motion.div>

        {/* Systems List */}
        <motion.div {...fadeIn} transition={{ delay: 0.2 }} className="space-y-3">
          {systems.map((system, i) => {
            const sc = statusColors[system.status];
            return (
              <motion.div key={system.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card p-4 sm:p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <system.icon className="w-5 h-5 text-gray-400" />
                  <span className="font-medium text-gray-900 dark:text-white">{system.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:block">Uptime: {system.uptime}</span>
                  <span className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${sc.bg} ${sc.text}`}>
                    <span className={`w-2 h-2 rounded-full ${sc.dot}`} />
                    {sc.label}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Uptime Bar */}
        <motion.div {...fadeIn} transition={{ delay: 0.4 }} className="mt-12">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">90-Day Uptime</h2>
          <div className="glass-card p-6">
            <div className="flex gap-0.5">
              {Array.from({ length: 90 }).map((_, i) => (
                <div key={i} className="flex-1 h-8 rounded-sm bg-emerald-400 dark:bg-emerald-500/60 hover:bg-emerald-500 transition-colors" title={`Day ${90 - i}: 100% uptime`} />
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-400 dark:text-gray-500">
              <span>90 days ago</span>
              <span>Today</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
