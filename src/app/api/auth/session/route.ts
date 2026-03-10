import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Unified session endpoint.
 *
 * After authenticating with Firebase (email or Google), the client POSTs here
 * with { email, fullName?, createProfile? }.
 *
 * This route:
 *  1. Finds or creates the corresponding Supabase user (admin API).
 *  2. Generates a magic-link and immediately verifies it server-side via the
 *     Supabase Auth REST POST /auth/v1/verify endpoint to get real tokens.
 *  3. Sets the Supabase session cookies directly on the NextResponse so the
 *     middleware and all `getUser()` calls recognise the session.
 *  4. Returns { success: true } — the client just needs to hard-redirect.
 */
export async function POST(request: Request) {
  try {
    const { email, fullName, createProfile } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const admin = createAdminClient();

    // ── 1. Find or create user ──────────────────────────────────────
    const { data: existingUsers } = await admin.auth.admin.listUsers();
    let supabaseUser = existingUsers?.users?.find((u) => u.email === email);

    if (!supabaseUser) {
      const randomPassword = crypto.randomUUID() + crypto.randomUUID();
      const { data: newUser, error: createError } = await admin.auth.admin.createUser({
        email,
        password: randomPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName || email },
      });

      if (createError) {
        return NextResponse.json({ error: createError.message }, { status: 400 });
      }

      supabaseUser = newUser.user;

      if (createProfile) {
        await admin.from('profiles').insert({
          id: supabaseUser.id,
          full_name: fullName || email,
          email,
          onboarding_completed: false,
        });
      }
    }

    // ── 2. Generate magic-link ──────────────────────────────────────
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

    if (linkError || !linkData) {
      return NextResponse.json(
        { error: linkError?.message ?? 'Failed to generate session link' },
        { status: 500 },
      );
    }

    const tokenHash = linkData.properties?.hashed_token;

    // ── 3. Verify the magic-link server-side to get session tokens ──
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const verifyRes = await fetch(`${supabaseUrl}/auth/v1/verify`, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'magiclink', token_hash: tokenHash }),
    });

    if (!verifyRes.ok) {
      const err = await verifyRes.text();
      console.error('Verify failed:', verifyRes.status, err);
      return NextResponse.json(
        { error: 'Failed to verify session' },
        { status: 500 },
      );
    }

    const verifyJson = await verifyRes.json();
    const accessToken: string | undefined = verifyJson.access_token;
    const refreshToken: string | undefined = verifyJson.refresh_token;

    if (!accessToken || !refreshToken) {
      return NextResponse.json(
        { error: 'Failed to establish session tokens' },
        { status: 500 },
      );
    }

    // ── 4. Build session payload and set cookies on the response ────
    // The @supabase/ssr library stores the session as JSON in a cookie
    // named `sb-<project-ref>-auth-token`. If the value is too long it
    // chunks across `sb-<ref>-auth-token.0`, `.1`, etc.
    //
    // We extract the project ref from the Supabase URL and build the
    // cookie value to match what the SSR library expects.

    const projectRef = new URL(supabaseUrl).hostname.split('.')[0];
    const cookieName = `sb-${projectRef}-auth-token`;

    const sessionPayload = JSON.stringify({
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: verifyJson.token_type || 'bearer',
      expires_in: verifyJson.expires_in || 3600,
      expires_at: verifyJson.expires_at || Math.floor(Date.now() / 1000) + 3600,
      user: verifyJson.user,
    });

    const response = NextResponse.json({
      success: true,
      userId: supabaseUser.id,
      email,
    });

    // Cookie options matching @supabase/ssr defaults
    const cookieOptions = {
      path: '/',
      sameSite: 'lax' as const,
      httpOnly: false, // Supabase SSR browser client needs JS access
      maxAge: 60 * 60 * 24 * 365, // 1 year (matches @supabase/ssr)
      secure: process.env.NODE_ENV === 'production',
    };

    // The Supabase SSR chunker splits at ~3180 chars (URL-encoded).
    // Most sessions fit in a single cookie, but we handle chunking just in case.
    const MAX_CHUNK_SIZE = 3180;
    const encoded = encodeURIComponent(sessionPayload);

    if (encoded.length <= MAX_CHUNK_SIZE) {
      response.cookies.set(cookieName, sessionPayload, cookieOptions);
    } else {
      // Chunk the value
      let remaining = encoded;
      let i = 0;
      while (remaining.length > 0) {
        let chunk = remaining.slice(0, MAX_CHUNK_SIZE);
        // Don't break in the middle of a percent-encoded sequence
        const lastPercent = chunk.lastIndexOf('%');
        if (lastPercent > MAX_CHUNK_SIZE - 3) {
          chunk = chunk.slice(0, lastPercent);
        }
        response.cookies.set(
          `${cookieName}.${i}`,
          decodeURIComponent(chunk),
          cookieOptions,
        );
        remaining = remaining.slice(chunk.length);
        i++;
      }
    }

    return response;
  } catch (error) {
    console.error('Session API error:', error);
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
