import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const { idToken, email, fullName } = await request.json();

    if (!idToken || !email) {
      return NextResponse.json(
        { error: 'ID token and email are required' },
        { status: 400 }
      );
    }

    // Verify the Firebase ID token
    const decoded = await adminAuth.verifyIdToken(idToken);
    const userId = decoded.uid;

    // Ensure profile exists in Firestore
    const profileRef = adminDb.collection('profiles').doc(userId);
    const profileSnap = await profileRef.get();

    if (!profileSnap.exists) {
      await profileRef.set({
        id: userId,
        full_name: fullName || email,
        email,
        phone: null,
        location: null,
        linkedin_url: null,
        portfolio_url: null,
        skills: [],
        education: [],
        work_experience: [],
        certifications: [],
        desired_job_titles: [],
        preferred_countries: [],
        work_preference: 'remote',
        salary_min: null,
        salary_max: null,
        salary_currency: 'USD',
        onboarding_completed: false,
        avatar_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      message: 'Google sign-in successful',
      userId,
      email,
    });
  } catch (error) {
    console.error('Google auth error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
