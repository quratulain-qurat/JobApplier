import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const { idToken, email, fullName } = await request.json();

    if (!idToken || !email) {
      return NextResponse.json(
        { error: 'ID token and email are required' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Check if user already exists
    const { data: existingUsers } = await admin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find((u) => u.email === email);

    let userId: string;

    if (existingUser) {
      userId = existingUser.id;
    } else {
      // Create a new user with a random password (Google-only auth)
      const randomPassword = crypto.randomUUID() + crypto.randomUUID();
      const { data: authData, error: authError } = await admin.auth.admin.createUser({
        email,
        password: randomPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 });
      }

      userId = authData.user.id;

      // Create profile
      await admin.from('profiles').insert({
        id: userId,
        full_name: fullName,
        email,
        onboarding_completed: false,
      });
    }

    // Generate a magic link / session for the user
    // Use admin to generate a link that auto-signs them in
    const { data: linkData, error: linkError } =
      await admin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      });

    if (linkError || !linkData) {
      return NextResponse.json(
        { error: linkError?.message ?? 'Failed to generate session' },
        { status: 500 }
      );
    }

    // Return the hashed token so the client can verify it
    const token_hash = linkData.properties?.hashed_token;

    return NextResponse.json({
      message: 'Google sign-in successful',
      userId,
      email,
      token_hash,
    });
  } catch (error) {
    console.error('Google auth error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
