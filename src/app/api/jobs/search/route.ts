import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { searchJobs } from '@/lib/serpapi';
import { calculateMatchScore } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { query, location, page = 0 } = await request.json();

    // Get user profile for skill matching
    const { data: profile } = await supabase
      .from('profiles')
      .select('skills, preferred_countries, work_preference')
      .eq('id', user.id)
      .single();

    const results = await searchJobs(query, location || 'United States', page);

    // Calculate relevance scores and save to DB
    const jobsWithScores = results.jobs.map((job) => {
      const relevanceScore = calculateMatchScore(
        profile?.skills || [],
        `${job.title} ${job.description}`
      );

      return {
        user_id: user.id,
        title: job.title,
        company: job.company,
        location: job.location,
        description: job.description,
        salary_range: job.salary,
        job_url: job.url,
        source: (job.source?.toLowerCase().includes('linkedin')
          ? 'linkedin'
          : job.source?.toLowerCase().includes('indeed')
          ? 'indeed'
          : job.source?.toLowerCase().includes('glassdoor')
          ? 'glassdoor'
          : 'other') as 'linkedin' | 'indeed' | 'glassdoor' | 'other',
        relevance_score: relevanceScore,
      };
    });

    // Sort by relevance
    jobsWithScores.sort((a, b) => b.relevance_score - a.relevance_score);

    // Upsert jobs into database
    if (jobsWithScores.length > 0) {
      const { data: savedJobs, error } = await supabase
        .from('jobs')
        .insert(jobsWithScores)
        .select();

      if (error) {
        console.error('Error saving jobs:', error);
      }

      return NextResponse.json({
        jobs: savedJobs || jobsWithScores,
        hasNextPage: results.hasNextPage,
        totalResults: results.totalResults,
      });
    }

    return NextResponse.json({ jobs: [], hasNextPage: false, totalResults: 0 });
  } catch (error) {
    console.error('Job search error:', error);
    return NextResponse.json({ error: 'Failed to search jobs' }, { status: 500 });
  }
}
