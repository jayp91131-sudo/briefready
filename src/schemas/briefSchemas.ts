import { z } from 'zod';

export const SourceTypeSchema = z.enum(['email', 'message', 'notes']);
export const ProjectTypeSchema = z.enum(['ecommerce', 'portfolio', 'business', 'saas']);
export const ClassificationSchema = z.enum(['confirmed', 'unclear', 'missing']);
export const QuestionPrioritySchema = z.enum(['high', 'medium', 'low']);
export const SemanticOutcomeSchema = z.enum([
  'explicitly_supported',
  'partially_supported',
  'unsupported',
  'contradicted',
]);

/**
 * Schema for POST /api/analyze request body.
 */
export const AnalyzeRequestSchema = z.object({
  title: z.string().trim().min(3, 'Project title must be at least 3 characters.').max(160),
  clientName: z.string().trim().min(2, 'Client name must be at least 2 characters.').max(120),
  sourceType: SourceTypeSchema.default('email'),
  projectType: ProjectTypeSchema.default('business'),
  rawRequest: z
    .string()
    .trim()
    .min(20, 'Please provide at least 20 characters of the original client request.')
    .max(30000, 'Client request cannot exceed 30,000 characters.'),
});

/**
 * Schema for raw Gemini requirement extraction output (before server-side evidence checks).
 */
export const RawExtractedRequirementSchema = z.object({
  title: z.string().trim().min(2).max(240),
  category: z.string().trim().min(1).max(80),
  classification: ClassificationSchema,
  rationale: z.string().trim().max(1500),
  sourceQuote: z.string().max(1500),
});

/**
 * Schema for raw Gemini clarification question output.
 */
export const RawExtractedQuestionSchema = z.object({
  requirementCode: z.string().trim().max(16).default(''),
  question: z.string().trim().min(5).max(800),
  context: z.string().trim().max(800).default(''),
  priority: QuestionPrioritySchema.default('medium'),
});

/**
 * Schema for the full JSON returned by Gemini requirement extraction.
 */
export const GeminiExtractionResponseSchema = z.object({
  summary: z.string().trim().min(10).max(2000),
  requirements: z.array(RawExtractedRequirementSchema).min(1).max(20),
  questions: z.array(RawExtractedQuestionSchema).max(15),
});

/**
 * Schema for Check 1 (Exact quotation verification) result.
 */
export const ExactQuoteCheckSchema = z.object({
  matched: z.boolean(),
  matchedQuote: z.string().max(1500),
  lineStart: z.number().int().min(0),
  lineEnd: z.number().int().min(0),
  label: z.string(),
});

/**
 * Schema for Check 2 (Gemini semantic verification) per-requirement item.
 */
export const SemanticVerificationItemSchema = z.object({
  code: z.string().trim().min(1).max(16),
  outcome: SemanticOutcomeSchema,
  explanation: z.string().trim().min(3).max(600),
  requiresHumanReview: z.boolean(),
});

export const GeminiSemanticResponseSchema = z.object({
  verifications: z.array(SemanticVerificationItemSchema).max(25),
});

/**
 * Schema for a fully verified requirement returned by /api/analyze and sent to /api/draft-brief.
 */
export const VerifiedRequirementSchema = z.object({
  code: z.string().trim().min(1).max(16),
  title: z.string().trim().min(1).max(240),
  category: z.string().trim().min(1).max(80),
  classification: ClassificationSchema,
  rationale: z.string().max(1500),
  sourceQuote: z.string().max(1500),
  lineStart: z.number().int().min(0),
  lineEnd: z.number().int().min(0),
  evidenceVerified: z.boolean(),
  semanticStatus: SemanticOutcomeSchema.optional(),
  semanticExplanation: z.string().max(600).optional(),
  requiresHumanReview: z.boolean().optional(),
  approved: z.boolean(),
  designerNote: z.string().max(1500).default(''),
  order: z.number().int().min(0),
});

/**
 * Schema for a client clarification question returned by /api/analyze and sent to /api/draft-brief.
 */
export const ClientQuestionPayloadSchema = z.object({
  requirementCode: z.string().max(16).default(''),
  question: z.string().trim().min(5).max(800),
  context: z.string().max(800).default(''),
  priority: QuestionPrioritySchema,
  resolved: z.boolean(),
  clientAnswer: z.string().max(1500).default(''),
  order: z.number().int().min(0),
});

/**
 * Schema for POST /api/analyze response.
 */
export const AnalyzeResponseSchema = z.object({
  summary: z.string().max(2000),
  requirements: z.array(VerifiedRequirementSchema),
  questions: z.array(ClientQuestionPayloadSchema),
});

/**
 * Schema for POST /api/draft-brief request body.
 */
export const DraftBriefRequestSchema = z.object({
  title: z.string().trim().min(1).max(160),
  clientName: z.string().trim().min(1).max(120),
  summary: z.string().max(2000).default(''),
  requirements: z.array(VerifiedRequirementSchema).max(30),
  questions: z.array(ClientQuestionPayloadSchema).max(20),
});

/**
 * Schema for POST /api/draft-brief response.
 */
export const DraftBriefResponseSchema = z.object({
  finalObjective: z.string().trim().min(1).max(8000),
  finalConfirmedScope: z.string().trim().min(1).max(12000),
  finalAssumptions: z.string().trim().min(1).max(8000),
  finalTimeline: z.string().trim().min(1).max(6000),
  finalOpenQuestions: z.string().trim().min(1).max(8000),
});

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;
export type DraftBriefRequestInput = z.infer<typeof DraftBriefRequestSchema>;
export type SemanticOutcome = z.infer<typeof SemanticOutcomeSchema>;
