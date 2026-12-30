import {
  AnalyzeResponseSchema,
  DraftBriefResponseSchema,
} from '../schemas/briefSchemas';
import {
  AnalyzeResponse,
  ClientQuestion,
  DraftBriefResponse,
  ProjectType,
  Requirement,
  SourceType,
} from '../types';

/**
 * Custom error class for HTTP/JSON API failures.
 */
export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export interface AnalyzeRequestPayload {
  title: string;
  clientName: string;
  sourceType: SourceType;
  projectType: ProjectType;
  rawRequest: string;
}

export interface DraftBriefRequestPayload {
  title: string;
  clientName: string;
  summary: string;
  requirements: Requirement[];
  questions: ClientQuestion[];
}

const DEFAULT_TIMEOUT_MS = 120000;

/**
 * Reusable Fetch API helper with JSON serialization, timeout via AbortController,
 * and structured error handling for future backend integration.
 */
export async function fetchJson<TResponse>(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<TResponse> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorMessage =
        (data && typeof data === 'object' && 'error' in data && String(data.error)) ||
        `Request failed with HTTP ${response.status}`;
      throw new ApiError(errorMessage, response.status, data);
    }

    return data as TResponse;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408);
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Network error occurred.',
      0,
    );
  } finally {
    window.clearTimeout(timerId);
  }
}

/**
 * Service methods for BriefReady JSON endpoints.
 */
export const briefApiService = {
  async analyzeRequest(payload: AnalyzeRequestPayload): Promise<AnalyzeResponse> {
    const raw = await fetchJson<unknown>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const parsed = AnalyzeResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError('Server returned an unexpected analysis payload.', 502);
    }
    return parsed.data as AnalyzeResponse;
  },

  async draftFinalBrief(payload: DraftBriefRequestPayload): Promise<DraftBriefResponse> {
    const raw = await fetchJson<unknown>('/api/draft-brief', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const parsed = DraftBriefResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError('Server returned an unexpected brief payload.', 502);
    }
    return parsed.data;
  },
};
