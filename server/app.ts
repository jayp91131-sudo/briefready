import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AnalyzeRequestInput,
  AnalyzeRequestSchema,
  DraftBriefRequestInput,
  DraftBriefRequestSchema,
} from '../src/schemas/briefSchemas.js';
import { analyzeClientRequest, draftProjectBrief } from './geminiService.js';
import { createIpRateLimiter } from './rateLimit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export interface AppDependencies {
  analyzeFn?: (input: AnalyzeRequestInput) => Promise<unknown>;
  draftFn?: (input: DraftBriefRequestInput) => Promise<unknown>;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

function parseGeminiError(error: unknown): { status: number; message: string } {
  const errText = error instanceof Error ? error.message : String(error);
  if (errText.includes('API_KEY_INVALID') || errText.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message:
        'The AI analysis service is not configured on the server. Please check GEMINI_API_KEY.',
    };
  }
  if (errText.includes('RESOURCE_EXHAUSTED') || errText.includes('429')) {
    return {
      status: 429,
      message:
        'AI request quota has been temporarily reached. Please wait a moment and try again.',
    };
  }
  if (errText.includes('timed out')) {
    return {
      status: 504,
      message: errText,
    };
  }
  return {
    status: 500,
    message: errText || 'Unable to reach the analysis service right now.',
  };
}

export function createApp(deps: AppDependencies = {}) {
  const app = express();
  const analyzeFn = deps.analyzeFn ?? analyzeClientRequest;
  const draftFn = deps.draftFn ?? draftProjectBrief;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Handle malformed JSON request bodies cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Request payload exceeds the 256 KB limit.' });
      return;
    }
    next(err);
  });

  const aiLimiter = createIpRateLimiter({
    windowMs: deps.rateLimitWindowMs ?? 60_000,
    maxRequests: deps.rateLimitMax ?? 15,
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'briefready-api',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/download-project', (_req: Request, res: Response) => {
    const cwdZipPath = path.resolve(process.cwd(), 'exports', 'briefready-project.zip');
    const rootZipPath = path.resolve(ROOT_DIR, 'exports', 'briefready-project.zip');
    const zipPath = fs.existsSync(cwdZipPath) ? cwdZipPath : rootZipPath;
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project archive is not available.' });
      return;
    }
    res.download(zipPath, 'briefready-project.zip');
  });

  app.post('/api/analyze', aiLimiter, async (req: Request, res: Response) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Invalid analyze request payload.',
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    try {
      const result = await analyzeFn(parsed.data);
      res.json(result);
    } catch (error) {
      const { status, message } = parseGeminiError(error);
      console.error('Error in /api/analyze:', error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/draft-brief', aiLimiter, async (req: Request, res: Response) => {
    const parsed = DraftBriefRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Invalid draft brief request payload.',
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    try {
      const result = await draftFn(parsed.data);
      res.json(result);
    } catch (error) {
      const { status, message } = parseGeminiError(error);
      console.error('Error in /api/draft-brief:', error);
      res.status(status).json({ error: message });
    }
  });

  return app;
}
