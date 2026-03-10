'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Hand, CheckCircle, Zap, Plus, X, AlertTriangle, Save, Info } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

type AutoApplyMode = 'manual' | 'approval' | 'auto';

interface AutoApplySettings {
  id?: string;
  mode: AutoApplyMode;
  daily_limit: number;
  is_active: boolean;
  excluded_companies: string[];
  user_id?: string;
}

export default function AutoApplyPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<AutoApplySettings>({
    mode: 'manual',
    daily_limit: 10,
    is_active: false,
    excluded_companies: [],
  });
  const [companyInput, setCompanyInput] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('auto_apply_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setSettings({
          id: data.id,
          mode: data.mode,
          daily_limit: data.daily_limit,
          is_active: data.is_active,
          excluded_companies: data.excluded_companies || [],
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('auto_apply_settings')
        .upsert({
          user_id: user.id,
          mode: settings.mode,
          daily_limit: settings.daily_limit,
          is_active: settings.is_active,
          excluded_companies: settings.excluded_companies,
        });

      if (error) throw error;

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    const newIsActive = !settings.is_active;
    setSettings({ ...settings, is_active: newIsActive });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('auto_apply_settings')
        .upsert({
          user_id: user.id,
          mode: settings.mode,
          daily_limit: settings.daily_limit,
          is_active: newIsActive,
          excluded_companies: settings.excluded_companies,
        });

      if (error) throw error;

      toast.success(newIsActive ? 'Auto-apply activated' : 'Auto-apply paused');
    } catch (error) {
      console.error('Error toggling active status:', error);
      toast.error('Failed to update status');
      setSettings({ ...settings, is_active: !newIsActive });
    }
  };

  const addCompany = () => {
    const company = companyInput.trim();
    if (company && !settings.excluded_companies.includes(company)) {
      setSettings({
        ...settings,
        excluded_companies: [...settings.excluded_companies, company],
      });
      setCompanyInput('');
    }
  };

  const removeCompany = (company: string) => {
    setSettings({
      ...settings,
      excluded_companies: settings.excluded_companies.filter(c => c !== company),
    });
  };

  const modeOptions = [
    {
      value: 'manual' as AutoApplyMode,
      label: 'Manual',
      description: 'I apply to jobs myself',
      icon: Hand,
    },
    {
      value: 'approval' as AutoApplyMode,
      label: 'Approval Required',
      description: 'AI finds jobs, but I approve before applying',
      icon: CheckCircle,
    },
    {
      value: 'auto' as AutoApplyMode,
      label: 'Fully Automatic',
      description: 'AI automatically applies to matching jobs',
      icon: Zap,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Auto Apply Agent
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Configure how the AI agent applies to jobs on your behalf
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                settings.is_active
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              {settings.is_active ? 'Active' : 'Paused'}
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.is_active}
                onChange={toggleActive}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </motion.div>

      {/* Mode Selection Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6 mb-6"
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Application Mode
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {modeOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = settings.mode === option.value;
            return (
              <motion.button
                key={option.value}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSettings({ ...settings, mode: option.value })}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <Icon
                    className={`h-5 w-5 ${
                      isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'
                    }`}
                  />
                  <span
                    className={`font-medium ${
                      isSelected ? 'text-blue-900 dark:text-blue-300' : 'text-gray-900 dark:text-white'
                    }`}
                  >
                    {option.label}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {option.description}
                </p>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Daily Limit Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-6 mb-6"
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Daily Application Limit
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {settings.daily_limit}
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              applications per day
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="50"
            value={settings.daily_limit}
            onChange={(e) =>
              setSettings({ ...settings, daily_limit: parseInt(e.target.value) })
            }
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-blue-600"
          />
          {settings.daily_limit > 20 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg"
            >
              <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-yellow-800 dark:text-yellow-300">
                Applying to more than 20 jobs per day may reduce the quality of applications
                and could appear as spam to employers.
              </p>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Excluded Companies Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card p-6 mb-6"
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Excluded Companies
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Add companies you don't want to apply to automatically
        </p>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addCompany()}
            placeholder="Add company..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={addCompany}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add
          </motion.button>
        </div>
        {settings.excluded_companies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {settings.excluded_companies.map((company) => (
              <motion.div
                key={company}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2 px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full"
              >
                <span className="text-sm text-gray-900 dark:text-white">{company}</span>
                <button
                  onClick={() => removeCompany(company)}
                  className="text-gray-500 hover:text-red-500 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Info Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-card p-6 mb-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800"
      >
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300">
              How Auto-Apply Works
            </h3>
            <div className="text-sm text-blue-800 dark:text-blue-300 space-y-2">
              <p>
                The AI agent scans job boards for positions matching your preferences and
                automatically submits applications on your behalf.
              </p>
              <p className="font-medium">Requirements:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Base resume uploaded</li>
                <li>Desired job titles specified</li>
                <li>Career preferences configured</li>
              </ul>
              <p className="font-medium mt-3">Safety Notes:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Applications are tailored to each job posting</li>
                <li>You can review all applications in your dashboard</li>
                <li>The agent respects daily limits and excluded companies</li>
                <li>You can pause auto-apply at any time</li>
              </ul>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Save Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex justify-end"
      >
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg flex items-center gap-2 font-medium transition-colors"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              Save Settings
            </>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
