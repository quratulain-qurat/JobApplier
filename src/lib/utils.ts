import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge class names using clsx and tailwind-merge so that Tailwind utility
 * conflicts are resolved automatically.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a date value into a human-readable string.
 * Accepts Date objects, ISO strings, or Unix timestamps.
 */
export function formatDate(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = date instanceof Date ? date : new Date(date);

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };

  return d.toLocaleDateString('en-US', options ?? defaultOptions);
}

/**
 * Format a salary range into a readable string.
 *
 * @example formatSalary(80000, 120000)       // "$80,000 - $120,000"
 * @example formatSalary(80000, 120000, 'EUR') // "EUR 80,000 - EUR 120,000"
 * @example formatSalary(80000)                // "$80,000"
 */
export function formatSalary(
  min: number,
  max?: number,
  currency: string = 'USD'
): string {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });

  const formattedMin = formatter.format(min);

  if (max !== undefined && max !== min) {
    return `${formattedMin} - ${formatter.format(max)}`;
  }

  return formattedMin;
}

/**
 * Truncate a string to the given length, appending an ellipsis if truncated.
 */
export function truncate(str: string, length: number): string {
  if (str.length <= length) {
    return str;
  }
  return str.slice(0, length).trimEnd() + '...';
}

/**
 * Extract initials from a full name.
 *
 * @example getInitials('John Doe')     // "JD"
 * @example getInitials('Alice B. Cat') // "AC"
 */
export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase())
    .slice(0, 2)
    .join('');
}

/**
 * Async sleep helper.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculate a basic keyword-matching score (0-100) between a set of user
 * skills and a job description.
 *
 * The score is the percentage of user skills that appear (case-insensitive)
 * anywhere in the job description text.
 */
export function calculateMatchScore(
  userSkills: string[],
  jobDescription: string
): number {
  if (userSkills.length === 0) {
    return 0;
  }

  const descriptionLower = jobDescription.toLowerCase();

  const matchedCount = userSkills.filter((skill) =>
    descriptionLower.includes(skill.toLowerCase())
  ).length;

  return Math.round((matchedCount / userSkills.length) * 100);
}
