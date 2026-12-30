import { Classification, Requirement, SemanticSupport } from '../types';

export interface ExactQuoteCheck {
  matched: boolean;
  matchIndex: number;
  lineStart: number;
  lineEnd: number;
  label: string;
}

const VAGUE_TERMS_PATTERN =
  /\b(maybe|might|possibly|eventually|asap|clean|modern|tight|nice-to-have|if possible|simple|sleek|tbd|around|roughly|probably)\b/i;

/**
 * Verifies whether an extracted quote appears verbatim inside the original client text.
 */
export function verifyExactQuotation(
  rawRequest: string,
  sourceQuote: string,
): ExactQuoteCheck {
  const cleanRaw = rawRequest || '';
  const cleanQuote = (sourceQuote || '').trim();

  if (!cleanQuote) {
    return {
      matched: false,
      matchIndex: -1,
      lineStart: 0,
      lineEnd: 0,
      label: 'No quotation cited',
    };
  }

  const lowerRaw = cleanRaw.toLowerCase();
  const lowerQuote = cleanQuote.toLowerCase();
  const idx = lowerRaw.indexOf(lowerQuote);

  if (idx !== -1) {
    const lineStart = cleanRaw.slice(0, idx).split(/\r?\n/).length;
    const matchText = cleanRaw.slice(idx, idx + cleanQuote.length);
    const lineEnd = lineStart + matchText.split(/\r?\n/).length - 1;
    return {
      matched: true,
      matchIndex: idx,
      lineStart,
      lineEnd,
      label: 'Exact verbatim match',
    };
  }

  // Normalized punctuation-insensitive fallback check
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const normRaw = normalize(cleanRaw);
  const normQuote = normalize(cleanQuote);
  if (normQuote.length >= 8 && normRaw.includes(normQuote)) {
    return {
      matched: true,
      matchIndex: -1,
      lineStart: 1,
      lineEnd: 1,
      label: 'Normalized wording match',
    };
  }

  return {
    matched: false,
    matchIndex: -1,
    lineStart: 0,
    lineEnd: 0,
    label: 'Quote not found verbatim',
  };
}

/**
 * Determines semantic support strength from classification, quote presence, and vague phrasing regex.
 */
export function classifySemanticSupport(
  classification: Classification,
  sourceQuote: string,
  exactMatched: boolean,
): { level: SemanticSupport; label: string; detail: string } {
  if (classification === 'missing' || !sourceQuote.trim() || !exactMatched) {
    return {
      level: 'missing',
      label: 'Absent from client message',
      detail:
        'Not directly supported by source text. Treat as a missing checklist item until confirmed.',
    };
  }

  if (classification === 'unclear' || VAGUE_TERMS_PATTERN.test(sourceQuote)) {
    return {
      level: 'conditional',
      label: 'Vague or conditional support',
      detail:
        'The client mentions this area using subjective or conditional language that needs concrete detail before approval.',
    };
  }

  return {
    level: 'explicit',
    label: 'Explicit direct support',
    detail:
      'Supported directly by an unambiguous statement in the original client message. Designer approval remains separate.',
  };
}

/**
 * Computes summary counts across all requirements using Array.reduce.
 */
export function computeRequirementMetrics(requirements: Requirement[]): {
  total: number;
  confirmed: number;
  unclear: number;
  missing: number;
  approved: number;
  verifiedQuotes: number;
} {
  return requirements.reduce(
    (acc, req) => {
      acc.total += 1;
      acc[req.classification] += 1;
      if (req.approved) acc.approved += 1;
      if (req.evidenceVerified) acc.verifiedQuotes += 1;
      return acc;
    },
    {
      total: 0,
      confirmed: 0,
      unclear: 0,
      missing: 0,
      approved: 0,
      verifiedQuotes: 0,
    },
  );
}

/**
 * Splits a single source line into plain and highlighted segments matching the cited quote.
 */
export function splitLineForHighlight(
  line: string,
  quote: string,
): Array<{ text: string; highlighted: boolean }> {
  const cleanQuote = quote.trim();
  if (!cleanQuote) return [{ text: line, highlighted: false }];

  const lowerLine = line.toLowerCase();
  const lowerQuote = cleanQuote.toLowerCase();
  const idx = lowerLine.indexOf(lowerQuote);

  if (idx !== -1) {
    const parts: Array<{ text: string; highlighted: boolean }> = [];
    if (idx > 0) parts.push({ text: line.slice(0, idx), highlighted: false });
    parts.push({
      text: line.slice(idx, idx + cleanQuote.length),
      highlighted: true,
    });
    if (idx + cleanQuote.length < line.length) {
      parts.push({
        text: line.slice(idx + cleanQuote.length),
        highlighted: false,
      });
    }
    return parts;
  }

  return [{ text: line, highlighted: false }];
}
