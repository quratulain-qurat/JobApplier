import { NextRequest, NextResponse } from 'next/server';
import { getServerUser } from '@/lib/server-auth';
import { adminDb } from '@/lib/firebase-admin';
import { searchJobs } from '@/lib/serpapi';
import { calculateMatchScore } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { query, location, nextPageToken } = await request.json();

    // Get user profile for skill matching
    const profileSnap = await adminDb.collection('profiles').doc(user.uid).get();
    const profile = profileSnap.data() as Record<string, any> | undefined;  // eslint-disable-line @typescript-eslint/no-explicit-any

    const results = await searchJobs(query, location || 'United States', nextPageToken);

    // Calculate relevance scores and save to DB
    const jobsWithScores = results.jobs.map((job) => {
      const relevanceScore = calculateMatchScore(
        (profile?.skills as string[]) || [],
        `${job.title} ${job.description}`
      );

      return {
        user_id: user.uid,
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

    // Save jobs to Firestore
    const savedJobs = [];
    for (const job of jobsWithScores) {
      const docRef = await adminDb.collection('jobs').add({
        ...job,
        is_saved: false,
        applied_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      savedJobs.push({ id: docRef.id, ...job });
    }

    return NextResponse.json({
      jobs: savedJobs.length > 0 ? savedJobs : jobsWithScores,
      hasNextPage: results.hasNextPage,
      totalResults: results.totalResults,
      nextPageToken: results.nextPageToken,
    });
  } catch (error) {
    console.error('Job search error:', error);
    return NextResponse.json({ error: 'Failed to search jobs' }, { status: 500 });
  }
}
