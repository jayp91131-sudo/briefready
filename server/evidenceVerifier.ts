import { GoogleGenAI } from '@google/genai';
import {
  ClassificationSchema,
  GeminiSemanticResponseSchema,
  SemanticOutcome,
} from '../src/schemas/briefSchemas.js';
import { z } from 'zod';

export interface ServerExactQuoteCheck {
  matched: boolean;
  matchedQuote: string;
  lineStart: number;
  lineEnd: number;
  label: string;
}

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * CHECK 1 — Exact quotation matching against the original client request.
 * Never uses partial-prefix matches and never fabricates line numbers.
 */
export function verifyExactQuotationServer(
  rawRequest: string,
  quote: string,
): ServerExactQuoteCheck {
  const cleanRaw = rawRequest || '';
  const cleanedQuote = (quote || '').trim();

  if (!cleanedQuote || cleanedQuote.length < 4) {
    return {
      matched: false,
      matchedQuote: '',
      lineStart: 0,
      lineEnd: 0,
      label: 'No quotation cited',
    };
  }

  // 1. Direct case-insensitive substring check across full text
  const lowerRaw = cleanRaw.toLowerCase();
  const lowerQuote = cleanedQuote.toLowerCase();
  const directIdx = lowerRaw.indexOf(lowerQuote);

  if (directIdx !== -1) {
    const before = cleanRaw.slice(0, directIdx);
    const matchText = cleanRaw.slice(directIdx, directIdx + cleanedQuote.length);
    const lineStart = before.split(/\r?\n/).length;
    const lineEnd = lineStart + matchText.split(/\r?\n/).length - 1;
    return {
      matched: true,
      matchedQuote: matchText.trim().slice(0, 1500),
      lineStart,
      lineEnd,
      label: 'Exact verbatim match',
    };
  }

  // 2. Normalized punctuation-insensitive FULL-quote match (no partial-prefix matching)
  const normQuote = normalize(cleanedQuote);
  if (normQuote.length >= 8) {
    const lines = cleanRaw.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const single = normalize(lines[i]);
      if (single.includes(normQuote)) {
        return {
          matched: true,
          matchedQuote: lines[i].trim().slice(0, 1500),
          lineStart: i + 1,
          lineEnd: i + 1,
          label: 'Normalized verbatim match',
        };
      }
      if (i + 1 < lines.length) {
        const pair = normalize(`${lines[i]} ${lines[i + 1]}`);
        if (pair.includes(normQuote)) {
          return {
            matched: true,
            matchedQuote: `${lines[i].trim()} ${lines[i + 1].trim()}`.slice(0, 1500),
            lineStart: i + 1,
            lineEnd: i + 2,
            label: 'Normalized multi-line match',
          };
        }
      }
    }
  }

  return {
    matched: false,
    matchedQuote: '',
    lineStart: 0,
    lineEnd: 0,
    label: 'Quote not found verbatim',
  };
}

export interface SemanticCheckCandidate {
  code: string;
  title: string;
  classification: z.infer<typeof ClassificationSchema>;
  sourceQuote: string;
  exactMatched: boolean;
}

export interface SemanticCheckResult {
  outcome: SemanticOutcome;
  explanation: string;
  requiresHumanReview: boolean;
}

/**
 * CHECK 2 — Separate Gemini semantic verification stage.
 * Assesses whether the cited source wording genuinely supports the extracted requirement.
 */
export async function verifyRequirementsSemantics(
  ai: GoogleGenAI,
  rawRequest: string,
  candidates: SemanticCheckCandidate[],
  withTimeout: <T>(promise: Promise<T>, label: string) => Promise<T>,
): Promise<Map<string, SemanticCheckResult>> {
  const results = new Map<string, SemanticCheckResult>();

  // Pre-classify missing items or failed exact-quote checks without fabricating support
  const toVerifyWithGemini: SemanticCheckCandidate[] = [];
  for (const item of candidates) {
    if (item.classification === 'missing') {
      results.set(item.code, {
        outcome: 'unsupported',
        explanation:
          'Absent from the client request; flagged as a missing project-type checklist item.',
        requiresHumanReview: true,
      });
    } else if (!item.exactMatched || !item.sourceQuote.trim()) {
      results.set(item.code, {
        outcome: 'unsupported',
        explanation:
          'Exact quotation check failed. The cited wording could not be verified verbatim in the source text.',
        requiresHumanReview: true,
      });
    } else {
      toVerifyWithGemini.push(item);
    }
  }

  if (toVerifyWithGemini.length === 0) {
    return results;
  }

  const candidateList = toVerifyWithGemini
    .map(
      (c) =>
        `- ${c.code} [${c.classification}]: "${c.title}"\n  Cited Quote: "${c.sourceQuote}"`,
    )
    .join('\n');

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction: `You are an independent evidence auditor verifying whether cited client quotations genuinely support extracted web-design requirements.

An exact quotation match alone NEVER proves semantic support. For each requirement:
- "explicitly_supported": The cited quote directly, unambiguously, and completely states this requirement.
- "partially_supported": The quote touches on the topic but uses vague, subjective, or conditional wording ("maybe", "ASAP", "clean", "modern", "tight", "if possible") or omits key specifics.
- "unsupported": The quote does not actually justify the extracted requirement or overstates what the client wrote.
- "contradicted": Another part of the client request contradicts or conflicts with this requirement.

Set requiresHumanReview = true whenever outcome is NOT "explicitly_supported" or whenever there is any uncertainty.
Provide a concise 1-sentence explanation for each item.`,
        input: `Original Client Request:
${rawRequest}

Extracted Requirements to Audit:
${candidateList}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              verifications: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    code: { type: 'string' },
                    outcome: {
                      type: 'string',
                      enum: [
                        'explicitly_supported',
                        'partially_supported',
                        'unsupported',
                        'contradicted',
                      ],
                    },
                    explanation: { type: 'string' },
                    requiresHumanReview: { type: 'boolean' },
                  },
                  required: ['code', 'outcome', 'explanation', 'requiresHumanReview'],
                },
              },
            },
            required: ['verifications'],
          },
        },
      }),
      'Semantic verification',
    );

    const rawJson = interaction.output_text?.trim();
    if (rawJson) {
      const parsed = GeminiSemanticResponseSchema.safeParse(JSON.parse(rawJson));
      if (parsed.success) {
        for (const item of parsed.data.verifications) {
          results.set(item.code, {
            outcome: item.outcome,
            explanation: item.explanation,
            requiresHumanReview:
              item.outcome !== 'explicitly_supported' || item.requiresHumanReview,
          });
        }
      }
    }
  } catch (err) {
    console.warn('Semantic verification stage failed; flagging for human review:', err);
  }

  // Fallback for any candidate not returned by the semantic audit
  for (const item of toVerifyWithGemini) {
    if (!results.has(item.code)) {
      results.set(item.code, {
        outcome: 'partially_supported',
        explanation:
          'Automated semantic verification was uncertain; designer review is required before approval.',
        requiresHumanReview: true,
      });
    }
  }

  return results;
}
