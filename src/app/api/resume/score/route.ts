import { NextRequest, NextResponse } from 'next/server';
import { getServerUser } from '@/lib/server-auth';
import { scoreResume } from '@/lib/openai';

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { resumeContent, jobDescription } = await request.json();
    if (!resumeContent || !jobDescription) {
      return NextResponse.json({ error: 'Missing resumeContent or jobDescription' }, { status: 400 });
    }

    const score = await scoreResume(resumeContent, jobDescription);
    return NextResponse.json(score);
  } catch (error) {
    console.error('Resume scoring error:', error);
    return NextResponse.json({ error: 'Failed to score resume' }, { status: 500 });
  }
}
