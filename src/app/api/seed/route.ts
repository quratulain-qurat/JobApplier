import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

const DEMO_EMAIL = 'demo@jobapplier.app';
const DEMO_PASSWORD = 'Demo@12345';
const DEMO_NAME = 'Alex Johnson';

export async function POST() {
  try {
    const admin = createAdminClient();

    // Check if demo user already exists
    const { data: existingUsers } = await admin.auth.admin.listUsers();
    let userId: string;
    const existing = existingUsers?.users?.find((u) => u.email === DEMO_EMAIL);

    if (existing) {
      userId = existing.id;
      // Update password in case it was changed
      await admin.auth.admin.updateUserById(userId, { password: DEMO_PASSWORD });
    } else {
      // Create demo user
      const { data: authData, error: authError } = await admin.auth.admin.createUser({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: DEMO_NAME },
      });

      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 });
      }
      userId = authData.user.id;
    }

    // Upsert profile
    await admin.from('profiles').upsert({
      id: userId,
      full_name: DEMO_NAME,
      email: DEMO_EMAIL,
      phone: '+1 (555) 123-4567',
      location: 'San Francisco, CA',
      linkedin_url: 'https://linkedin.com/in/alexjohnson',
      portfolio_url: 'https://alexjohnson.dev',
      skills: ['React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL', 'AWS', 'Docker', 'GraphQL', 'Next.js', 'TailwindCSS'],
      education: [
        {
          institution: 'Stanford University',
          degree: 'M.S.',
          field: 'Computer Science',
          start_date: '2018-09',
          end_date: '2020-06',
        },
        {
          institution: 'UC Berkeley',
          degree: 'B.S.',
          field: 'Computer Engineering',
          start_date: '2014-09',
          end_date: '2018-05',
        },
      ],
      work_experience: [
        {
          company: 'Meta',
          title: 'Senior Frontend Engineer',
          location: 'Menlo Park, CA',
          start_date: '2022-03',
          end_date: null,
          is_current: true,
          description: 'Leading development of internal productivity tools.',
          achievements: [
            'Led migration of legacy codebase to React 18 + TypeScript',
            'Reduced page load time by 40% through code splitting',
            'Mentored 5 junior engineers',
          ],
        },
        {
          company: 'Stripe',
          title: 'Frontend Engineer',
          location: 'San Francisco, CA',
          start_date: '2020-07',
          end_date: '2022-02',
          is_current: false,
          description: 'Built and maintained merchant-facing dashboard components.',
          achievements: [
            'Shipped new payments analytics dashboard used by 100K+ merchants',
            'Implemented accessibility improvements achieving WCAG 2.1 AA compliance',
          ],
        },
      ],
      certifications: [
        { name: 'AWS Solutions Architect Associate', issuer: 'Amazon Web Services', date: '2023-01' },
        { name: 'Google Cloud Professional Developer', issuer: 'Google', date: '2022-06' },
      ],
      desired_job_titles: ['Senior Frontend Engineer', 'Full Stack Engineer', 'Staff Engineer'],
      preferred_countries: ['United States', 'Canada', 'United Kingdom'],
      work_preference: 'remote',
      salary_min: 180000,
      salary_max: 250000,
      salary_currency: 'USD',
      onboarding_completed: true,
    });

    // Clean existing data for this user
    await admin.from('applications').delete().eq('user_id', userId);
    await admin.from('jobs').delete().eq('user_id', userId);
    await admin.from('notifications').delete().eq('user_id', userId);
    await admin.from('resumes').delete().eq('user_id', userId);
    await admin.from('analytics_events').delete().eq('user_id', userId);

    // Seed jobs
    const jobsData = [
      {
        user_id: userId,
        title: 'Senior Frontend Engineer',
        company: 'Google',
        location: 'Mountain View, CA (Remote)',
        description: 'Join the Google Workspace team to build next-generation collaboration tools used by millions.',
        salary_range: '$190,000 - $260,000',
        job_url: 'https://careers.google.com',
        source: 'linkedin' as const,
        job_type: 'remote' as const,
        relevance_score: 95,
        is_saved: true,
      },
      {
        user_id: userId,
        title: 'Staff Software Engineer',
        company: 'Netflix',
        location: 'Los Gatos, CA',
        description: 'Build the streaming platform that entertains 250M+ subscribers worldwide.',
        salary_range: '$250,000 - $380,000',
        job_url: 'https://jobs.netflix.com',
        source: 'linkedin' as const,
        job_type: 'hybrid' as const,
        relevance_score: 88,
        is_saved: true,
      },
      {
        user_id: userId,
        title: 'Full Stack Engineer',
        company: 'Vercel',
        location: 'Remote',
        description: 'Work on Next.js and the Vercel platform, shaping the future of web development.',
        salary_range: '$180,000 - $240,000',
        job_url: 'https://vercel.com/careers',
        source: 'indeed' as const,
        job_type: 'remote' as const,
        relevance_score: 92,
        is_saved: false,
      },
      {
        user_id: userId,
        title: 'Senior React Engineer',
        company: 'Shopify',
        location: 'Remote (US/Canada)',
        description: 'Help merchants succeed by building world-class commerce experiences.',
        salary_range: '$170,000 - $230,000',
        job_url: 'https://shopify.com/careers',
        source: 'glassdoor' as const,
        job_type: 'remote' as const,
        relevance_score: 85,
        is_saved: false,
      },
      {
        user_id: userId,
        title: 'Frontend Platform Engineer',
        company: 'Airbnb',
        location: 'San Francisco, CA',
        description: 'Build the frontend infrastructure that powers the Airbnb marketplace.',
        salary_range: '$200,000 - $280,000',
        job_url: 'https://careers.airbnb.com',
        source: 'linkedin' as const,
        job_type: 'hybrid' as const,
        relevance_score: 82,
        is_saved: true,
      },
      {
        user_id: userId,
        title: 'Senior TypeScript Engineer',
        company: 'Figma',
        location: 'San Francisco, CA (Hybrid)',
        description: 'Build collaborative design tools that empower creative teams worldwide.',
        salary_range: '$185,000 - $260,000',
        job_url: 'https://figma.com/careers',
        source: 'linkedin' as const,
        job_type: 'hybrid' as const,
        relevance_score: 90,
        is_saved: false,
      },
      {
        user_id: userId,
        title: 'Senior Software Engineer - Frontend',
        company: 'Datadog',
        location: 'New York, NY (Remote)',
        description: 'Build monitoring and observability dashboards used by engineering teams globally.',
        salary_range: '$175,000 - $245,000',
        job_url: 'https://careers.datadoghq.com',
        source: 'indeed' as const,
        job_type: 'remote' as const,
        relevance_score: 78,
        is_saved: false,
      },
      {
        user_id: userId,
        title: 'Lead Frontend Engineer',
        company: 'Notion',
        location: 'San Francisco, CA',
        description: 'Lead the frontend team building the all-in-one workspace.',
        salary_range: '$210,000 - $290,000',
        job_url: 'https://notion.so/careers',
        source: 'linkedin' as const,
        job_type: 'hybrid' as const,
        relevance_score: 87,
        is_saved: true,
      },
    ];

    const { data: insertedJobs, error: jobsError } = await admin
      .from('jobs')
      .insert(jobsData)
      .select();

    if (jobsError || !insertedJobs) {
      return NextResponse.json({ error: 'Failed to seed jobs: ' + jobsError?.message }, { status: 500 });
    }

    // Seed applications with various statuses
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

    const applicationsData = [
      {
        user_id: userId,
        job_id: insertedJobs[0].id, // Google
        status: 'interview' as const,
        notes: 'Had first phone screen. Technical round scheduled for next week.',
        applied_at: daysAgo(14),
        interview_date: new Date(now.getTime() + 3 * 86400000).toISOString(),
        timeline: [
          { status: 'saved', date: daysAgo(18), note: 'Found on LinkedIn' },
          { status: 'applied', date: daysAgo(14), note: 'Applied via company portal' },
          { status: 'viewed', date: daysAgo(10), note: 'Application viewed by recruiter' },
          { status: 'interview', date: daysAgo(5), note: 'Phone screen scheduled' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[1].id, // Netflix
        status: 'offer' as const,
        notes: 'Received offer! $320K TC. Need to decide by end of week.',
        applied_at: daysAgo(30),
        timeline: [
          { status: 'saved', date: daysAgo(35) },
          { status: 'applied', date: daysAgo(30), note: 'Applied via referral' },
          { status: 'viewed', date: daysAgo(25) },
          { status: 'interview', date: daysAgo(18), note: 'Technical interviews completed' },
          { status: 'offer', date: daysAgo(2), note: 'Offer received - $320K TC' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[2].id, // Vercel
        status: 'applied' as const,
        notes: 'Applied through Next.js community referral.',
        applied_at: daysAgo(5),
        timeline: [
          { status: 'saved', date: daysAgo(7) },
          { status: 'applied', date: daysAgo(5), note: 'Applied via referral' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[3].id, // Shopify
        status: 'viewed' as const,
        notes: 'Recruiter viewed my application.',
        applied_at: daysAgo(10),
        timeline: [
          { status: 'saved', date: daysAgo(12) },
          { status: 'applied', date: daysAgo(10) },
          { status: 'viewed', date: daysAgo(7), note: 'Application viewed' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[4].id, // Airbnb
        status: 'rejected' as const,
        notes: 'Position filled internally.',
        applied_at: daysAgo(25),
        timeline: [
          { status: 'saved', date: daysAgo(28) },
          { status: 'applied', date: daysAgo(25) },
          { status: 'viewed', date: daysAgo(20) },
          { status: 'rejected', date: daysAgo(8), note: 'Position filled internally' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[5].id, // Figma
        status: 'interview' as const,
        notes: 'System design round coming up.',
        applied_at: daysAgo(12),
        interview_date: new Date(now.getTime() + 5 * 86400000).toISOString(),
        timeline: [
          { status: 'saved', date: daysAgo(15) },
          { status: 'applied', date: daysAgo(12) },
          { status: 'viewed', date: daysAgo(9) },
          { status: 'interview', date: daysAgo(4), note: 'Passed phone screen, system design next' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[6].id, // Datadog
        status: 'saved' as const,
        notes: null,
        applied_at: null,
        timeline: [
          { status: 'saved', date: daysAgo(2), note: 'Interesting role, review later' },
        ],
      },
      {
        user_id: userId,
        job_id: insertedJobs[7].id, // Notion
        status: 'applied' as const,
        notes: 'Strong match with my background. Fingers crossed.',
        applied_at: daysAgo(3),
        timeline: [
          { status: 'saved', date: daysAgo(5) },
          { status: 'applied', date: daysAgo(3), note: 'Applied through website' },
        ],
      },
    ];

    const { error: appsError } = await admin.from('applications').insert(applicationsData);
    if (appsError) {
      return NextResponse.json({ error: 'Failed to seed applications: ' + appsError.message }, { status: 500 });
    }

    // Seed notifications
    const notificationsData = [
      {
        user_id: userId,
        title: 'New Interview Scheduled',
        message: 'Your interview with Google for Senior Frontend Engineer has been scheduled.',
        type: 'interview',
        is_read: false,
        link: '/applications',
      },
      {
        user_id: userId,
        title: 'Offer Received!',
        message: 'Congratulations! Netflix has extended an offer for Staff Software Engineer.',
        type: 'offer',
        is_read: false,
        link: '/applications',
      },
      {
        user_id: userId,
        title: 'Application Viewed',
        message: 'Your application at Shopify has been viewed by a recruiter.',
        type: 'status_update',
        is_read: false,
        link: '/applications',
      },
      {
        user_id: userId,
        title: 'New Job Match',
        message: '3 new jobs matching your preferences were found.',
        type: 'job_match',
        is_read: true,
        link: '/jobs',
      },
      {
        user_id: userId,
        title: 'Resume Score Updated',
        message: 'Your resume ATS score has been updated to 87/100.',
        type: 'resume',
        is_read: true,
        link: '/resume-builder',
      },
      {
        user_id: userId,
        title: 'Application Rejected',
        message: 'Unfortunately, your application at Airbnb was not selected.',
        type: 'rejection',
        is_read: false,
        link: '/applications',
      },
    ];

    await admin.from('notifications').insert(notificationsData);

    // Seed a resume
    await admin.from('resumes').insert({
      user_id: userId,
      title: 'Senior Frontend Engineer Resume',
      content: {
        personal: {
          name: DEMO_NAME,
          email: DEMO_EMAIL,
          phone: '+1 (555) 123-4567',
          location: 'San Francisco, CA',
          linkedin: 'https://linkedin.com/in/alexjohnson',
          portfolio: 'https://alexjohnson.dev',
        },
        summary: 'Senior Frontend Engineer with 6+ years of experience building high-performance web applications at scale. Expert in React, TypeScript, and modern frontend architectures. Proven track record of leading teams and delivering user-facing products to millions of users.',
        experience: [
          {
            company: 'Meta',
            title: 'Senior Frontend Engineer',
            location: 'Menlo Park, CA',
            start_date: '2022-03',
            end_date: null,
            is_current: true,
            description: 'Leading development of internal productivity tools.',
            achievements: [
              'Led migration of legacy codebase to React 18 + TypeScript',
              'Reduced page load time by 40% through code splitting',
              'Mentored 5 junior engineers',
            ],
          },
          {
            company: 'Stripe',
            title: 'Frontend Engineer',
            location: 'San Francisco, CA',
            start_date: '2020-07',
            end_date: '2022-02',
            is_current: false,
            description: 'Built and maintained merchant-facing dashboard components.',
            achievements: [
              'Shipped new payments analytics dashboard used by 100K+ merchants',
              'Implemented accessibility improvements achieving WCAG 2.1 AA compliance',
            ],
          },
        ],
        education: [
          { institution: 'Stanford University', degree: 'M.S.', field: 'Computer Science', start_date: '2018-09', end_date: '2020-06' },
          { institution: 'UC Berkeley', degree: 'B.S.', field: 'Computer Engineering', start_date: '2014-09', end_date: '2018-05' },
        ],
        skills: ['React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL', 'AWS', 'Docker', 'GraphQL', 'Next.js', 'TailwindCSS'],
        certifications: [
          { name: 'AWS Solutions Architect Associate', issuer: 'Amazon Web Services', date: '2023-01' },
        ],
      },
      template: 'professional',
      is_base: true,
      ats_score: 87,
    });

    // Seed analytics events
    const analyticsData = [];
    for (let i = 30; i >= 0; i--) {
      const date = daysAgo(i);
      // Application events
      if (i % 3 === 0) {
        analyticsData.push({
          user_id: userId,
          event_type: 'application_sent',
          metadata: { job_title: 'Software Engineer', company: 'Tech Co' },
          created_at: date,
        });
      }
      // Response events
      if (i % 5 === 0 && i > 0) {
        analyticsData.push({
          user_id: userId,
          event_type: 'response_received',
          metadata: { status: 'viewed' },
          created_at: date,
        });
      }
      // Interview events
      if (i % 10 === 0 && i > 0) {
        analyticsData.push({
          user_id: userId,
          event_type: 'interview_scheduled',
          metadata: { company: 'Big Tech' },
          created_at: date,
        });
      }
    }
    // Add the offer event
    analyticsData.push({
      user_id: userId,
      event_type: 'offer_received',
      metadata: { company: 'Netflix', salary: '$320K TC' },
      created_at: daysAgo(2),
    });

    await admin.from('analytics_events').insert(analyticsData);

    // Seed auto apply settings
    await admin.from('auto_apply_settings').upsert({
      user_id: userId,
      mode: 'approval' as const,
      daily_limit: 15,
      is_active: true,
      excluded_companies: ['Oracle', 'IBM'],
    });

    return NextResponse.json({
      message: 'Demo data seeded successfully',
      credentials: {
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { error: 'Failed to seed data: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}
