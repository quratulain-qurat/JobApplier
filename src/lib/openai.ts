import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const MODEL = 'gpt-4o-mini';
const EMBEDDING_MODEL = 'text-embedding-3-small';

// ---------------------------------------------------------------------------
// Retry helper for 429 rate-limit errors
// ---------------------------------------------------------------------------

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      const status = (err as { status?: number }).status;
      if (status === 429 && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
  throw new Error('Max retries exceeded');
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ResumeProfile {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills: string[];
  experience: {
    title: string;
    company: string;
    startDate: string;
    endDate?: string;
    description: string;
  }[];
  education: {
    degree: string;
    institution: string;
    graduationDate?: string;
  }[];
  certifications?: string[];
  links?: { label: string; url: string }[];
}

export interface GeneratedResume {
  summary: string;
  skills: string[];
  experience: {
    title: string;
    company: string;
    startDate: string;
    endDate?: string;
    bullets: string[];
  }[];
  education: {
    degree: string;
    institution: string;
    graduationDate?: string;
  }[];
}

export interface ATSScore {
  score: number;
  feedback: string[];
  missingKeywords: string[];
  suggestions: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a structured resume JSON tailored to an optional job description.
 */
export async function generateResume(
  profile: ResumeProfile,
  jobDescription?: string
): Promise<GeneratedResume> {
  const systemPrompt = `You are an expert resume writer. Given a candidate profile${
    jobDescription ? ' and a target job description' : ''
  }, produce a polished, ATS-optimized resume in JSON format. Focus on strong action verbs, quantifiable achievements, and relevant keywords.`;

  const userPrompt = [
    'Candidate profile:',
    JSON.stringify(profile, null, 2),
    ...(jobDescription
      ? ['\nTarget job description:', jobDescription]
      : []),
    '\nReturn ONLY valid JSON matching this schema:',
    '{ "summary": string, "skills": string[], "experience": [{ "title": string, "company": string, "startDate": string, "endDate"?: string, "bullets": string[] }], "education": [{ "degree": string, "institution": string, "graduationDate"?: string }] }',
  ].join('\n');

  const response = await withRetry(() =>
    openai.chat.completions.create({
      model: MODEL,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })
  );

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned an empty response when generating the resume.');
  }

  return JSON.parse(content) as GeneratedResume;
}

/**
 * Generate a professional cover letter tailored to a specific job.
 */
export async function generateCoverLetter(
  profile: ResumeProfile,
  job: { title: string; company: string; description: string }
): Promise<string> {
  const systemPrompt =
    'You are an expert cover letter writer. Write a concise, compelling cover letter ' +
    'tailored to the job. Use a professional yet personable tone. Keep it under 400 words.';

  const userPrompt = [
    'Candidate profile:',
    JSON.stringify(profile, null, 2),
    '\nJob details:',
    `Title: ${job.title}`,
    `Company: ${job.company}`,
    `Description: ${job.description}`,
    '\nWrite the cover letter in plain text (no markdown).',
  ].join('\n');

  const response = await withRetry(() =>
    openai.chat.completions.create({
      model: MODEL,
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })
  );

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned an empty response when generating the cover letter.');
  }

  return content.trim();
}

/**
 * Score a resume against a job description for ATS compatibility (0-100).
 */
export async function scoreResume(
  resumeContent: string,
  jobDescription: string
): Promise<ATSScore> {
  const systemPrompt =
    'You are an ATS (Applicant Tracking System) expert. Analyze the resume against the job ' +
    'description and return a JSON object with: "score" (0-100), "feedback" (array of strengths), ' +
    '"missingKeywords" (array of important keywords missing from the resume), and "suggestions" ' +
    '(array of actionable improvement tips).';

  const userPrompt = [
    'Resume content:',
    resumeContent,
    '\nJob description:',
    jobDescription,
    '\nReturn ONLY valid JSON.',
  ].join('\n');

  const response = await withRetry(() =>
    openai.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })
  );

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned an empty response when scoring the resume.');
  }

  return JSON.parse(content) as ATSScore;
}

/**
 * Generate an embedding vector for the given text using text-embedding-3-small.
 */
export async function getEmbedding(text: string): Promise<number[]> {
  const input = text.replace(/\n/g, ' ').trim();
  if (!input) {
    throw new Error('Cannot generate an embedding for empty text.');
  }

  const response = await withRetry(() =>
    openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input,
    })
  );

  return response.data[0].embedding;
}

export { openai };
