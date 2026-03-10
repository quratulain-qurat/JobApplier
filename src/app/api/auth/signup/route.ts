import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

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

    const admin = createAdminClient();

    // Create user with admin client (auto-confirms email)
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    // Create the profile row
    const { error: profileError } = await admin.from('profiles').insert({
      id: authData.user.id,
      full_name: fullName,
      email,
      onboarding_completed: false,
    });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // User is already created, so we continue - profile can be created at onboarding
    }

    return NextResponse.json({
      message: 'Account created successfully',
      userId: authData.user.id,
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
