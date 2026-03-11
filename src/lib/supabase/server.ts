// This file is kept for backward compatibility.
// Server-side auth is now handled via Firebase session cookies.
// See @/lib/server-auth for the actual implementation.
export { getServerUser as createServerSupabaseClient } from '@/lib/server-auth';
