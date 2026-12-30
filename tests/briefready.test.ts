import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApp } from '../server/app';
import { verifyExactQuotationServer } from '../server/evidenceVerifier';
import { getProjectTypeOption } from '../src/data/projectChecklists';
import {
  AnalyzeResponseSchema,
  DraftBriefRequestInput,
  DraftBriefResponseSchema,
} from '../src/schemas/briefSchemas';
import { filterRequirements } from '../src/utils/filters';
import { validateChecklistLabel, validateIntakeForm } from '../src/utils/validation';

async function withServer(
  app: ReturnType<typeof createApp>,
  fn: (baseUrl: string) => Promise<void>,
) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

test('1. Health check endpoint returns ok and service metadata', async () => {
  const app = createApp();
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, 'briefready-api');
  });
});

test('2. Exact quotation matching rejects partial-prefix & fabricated quotes (Check 1)', () => {
  const raw =
    'Line 1: We need a clean modern website ASAP.\nLine 2: Customers should be able to view our products.';

  // Exact match
  const exact = verifyExactQuotationServer(
    raw,
    'Customers should be able to view our products.',
  );
  assert.equal(exact.matched, true);
  assert.equal(exact.lineStart, 2);
  assert.equal(exact.lineEnd, 2);

  // Partial-prefix match must be REJECTED (no 22-char prefix fabrication)
  const partialPrefix = verifyExactQuotationServer(
    raw,
    'Customers should be able to purchase items with Stripe checkout',
  );
  assert.equal(partialPrefix.matched, false);
  assert.equal(partialPrefix.lineStart, 0);
  assert.equal(partialPrefix.matchedQuote, '');

  // Completely fabricated quote must be REJECTED
  const fabricated = verifyExactQuotationServer(raw, 'We have a budget of $15,000');
  assert.equal(fabricated.matched, false);
  assert.equal(fabricated.lineStart, 0);
});

test('3. Project-type checklists isolate portfolio vs e-commerce requirements', () => {
  const portfolio = getProjectTypeOption('portfolio');
  const ecommerce = getProjectTypeOption('ecommerce');

  assert.equal(portfolio.id, 'portfolio');
  assert.equal(ecommerce.id, 'ecommerce');
  assert.equal(
    portfolio.checklist.some((item) => /checkout|sku|inventory|shipping/i.test(item)),
    false,
  );
  assert.equal(
    ecommerce.checklist.some((item) => /checkout|sku|inventory|shipping/i.test(item)),
    true,
  );
});

test('4. Validation rejects invalid/short intake inputs and accepts valid requests', () => {
  const bad = validateIntakeForm({
    title: 'Hi',
    clientName: 'A',
    rawRequest: 'Too short',
  });
  assert.ok(bad.title);
  assert.ok(bad.clientName);
  assert.ok(bad.rawRequest);

  const ok = validateIntakeForm({
    title: 'Studio Redesign',
    clientName: 'Oakwood Studio',
    rawRequest: 'We need a portfolio website with 10 case studies and an inquiry form.',
  });
  assert.deepEqual(ok, {});

  assert.ok(validateChecklistLabel(''));
  assert.ok(validateChecklistLabel('ab'));
  assert.equal(validateChecklistLabel('Responsive QA completed'), null);
});

test('5. Guest /api/analyze works without auth, enforces approved=false, and validates Zod schemas', async () => {
  const mockAnalyze = async () => ({
    summary: 'Vague clothing store request with missing deadline and budget.',
    requirements: [
      {
        code: 'R-01',
        title: 'Customers can view clothing products online',
        category: 'Features',
        classification: 'confirmed',
        rationale: 'Explicitly stated by client.',
        sourceQuote: 'Customers should be able to view our products.',
        lineStart: 1,
        lineEnd: 1,
        evidenceVerified: true,
        semanticStatus: 'explicitly_supported',
        semanticExplanation: 'Quote directly states product viewing.',
        requiresHumanReview: false,
        approved: false,
        designerNote: '',
        order: 1,
      },
      {
        code: 'R-02',
        title: 'Launch deadline',
        category: 'Deadline',
        classification: 'missing',
        rationale: 'Client only wrote ASAP with no date.',
        sourceQuote: '',
        lineStart: 0,
        lineEnd: 0,
        evidenceVerified: false,
        semanticStatus: 'unsupported',
        semanticExplanation: 'No calendar deadline provided.',
        requiresHumanReview: true,
        approved: false,
        designerNote: '',
        order: 2,
      },
      {
        code: 'R-03',
        title: 'Contradictory budget expectation',
        category: 'Budget',
        classification: 'unclear',
        rationale: 'Client requests custom animations on a tight budget.',
        sourceQuote: 'Budget is tight.',
        lineStart: 1,
        lineEnd: 1,
        evidenceVerified: true,
        semanticStatus: 'contradicted',
        semanticExplanation: 'Custom scope conflicts with tight budget.',
        requiresHumanReview: true,
        approved: false,
        designerNote: '',
        order: 3,
      },
    ],
    questions: [
      {
        requirementCode: 'R-02',
        question: 'What exact target launch date do you need?',
        context: 'ASAP is ambiguous for scheduling.',
        priority: 'high',
        resolved: false,
        clientAnswer: '',
        order: 1,
      },
    ],
  });

  const app = createApp({ analyzeFn: mockAnalyze });
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Clothing Site',
        clientName: 'Harbor Apparel',
        sourceType: 'message',
        projectType: 'ecommerce',
        rawRequest:
          'Need a clean modern website for my clothing business ASAP. Budget is tight. Customers should be able to view our products.',
      }),
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    const parsed = AnalyzeResponseSchema.parse(json);
    assert.equal(parsed.requirements.length, 3);
    assert.equal(parsed.requirements.every((r) => r.approved === false), true);
    assert.equal(parsed.requirements[1].classification, 'missing');
    assert.equal(parsed.requirements[2].semanticStatus, 'contradicted');
  });
});

test('6. /api/analyze rejects invalid payloads (400) and handles Gemini failures (503/500) + rate limits (429)', async () => {
  const failingAnalyze = async () => {
    throw new Error('GEMINI_API_KEY is not configured');
  };
  const app = createApp({
    analyzeFn: failingAnalyze,
    rateLimitMax: 2,
    rateLimitWindowMs: 60_000,
  });

  await withServer(app, async (baseUrl) => {
    // Invalid payload -> 400
    const badRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'A', clientName: 'B', rawRequest: 'short' }),
    });
    assert.equal(badRes.status, 400);

    // Valid payload hitting failing Gemini -> 503
    const validBody = JSON.stringify({
      title: 'Valid Title',
      clientName: 'Valid Client',
      sourceType: 'email',
      projectType: 'business',
      rawRequest: 'We need a clean 5-page service website with a contact form.',
    });
    const failRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: validBody,
    });
    assert.equal(failRes.status, 503);

    // 3rd request within window -> 429 rate limited
    const limitedRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: validBody,
    });
    assert.equal(limitedRes.status, 429);
    assert.ok(limitedRes.headers.get('retry-after'));
  });
});

test('7. Requirement editing, approval filtering, and /api/draft-brief end-to-end flow', async () => {
  const reqs = [
    {
      id: 'r1',
      briefId: 'b1',
      ownerId: 'guest',
      code: 'R-01',
      title: '10–12 residential case studies',
      category: 'Content & Pages',
      classification: 'confirmed' as const,
      rationale: 'Explicitly stated.',
      sourceQuote: 'showcase 10–12 completed residential projects',
      lineStart: 3,
      lineEnd: 3,
      evidenceVerified: true,
      semanticStatus: 'explicitly_supported' as const,
      requiresHumanReview: false,
      approved: true,
      designerNote: '',
      order: 1,
    },
    {
      id: 'r2',
      briefId: 'b1',
      ownerId: 'guest',
      code: 'R-02',
      title: 'CMS platform selection',
      category: 'CMS',
      classification: 'missing' as const,
      rationale: 'Not mentioned.',
      sourceQuote: '',
      lineStart: 0,
      lineEnd: 0,
      evidenceVerified: false,
      semanticStatus: 'unsupported' as const,
      requiresHumanReview: true,
      approved: false,
      designerNote: '',
      order: 2,
    },
  ];

  assert.equal(filterRequirements(reqs, '', 'approved').length, 1);
  assert.equal(filterRequirements(reqs, 'CMS', 'pending').length, 1);

  const mockDraft = async (input: DraftBriefRequestInput) => {
    const approvedOnly = input.requirements.filter(
      (r) => r.approved && r.evidenceVerified,
    );
    return {
      finalObjective: 'Deliver a calm portfolio website for Oakwood Studio.',
      finalConfirmedScope: approvedOnly.map((r) => `- ${r.title}`).join('\n'),
      finalAssumptions: '- CMS platform selection: To be confirmed.',
      finalTimeline: '- Target launch date: To be confirmed.',
      finalOpenQuestions: '1. Which CMS platform do you prefer?',
    };
  };

  const app = createApp({ draftFn: mockDraft });
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/draft-brief`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Oakwood Studio Redesign',
        clientName: 'Oakwood Studio',
        summary: 'Portfolio redesign',
        requirements: reqs,
        questions: [
          {
            requirementCode: 'R-02',
            question: 'Which CMS platform do you prefer?',
            context: 'Determines build architecture.',
            priority: 'high',
            resolved: false,
            clientAnswer: '',
            order: 1,
          },
        ],
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    const parsed = DraftBriefResponseSchema.parse(body);
    assert.ok(parsed.finalConfirmedScope.includes('10–12 residential case studies'));
    assert.equal(parsed.finalConfirmedScope.includes('CMS platform'), false);
    assert.ok(parsed.finalAssumptions.includes('To be confirmed'));
  });
});
