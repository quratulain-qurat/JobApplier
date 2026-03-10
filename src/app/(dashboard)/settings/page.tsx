'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Globe,
  Briefcase,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  Save,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

type WorkPreference = 'remote' | 'onsite' | 'hybrid';

interface UserProfile {
  id?: string;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
  portfolio_url: string;
  skills: string[];
  desired_job_titles: string[];
  preferred_countries: string[];
  work_preference: WorkPreference;
  salary_min: number;
  salary_max: number;
  salary_currency: string;
}

const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'SGD', 'CHF'];

export default function SettingsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('profile');
  const [profile, setProfile] = useState<UserProfile>({
    full_name: '',
    email: '',
    phone: '',
    location: '',
    linkedin_url: '',
    portfolio_url: '',
    skills: [],
    desired_job_titles: [],
    preferred_countries: [],
    work_preference: 'remote',
    salary_min: 0,
    salary_max: 0,
    salary_currency: 'USD',
  });

  // Tag inputs
  const [skillInput, setSkillInput] = useState('');
  const [jobTitleInput, setJobTitleInput] = useState('');
  const [countryInput, setCountryInput] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      if (data) {
        setProfile({
          id: data.id,
          full_name: data.full_name || '',
          email: user.email || '',
          phone: data.phone || '',
          location: data.location || '',
          linkedin_url: data.linkedin_url || '',
          portfolio_url: data.portfolio_url || '',
          skills: data.skills || [],
          desired_job_titles: data.desired_job_titles || [],
          preferred_countries: data.preferred_countries || [],
          work_preference: data.work_preference || 'remote',
          salary_min: data.salary_min || 0,
          salary_max: data.salary_max || 0,
          salary_currency: data.salary_currency || 'USD',
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('Failed to load profile');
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
        .from('profiles')
        .update({
          full_name: profile.full_name,
          phone: profile.phone,
          location: profile.location,
          linkedin_url: profile.linkedin_url,
          portfolio_url: profile.portfolio_url,
          skills: profile.skills,
          desired_job_titles: profile.desired_job_titles,
          preferred_countries: profile.preferred_countries,
          work_preference: profile.work_preference,
          salary_min: profile.salary_min,
          salary_max: profile.salary_max,
          salary_currency: profile.salary_currency,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const addTag = (type: 'skills' | 'desired_job_titles' | 'preferred_countries', value: string) => {
    const trimmed = value.trim();
    if (trimmed && !profile[type].includes(trimmed)) {
      setProfile({
        ...profile,
        [type]: [...profile[type], trimmed],
      });
    }
  };

  const removeTag = (type: 'skills' | 'desired_job_titles' | 'preferred_countries', value: string) => {
    setProfile({
      ...profile,
      [type]: profile[type].filter(item => item !== value),
    });
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone.'
    );
    if (!confirmed) return;

    const doubleConfirmed = window.confirm(
      'This will permanently delete all your data, applications, and settings. Are you absolutely sure?'
    );
    if (!doubleConfirmed) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Delete user data (cascade should handle related records)
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (error) throw error;

      // Sign out
      await supabase.auth.signOut();
      toast.success('Account deleted successfully');
      window.location.href = '/';
    } catch (error) {
      console.error('Error deleting account:', error);
      toast.error('Failed to delete account');
    }
  };

  const Section = ({
    id,
    title,
    icon: Icon,
    children,
  }: {
    id: string;
    title: string;
    icon: any;
    children: React.ReactNode;
  }) => {
    const isExpanded = expandedSection === id;
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card overflow-hidden"
      >
        <button
          onClick={() => toggleSection(id)}
          className="w-full p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h2>
          </div>
          {isExpanded ? (
            <ChevronUp className="h-5 w-5 text-gray-500" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-500" />
          )}
        </button>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="px-6 pb-6 space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
                {children}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  const InputField = ({
    label,
    icon: Icon,
    value,
    onChange,
    placeholder,
    type = 'text',
    disabled = false,
  }: {
    label: string;
    icon: any;
    value: string | number;
    onChange: (value: string) => void;
    placeholder?: string;
    type?: string;
    disabled?: boolean;
  }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );

  const TagInput = ({
    label,
    tags,
    inputValue,
    onInputChange,
    onAdd,
    onRemove,
    placeholder,
  }: {
    label: string;
    tags: string[];
    inputValue: string;
    onInputChange: (value: string) => void;
    onAdd: () => void;
    onRemove: (tag: string) => void;
    placeholder: string;
  }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {label}
      </label>
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), onAdd())}
          placeholder={placeholder}
          className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onAdd}
          type="button"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
        </motion.button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <motion.div
              key={tag}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 rounded-full"
            >
              <span className="text-sm text-blue-900 dark:text-blue-300">{tag}</span>
              <button
                onClick={() => onRemove(tag)}
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );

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
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your account settings and preferences
        </p>
      </motion.div>

      <div className="space-y-4">
        {/* Profile Information */}
        <Section id="profile" title="Profile Information" icon={User}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Full Name"
              icon={User}
              value={profile.full_name}
              onChange={(value) => setProfile({ ...profile, full_name: value })}
              placeholder="John Doe"
            />
            <InputField
              label="Email"
              icon={Mail}
              value={profile.email}
              onChange={() => {}}
              disabled={true}
            />
            <InputField
              label="Phone"
              icon={Phone}
              value={profile.phone}
              onChange={(value) => setProfile({ ...profile, phone: value })}
              placeholder="+1 (555) 123-4567"
            />
            <InputField
              label="Location"
              icon={MapPin}
              value={profile.location}
              onChange={(value) => setProfile({ ...profile, location: value })}
              placeholder="San Francisco, CA"
            />
            <InputField
              label="LinkedIn URL"
              icon={Linkedin}
              value={profile.linkedin_url}
              onChange={(value) => setProfile({ ...profile, linkedin_url: value })}
              placeholder="https://linkedin.com/in/johndoe"
            />
            <InputField
              label="Portfolio URL"
              icon={Globe}
              value={profile.portfolio_url}
              onChange={(value) => setProfile({ ...profile, portfolio_url: value })}
              placeholder="https://johndoe.com"
            />
          </div>
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              <span>Avatar upload coming soon</span>
            </div>
          </div>
        </Section>

        {/* Career Preferences */}
        <Section id="career" title="Career Preferences" icon={Briefcase}>
          <TagInput
            label="Skills"
            tags={profile.skills}
            inputValue={skillInput}
            onInputChange={setSkillInput}
            onAdd={() => {
              addTag('skills', skillInput);
              setSkillInput('');
            }}
            onRemove={(tag) => removeTag('skills', tag)}
            placeholder="e.g. JavaScript, React, Node.js"
          />
          <TagInput
            label="Desired Job Titles"
            tags={profile.desired_job_titles}
            inputValue={jobTitleInput}
            onInputChange={setJobTitleInput}
            onAdd={() => {
              addTag('desired_job_titles', jobTitleInput);
              setJobTitleInput('');
            }}
            onRemove={(tag) => removeTag('desired_job_titles', tag)}
            placeholder="e.g. Frontend Developer, React Engineer"
          />
          <TagInput
            label="Preferred Countries"
            tags={profile.preferred_countries}
            inputValue={countryInput}
            onInputChange={setCountryInput}
            onAdd={() => {
              addTag('preferred_countries', countryInput);
              setCountryInput('');
            }}
            onRemove={(tag) => removeTag('preferred_countries', tag)}
            placeholder="e.g. United States, Canada, United Kingdom"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Work Preference
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(['remote', 'onsite', 'hybrid'] as WorkPreference[]).map((pref) => (
                <motion.button
                  key={pref}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setProfile({ ...profile, work_preference: pref })}
                  className={`p-3 rounded-lg border-2 transition-all capitalize ${
                    profile.work_preference === pref
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {pref}
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Salary Expectations
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                  Minimum
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="number"
                    value={profile.salary_min}
                    onChange={(e) =>
                      setProfile({ ...profile, salary_min: parseInt(e.target.value) || 0 })
                    }
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                  Maximum
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="number"
                    value={profile.salary_max}
                    onChange={(e) =>
                      setProfile({ ...profile, salary_max: parseInt(e.target.value) || 0 })
                    }
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                  Currency
                </label>
                <select
                  value={profile.salary_currency}
                  onChange={(e) => setProfile({ ...profile, salary_currency: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {currencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </Section>

        {/* Account */}
        <Section id="account" title="Account" icon={AlertCircle}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <div className="text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800/50 px-4 py-3 rounded-lg">
                {profile.email}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => toast.info('Password change feature coming soon')}
                className="w-full md:w-auto px-6 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-colors"
              >
                Change Password
              </motion.button>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                Danger Zone
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDeleteAccount}
                className="w-full md:w-auto px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center gap-2 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </motion.button>
            </div>
          </div>
        </Section>
      </div>

      {/* Save Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end mt-8"
      >
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          disabled={saving}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg flex items-center gap-2 font-medium transition-colors shadow-lg"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              Save All Settings
            </>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
