import { Brief, BriefStatus, ClientQuestion, QuestionPriority, Requirement } from '../types';

/**
 * Reusable data-transformation functions (equivalent to AngularJS Filters).
 */

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Filters a list of briefs by status and a case-insensitive search query.
 */
export function filterBriefs(
  briefs: Brief[],
  statusFilter: 'all' | BriefStatus,
  queryText: string,
): Brief[] {
  const normalizedQuery = queryText.trim().toLowerCase();
  return briefs.filter((brief) => {
    if (statusFilter !== 'all' && brief.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      brief.title.toLowerCase().includes(normalizedQuery) ||
      brief.clientName.toLowerCase().includes(normalizedQuery) ||
      String(brief.briefNumber).includes(normalizedQuery)
    );
  });
}

export type ApprovalFilter = 'all' | 'approved' | 'pending';

/**
 * Filters requirements by keyword (title, category, code, or quote) and approval status.
 */
export function filterRequirements(
  requirements: Requirement[],
  queryText: string,
  approvalFilter: ApprovalFilter = 'all',
): Requirement[] {
  const normalizedQuery = queryText.trim().toLowerCase();
  return requirements.filter((req) => {
    if (approvalFilter === 'approved' && !req.approved) return false;
    if (approvalFilter === 'pending' && req.approved) return false;
    if (!normalizedQuery) return true;

    return (
      req.title.toLowerCase().includes(normalizedQuery) ||
      req.category.toLowerCase().includes(normalizedQuery) ||
      req.code.toLowerCase().includes(normalizedQuery) ||
      req.sourceQuote.toLowerCase().includes(normalizedQuery)
    );
  });
}

/**
 * Sorts clarification questions by priority (High -> Medium -> Low), then original order.
 */
export function sortQuestionsByPriority(questions: ClientQuestion[]): ClientQuestion[] {
  return [...questions].sort((a, b) => {
    const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (rankDiff !== 0) return rankDiff;
    return a.order - b.order;
  });
}

/**
 * Formats a numeric brief number as a zero-padded 3-digit string (e.g. 1 -> "001").
 */
export function formatBriefCode(num: number): string {
  return String(Math.max(1, num)).padStart(3, '0');
}

/**
 * Truncates long strings cleanly at word/character boundaries.
 */
export function truncateText(text: string, maxLength = 120): string {
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}
