import { NextResponse } from 'next/server';

/**
 * Auth callback – Firebase handles auth client-side via popup/redirect,
 * so this route simply redirects to the dashboard.
 */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}/dashboard`);
}
