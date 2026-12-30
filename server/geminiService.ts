import { GoogleGenAI } from '@google/genai';
import { getProjectTypeOption } from '../src/data/projectChecklists.js';
import {
  AnalyzeRequestInput,
  AnalyzeResponseSchema,
  DraftBriefRequestInput,
  DraftBriefResponseSchema,
  GeminiExtractionResponseSchema,
} from '../src/schemas/briefSchemas.js';
import {
  SemanticCheckCandidate,
  verifyExactQuotationServer,
  verifyRequirementsSemantics,
} from './evidenceVerifier.js';

const GEMINI_TIMEOUT_MS = 90000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY to your server environment.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timerId: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${GEMINI_TIMEOUT_MS / 1000}s.`));
    }, GEMINI_TIMEOUT_MS);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (
        attempt < maxRetries &&
        (msg.includes('503') || msg.includes('timeout') || msg.includes('ECONNRESET'))
      ) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function analyzeClientRequest(input: AnalyzeRequestInput) {
  const ai = getGeminiClient();
  const projectChecklist = getProjectTypeOption(input.projectType);

  const numberedLines = input.rawRequest
    .split(/\r?\n/)
    .map((line, idx) => `${String(idx + 1).padStart(2, '0')}: ${line}`)
    .join('\n');

  const systemInstruction = `You are a senior digital project strategist helping freelance web designers convert unstructured client messages into verified project briefs.

Selected Project Type: ${projectChecklist.label} (${projectChecklist.id})
Project-Type Checklist (flag absent items as "missing"):
${projectChecklist.checklist.map((item) => `- ${item}`).join('\n')}

Strict Rules:
1. Extract concrete requirements covering: Project Objectives, Pages & Deliverables, Features, Design Expectations, Content & Assets, Integrations, Budget, Deadline, Responsibilities, and Constraints.
2. ONLY apply checklist expectations relevant to "${projectChecklist.label}". Do NOT apply e-commerce checkout/SKU requirements to portfolio, business, or SaaS websites unless the client explicitly asked for them.
3. Classify each requirement strictly as:
   - "confirmed": Explicitly and unambiguously stated by the client.
   - "unclear": Vague, conflicting, or lacking decision-critical detail (e.g. "ASAP", "clean", "modern", "tight budget", "maybe").
   - "missing": Relevant checklist item absent from the client request.
4. For "confirmed" and "unclear" requirements, copy an EXACT verbatim substring from the original client request into sourceQuote (do NOT paraphrase or add ellipses). For "missing" requirements, set sourceQuote to "".
5. Produce 4 to 7 prioritised clarification questions ordered from highest risk ("high") to lower ("medium" / "low"), linking each to its requirementCode (e.g., "R-02") or "".
6. Keep requirement count focused and high-signal (8 to 14 items).`;

  const interaction = await callWithRetry(() =>
    withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction: systemInstruction,
        input: `Project Title: ${input.title}
Client Name: ${input.clientName}
Source Type: ${input.sourceType}
Project Type: ${projectChecklist.label}

Original Client Request (line-numbered for reference — do NOT include line prefixes in sourceQuote):
${numberedLines}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              requirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    category: { type: 'string' },
                    classification: {
                      type: 'string',
                      enum: ['confirmed', 'unclear', 'missing'],
                    },
                    rationale: { type: 'string' },
                    sourceQuote: { type: 'string' },
                  },
                  required: [
                    'title',
                    'category',
                    'classification',
                    'rationale',
                    'sourceQuote',
                  ],
                },
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    requirementCode: { type: 'string' },
                    question: { type: 'string' },
                    context: { type: 'string' },
                    priority: {
                      type: 'string',
                      enum: ['high', 'medium', 'low'],
                    },
                  },
                  required: ['requirementCode', 'question', 'context', 'priority'],
                },
              },
            },
            required: ['summary', 'requirements', 'questions'],
          },
        },
      }),
      'Requirement extraction',
    ),
  );

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('The analysis returned an empty response. Please try again.');
  }

  let jsonObj: unknown;
  try {
    jsonObj = JSON.parse(rawJson);
  } catch {
    throw new Error('The analysis returned malformed JSON. Please try again.');
  }

  const extractionParsed = GeminiExtractionResponseSchema.safeParse(jsonObj);
  if (!extractionParsed.success) {
    throw new Error('AI extraction output failed schema validation.');
  }

  // Check 1: Exact quotation verification
  const candidates: SemanticCheckCandidate[] = [];
  const staged = extractionParsed.data.requirements.map((req, index) => {
    const code = `R-${String(index + 1).padStart(2, '0')}`;
    const exact =
      req.classification === 'missing'
        ? {
            matched: false,
            matchedQuote: '',
            lineStart: 0,
            lineEnd: 0,
            label: 'Missing checklist item',
          }
        : verifyExactQuotationServer(input.rawRequest, req.sourceQuote);

    // If AI marked "confirmed" but quote could not be verified verbatim, downgrade to "unclear"
    const effectiveClassification =
      req.classification === 'confirmed' && !exact.matched
        ? 'unclear'
        : req.classification;

    candidates.push({
      code,
      title: req.title,
      classification: effectiveClassification,
      sourceQuote: exact.matchedQuote,
      exactMatched: exact.matched,
    });

    return {
      code,
      title: req.title,
      category: req.category,
      classification: effectiveClassification,
      rationale: req.rationale,
      sourceQuote: exact.matchedQuote,
      lineStart: exact.lineStart,
      lineEnd: exact.lineEnd,
      evidenceVerified: exact.matched,
    };
  });

  // Check 2: Separate Gemini semantic verification stage
  const semanticMap = await verifyRequirementsSemantics(
    ai,
    input.rawRequest,
    candidates,
    withTimeout,
  );

  const requirements = staged.map((item, index) => {
    const semantic = semanticMap.get(item.code) || {
      outcome: 'partially_supported' as const,
      explanation: 'Verification uncertain; designer review required.',
      requiresHumanReview: true,
    };

    // Contradicted or unsupported requirements cannot remain silently "confirmed"
    const finalClassification =
      item.classification === 'confirmed' &&
      (semantic.outcome === 'unsupported' || semantic.outcome === 'contradicted')
        ? 'unclear'
        : item.classification;

    return {
      ...item,
      classification: finalClassification,
      semanticStatus: semantic.outcome,
      semanticExplanation: semantic.explanation,
      requiresHumanReview: semantic.requiresHumanReview,
      // CRITICAL: Designer approval MUST always begin as false
      approved: false,
      designerNote: '',
      order: index + 1,
    };
  });

  const questions = extractionParsed.data.questions.map((q, index) => ({
    requirementCode: q.requirementCode,
    question: q.question,
    context: q.context,
    priority: q.priority,
    resolved: false,
    clientAnswer: '',
    order: index + 1,
  }));

  return AnalyzeResponseSchema.parse({
    summary: extractionParsed.data.summary,
    requirements,
    questions,
  });
}

export async function draftProjectBrief(input: DraftBriefRequestInput) {
  const ai = getGeminiClient();

  const approvedScoped = input.requirements.filter(
    (r) =>
      r.approved &&
      r.classification === 'confirmed' &&
      r.evidenceVerified &&
      r.semanticStatus !== 'unsupported' &&
      r.semanticStatus !== 'contradicted',
  );

  const pendingOrUnresolved = input.requirements.filter(
    (r) => !approvedScoped.includes(r),
  );

  const approvedText = approvedScoped
    .map(
      (r) =>
        `- [${r.code}] ${r.category}: ${r.title} | Evidence: "${r.sourceQuote}"${
          r.designerNote ? ` | Note: ${r.designerNote}` : ''
        }`,
    )
    .join('\n');

  const pendingText = pendingOrUnresolved
    .map(
      (r) =>
        `- [${r.code}] (${r.classification}, approved=${r.approved}, evidenceVerified=${r.evidenceVerified}) ${r.category}: ${r.title}${
          r.designerNote ? ` | Note: ${r.designerNote}` : ''
        }`,
    )
    .join('\n');

  const qText = input.questions
    .map(
      (q) =>
        `- [${q.priority.toUpperCase()}${q.resolved ? ', Resolved' : ', Open'}] ${q.question}${
          q.clientAnswer ? ` | Answer: ${q.clientAnswer}` : ''
        }`,
    )
    .join('\n');

  const interaction = await callWithRetry(() =>
    withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction: `You are a principal web design consultant writing a client-ready project brief in calm, clear editorial prose.

Strict Grounding Rules:
1. ONLY requirements listed under "Designer-Approved & Evidence-Verified Scope" may enter finalConfirmedScope. If none are approved yet, write "- No deliverables locked yet; all items remain pending designer approval and client confirmation."
2. All unapproved, unclear, or missing items MUST remain clearly marked as pending or "To be confirmed" in finalAssumptions / finalOpenQuestions.
3. NEVER invent budgets, launch dates, deliverables, or client decisions that are not explicitly present.
4. finalTimeline must mark any unconfirmed dates as "To be confirmed".
5. finalOpenQuestions must list ONLY unresolved questions (numbered "1. ..."). If all are resolved, write "All initial clarification questions have been resolved."`,
        input: `Project Title: ${input.title}
Client Name: ${input.clientName}
Current Summary: ${input.summary}

Designer-Approved & Evidence-Verified Scope:
${approvedText || 'None'}

Pending / Unapproved / Unresolved Items:
${pendingText || 'None'}

Clarification Questions:
${qText || 'None'}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              finalObjective: { type: 'string' },
              finalConfirmedScope: { type: 'string' },
              finalAssumptions: { type: 'string' },
              finalTimeline: { type: 'string' },
              finalOpenQuestions: { type: 'string' },
            },
            required: [
              'finalObjective',
              'finalConfirmedScope',
              'finalAssumptions',
              'finalTimeline',
              'finalOpenQuestions',
            ],
          },
        },
      }),
      'Brief drafting',
    ),
  );

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('Brief generation returned an empty response. Please try again.');
  }

  let jsonObj: unknown;
  try {
    jsonObj = JSON.parse(rawJson);
  } catch {
    throw new Error('Brief generation returned malformed JSON. Please try again.');
  }

  const parsed = DraftBriefResponseSchema.safeParse(jsonObj);
  if (!parsed.success) {
    throw new Error('Generated brief failed schema validation.');
  }

  return parsed.data;
}
