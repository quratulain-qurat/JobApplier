import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const { email, password, fullName } = await request.json();

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Email, password, and full name are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Create user in Firebase Auth
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: true,
    });

    // Create the profile document in Firestore
    try {
      await adminDb.collection('profiles').doc(userRecord.uid).set({
        id: userRecord.uid,
        full_name: fullName,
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
    } catch (profileError) {
      console.error('Profile creation error:', profileError);
    }

    return NextResponse.json({
      message: 'Account created successfully',
      userId: userRecord.uid,
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
