import { NextRequest, NextResponse } from 'next/server';
import { getServerUser } from '@/lib/server-auth';
import { adminDb } from '@/lib/firebase-admin';
import { generateResume, type ResumeProfile } from '@/lib/openai';

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { jobDescription } = body;

    // Get user profile
    const profileSnap = await adminDb.collection('profiles').doc(user.uid).get();
    const profile = profileSnap.data() as Record<string, any> | undefined;  // eslint-disable-line @typescript-eslint/no-explicit-any

    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    const resumeProfile: ResumeProfile = {
      name: profile.full_name || '',
      email: profile.email || '',
      phone: profile.phone || undefined,
      location: profile.location || undefined,
      skills: profile.skills || [],
      experience: (profile.work_experience || []).map((exp: Record<string, string>) => ({
        title: exp.title || '',
        company: exp.company || '',
        startDate: exp.start_date || '',
        endDate: exp.end_date || undefined,
        description: exp.description || '',
      })),
      education: (profile.education || []).map((edu: Record<string, string>) => ({
        degree: edu.degree || '',
        institution: edu.institution || '',
        graduationDate: edu.graduation_date || undefined,
      })),
      certifications: (profile.certifications || []).map((c: Record<string, string>) => c.name),
      links: [
        ...(profile.linkedin_url ? [{ label: 'LinkedIn', url: profile.linkedin_url }] : []),
        ...(profile.portfolio_url ? [{ label: 'Portfolio', url: profile.portfolio_url }] : []),
      ],
    };

    const generated = await generateResume(resumeProfile, jobDescription);
    return NextResponse.json(generated);
  } catch (error) {
    console.error('Resume generation error:', error);
    return NextResponse.json({ error: 'Failed to generate resume' }, { status: 500 });
  }
}
