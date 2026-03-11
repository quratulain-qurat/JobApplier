import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { cookies } from 'next/headers';

/**
 * POST – Create a session cookie from a Firebase ID token.
 *
 * After authenticating with Firebase (email or Google), the client POSTs here
 * with { idToken, fullName?, createProfile? }.
 *
 * This route:
 *  1. Verifies the Firebase ID token.
 *  2. Creates a session cookie (5 days).
 *  3. Optionally creates a Firestore profile document.
 *  4. Returns { success: true }.
 */
export async function POST(request: Request) {
  try {
    const { idToken, fullName, createProfile } = await request.json();

    if (!idToken) {
      return NextResponse.json({ error: 'ID token is required' }, { status: 400 });
    }

    // Verify the ID token
    const decoded = await adminAuth.verifyIdToken(idToken);
    const uid = decoded.uid;
    const email = decoded.email || '';

    // Create session cookie (5 days)
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days in ms
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });

    // Optionally create profile in Firestore
    if (createProfile) {
      const profileRef = adminDb.collection('profiles').doc(uid);
      const profileSnap = await profileRef.get();
      if (!profileSnap.exists) {
        await profileRef.set({
          id: uid,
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
    }

    const response = NextResponse.json({ success: true, userId: uid, email });

    response.cookies.set('session', sessionCookie, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 5, // 5 days in seconds
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (error) {
    console.error('Session API error:', error);
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}

/**
 * DELETE – Clear the session cookie (sign out).
 */
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
  return NextResponse.json({ success: true });
}
