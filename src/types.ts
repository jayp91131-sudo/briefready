export type SourceType = 'email' | 'message' | 'notes';
export type ProjectType = 'ecommerce' | 'portfolio' | 'business' | 'saas';
export type Classification = 'confirmed' | 'unclear' | 'missing';
export type BriefStatus = 'in_review' | 'approved';
export type QuestionPriority = 'high' | 'medium' | 'low';
export type SemanticSupport = 'explicit' | 'conditional' | 'missing';
export type SemanticOutcome =
  | 'explicitly_supported'
  | 'partially_supported'
  | 'unsupported'
  | 'contradicted';
export type AnalysisTab = 'overview' | 'evidence' | 'clarification';

export type ActiveView =
  | 'home'
  | 'archive'
  | 'intake'
  | 'analysis'
  | 'brief';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
}

export interface Brief {
  id: string;
  ownerId: string;
  briefNumber: number;
  title: string;
  clientName: string;
  sourceType: SourceType;
  projectType?: ProjectType;
  rawRequest: string;
  summary: string;
  status: BriefStatus;
  revision: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  finalObjective: string;
  finalConfirmedScope: string;
  finalAssumptions: string;
  finalTimeline: string;
  finalOpenQuestions: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  isSample?: boolean;
  isDemoData?: boolean;
}

export interface Requirement {
  id: string;
  briefId: string;
  ownerId: string;
  code: string;
  title: string;
  category: string;
  classification: Classification;
  rationale: string;
  sourceQuote: string;
  lineStart: number;
  lineEnd: number;
  evidenceVerified: boolean;
  semanticStatus?: SemanticOutcome;
  semanticExplanation?: string;
  requiresHumanReview?: boolean;
  approved: boolean;
  designerNote: string;
  order: number;
}

export interface ClientQuestion {
  id: string;
  briefId: string;
  ownerId: string;
  requirementCode: string;
  question: string;
  context: string;
  priority: QuestionPriority;
  resolved: boolean;
  clientAnswer: string;
  order: number;
}

export interface DeliverablesChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface AnalyzeResponse {
  summary: string;
  requirements: Array<Omit<Requirement, 'id' | 'briefId' | 'ownerId'>>;
  questions: Array<Omit<ClientQuestion, 'id' | 'briefId' | 'ownerId'>>;
}

export interface DraftBriefResponse {
  finalObjective: string;
  finalConfirmedScope: string;
  finalAssumptions: string;
  finalTimeline: string;
  finalOpenQuestions: string;
}
