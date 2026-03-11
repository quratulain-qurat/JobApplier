// ---------------------------------------------------------------------------
// SerpAPI Google Jobs integration
// ---------------------------------------------------------------------------

const SERPAPI_BASE_URL = 'https://serpapi.com/search.json';

export interface JobResult {
  title: string;
  company: string;
  location: string;
  description: string;
  salary: string | null;
  url: string | null;
  source: string | null;
  job_type: string | null;
  posted_at: string | null;
}

export interface JobSearchResponse {
  jobs: JobResult[];
  hasNextPage: boolean;
  totalResults: number;
  nextPageToken?: string;
}

/**
 * Search for jobs using the SerpAPI Google Jobs engine.
 *
 * @param query          - Search query, e.g. "Software Engineer"
 * @param location       - Location filter, e.g. "New York, NY"
 * @param nextPageToken  - Token for pagination (returned from previous search)
 */
export async function searchJobs(
  query: string,
  location: string,
  nextPageToken?: string
): Promise<JobSearchResponse> {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) {
    throw new Error('Missing SERPAPI_KEY environment variable.');
  }

  const params = new URLSearchParams({
    engine: 'google_jobs',
    q: query,
    location,
    api_key: apiKey,
  });

  if (nextPageToken) {
    params.set('next_page_token', nextPageToken);
  }

  const response = await fetch(`${SERPAPI_BASE_URL}?${params.toString()}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`SerpAPI request failed (${response.status}): ${body}`);
  }

  const data = await response.json();

  const jobsRaw: Record<string, unknown>[] = data.jobs_results ?? [];

  const jobs: JobResult[] = jobsRaw.map((job: Record<string, unknown>) => {
    const extensions = Array.isArray(job.detected_extensions)
      ? (job.detected_extensions as Record<string, unknown>[])[0] ?? {}
      : (job.detected_extensions as Record<string, unknown>) ?? {};

    // SerpAPI may include salary info in different locations depending on the listing.
    const salary =
      (extensions.salary as string | undefined) ??
      (job.salary as string | undefined) ??
      null;

    // Apply links provide the direct application URL when available.
    const applyLinks = Array.isArray(job.apply_options)
      ? (job.apply_options as Record<string, unknown>[])
      : [];
    const url =
      (applyLinks[0]?.link as string | undefined) ??
      (job.share_link as string | undefined) ??
      (job.link as string | undefined) ??
      null;

    const source =
      (applyLinks[0]?.title as string | undefined) ??
      (job.via as string | undefined) ??
      null;

    return {
      title: (job.title as string) ?? '',
      company: (job.company_name as string) ?? '',
      location: (job.location as string) ?? '',
      description: (job.description as string) ?? '',
      salary,
      url,
      source,
      job_type: (extensions.schedule_type as string | undefined) ?? null,
      posted_at: (extensions.posted_at as string | undefined) ?? null,
    };
  });

  // SerpAPI signals more results via the serpapi_pagination object.
  const paginationToken = data.serpapi_pagination?.next_page_token as string | undefined;
  const hasNextPage = Boolean(paginationToken);

  return {
    jobs,
    hasNextPage,
    totalResults: jobs.length + (nextPageToken ? 10 : 0), // estimate
    nextPageToken: paginationToken,
  };
}
