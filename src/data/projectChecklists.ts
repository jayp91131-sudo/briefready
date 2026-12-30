import { Brief, ClientQuestion, ProjectType, Requirement, SourceType } from '../types.js';

export interface ProjectTypeOption {
  id: ProjectType;
  label: string;
  shortLabel: string;
  description: string;
  checklist: string[];
}

export const PROJECT_TYPES: ProjectTypeOption[] = [
  {
    id: 'ecommerce',
    label: 'E-Commerce / Product Store',
    shortLabel: 'E-Commerce',
    description: 'Clothing stores, digital goods, catalogs, and online checkout.',
    checklist: [
      'Product count & variant structure (sizes, colors, SKUs)',
      'Catalog-only browsing vs. online cart & checkout',
      'Payment processor, shipping zones & tax rules',
      'Inventory management & return policy pages',
      'Product photography readiness & copy ownership',
    ],
  },
  {
    id: 'portfolio',
    label: 'Portfolio / Studio Site',
    shortLabel: 'Portfolio',
    description: 'Architects, photographers, creatives, and boutique studios.',
    checklist: [
      'Number of case studies and gallery layout expectations',
      'Lead inquiry fields or call scheduling integration',
      'CMS editing workflow for adding future projects',
      'Image resolution, copyright & copywriting readiness',
      'Launch milestone & domain/hosting ownership',
    ],
  },
  {
    id: 'business',
    label: 'Business / Service Website',
    shortLabel: 'Service Site',
    description: 'Consultancies, agencies, clinics, and local businesses.',
    checklist: [
      'Core service pages & target audience definition',
      'Primary conversion action (form, quote, phone, booking)',
      'SEO baseline, local listings & analytics/privacy setup',
      'Brand guidelines, photography & team bios',
      'Ongoing maintenance & content update ownership',
    ],
  },
  {
    id: 'saas',
    label: 'SaaS / Product Marketing',
    shortLabel: 'SaaS Site',
    description: 'Software launches, landing pages, pricing, and documentation.',
    checklist: [
      'Core positioning, target persona & primary CTA goal',
      'Pricing tiers & comparison matrix requirements',
      'Product screenshots, interactive demos or motion scope',
      'CRM, waitlist, or trial sign-up integration',
      'Analytics events, cookie consent & accessibility target',
    ],
  },
];

export const CLOTHING_EXAMPLE_REQUEST =
  'Need a clean modern website for my clothing business ASAP. Budget is tight. Customers should be able to view our products.';

export function getProjectTypeOption(type: ProjectType): ProjectTypeOption {
  return PROJECT_TYPES.find((p) => p.id === type) || PROJECT_TYPES[0];
}

export function buildDemoClothingBrief(rawOverride?: string): {
  brief: Brief;
  requirements: Requirement[];
  questions: ClientQuestion[];
} {
  const raw = (rawOverride || CLOTHING_EXAMPLE_REQUEST).trim();
  const lines = raw.split(/\r?\n/);
  const findLine = (needle: string): { line: number; quote: string; ok: boolean } => {
    const idx = lines.findIndex((l) => l.toLowerCase().includes(needle.toLowerCase()));
    if (idx === -1) return { line: 0, quote: '', ok: false };
    return { line: idx + 1, quote: needle, ok: true };
  };

  const viewMatch = findLine('Customers should be able to view our products.');
  const styleMatch = findLine('clean modern website');
  const asapMatch = findLine('ASAP');
  const budgetMatch = findLine('Budget is tight.');

  const brief: Brief = {
    id: 'demo-clothing-store',
    ownerId: 'demo',
    briefNumber: 1,
    title: 'Clothing Business Product Website',
    clientName: 'Clothing Business (Demo)',
    sourceType: 'message' as SourceType,
    projectType: 'ecommerce',
    rawRequest: raw,
    summary:
      'Demonstration analysis: The client requests a modern website ASAP on a tight budget where customers can view clothing products. Only product viewing is explicitly stated; aesthetic direction, timeline, and budget are vague, and checkout, SKU counts, assets, and CMS ownership are missing from the e-commerce checklist.',
    status: 'in_review',
    revision: 1,
    confirmedCount: 1,
    unclearCount: 3,
    missingCount: 4,
    finalObjective:
      'Launch a streamlined, easy-to-browse clothing product website allowing customers to view available apparel clearly while protecting scope against a tight budget and accelerated timeline.',
    finalConfirmedScope:
      '- Product viewing experience so customers can browse clothing items online',
    finalAssumptions:
      '- Online cart, checkout, payment processing, and shipping calculation are excluded until confirmed in writing\n- Product photography, garment descriptions, and sizing charts are supplied by the client\n- Hosting and domain registration costs are billed directly to the client',
    finalTimeline:
      '- Target launch marked "ASAP" in client message — exact calendar deadline pending confirmation prior to proposal',
    finalOpenQuestions:
      '1. Do customers only need to browse products as a lookbook, or do you also need online checkout and payments?\n2. What is your exact budget ceiling so we can recommend the right platform and scope?\n3. What specific launch date do you mean by ASAP?\n4. Roughly how many clothing products and size/color variants need to launch on day one?',
    createdAt: new Date(),
    updatedAt: new Date(),
    isSample: true,
    isDemoData: true,
  };

  const requirements: Requirement[] = [
    {
      id: 'dr-1',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-01',
      title: 'Allow customers to browse and view clothing products',
      category: 'Product Catalog',
      classification: 'confirmed',
      rationale:
        'Explicitly requested core capability. Designer approval is tracked separately before moving to final deliverables.',
      sourceQuote: viewMatch.ok ? viewMatch.quote : '',
      lineStart: viewMatch.line,
      lineEnd: viewMatch.line,
      evidenceVerified: viewMatch.ok,
      approved: false,
      designerNote: 'Confirm whether filtering by category or size is needed.',
      order: 1,
    },
    {
      id: 'dr-2',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-02',
      title: 'Clean, modern visual design direction',
      category: 'Visual Identity',
      classification: 'unclear',
      rationale:
        'Subjective phrasing ("clean modern") without brand references, typography cues, or existing visual guidelines.',
      sourceQuote: styleMatch.ok ? styleMatch.quote : '',
      lineStart: styleMatch.line,
      lineEnd: styleMatch.line,
      evidenceVerified: styleMatch.ok,
      approved: false,
      designerNote: 'Request 2–3 reference clothing sites before design phase.',
      order: 2,
    },
    {
      id: 'dr-3',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-03',
      title: 'Accelerated launch schedule ("ASAP")',
      category: 'Timeline',
      classification: 'unclear',
      rationale:
        'Urgency is signaled, but no fixed calendar date, drop event, or milestone buffer is specified.',
      sourceQuote: asapMatch.ok ? asapMatch.quote : '',
      lineStart: asapMatch.line,
      lineEnd: asapMatch.line,
      evidenceVerified: asapMatch.ok,
      approved: false,
      designerNote: '',
      order: 3,
    },
    {
      id: 'dr-4',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-04',
      title: 'Constrained project budget',
      category: 'Commercial',
      classification: 'unclear',
      rationale:
        '"Budget is tight" communicates cost sensitivity without giving a usable numerical range or platform budget.',
      sourceQuote: budgetMatch.ok ? budgetMatch.quote : '',
      lineStart: budgetMatch.line,
      lineEnd: budgetMatch.line,
      evidenceVerified: budgetMatch.ok,
      approved: false,
      designerNote: '',
      order: 4,
    },
    {
      id: 'dr-5',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-05',
      title: 'Online checkout, payment gateway & shipping rules',
      category: 'E-Commerce Checklist',
      classification: 'missing',
      rationale:
        'Absent from client message. Crucial distinction between a static lookbook catalog and a transactional store.',
      sourceQuote: '',
      lineStart: 0,
      lineEnd: 0,
      evidenceVerified: false,
      approved: false,
      designerNote: '',
      order: 5,
    },
    {
      id: 'dr-6',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-06',
      title: 'Product count, categories, sizes & color variants',
      category: 'E-Commerce Checklist',
      classification: 'missing',
      rationale:
        'Absent from client message. Directly affects template design, data entry effort, and launch schedule.',
      sourceQuote: '',
      lineStart: 0,
      lineEnd: 0,
      evidenceVerified: false,
      approved: false,
      designerNote: '',
      order: 6,
    },
    {
      id: 'dr-7',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-07',
      title: 'Brand logo, product photography & copywriting readiness',
      category: 'Content & Assets',
      classification: 'missing',
      rationale:
        'Absent from client message. Tight deadlines require existing high-resolution garment photography.',
      sourceQuote: '',
      lineStart: 0,
      lineEnd: 0,
      evidenceVerified: false,
      approved: false,
      designerNote: '',
      order: 7,
    },
    {
      id: 'dr-8',
      briefId: brief.id,
      ownerId: 'demo',
      code: 'R-08',
      title: 'Inventory management & post-launch editing platform',
      category: 'Technical & CMS',
      classification: 'missing',
      rationale:
        'No mention of who will add seasonal clothing drops or manage stock counts after launch.',
      sourceQuote: '',
      lineStart: 0,
      lineEnd: 0,
      evidenceVerified: false,
      approved: false,
      designerNote: '',
      order: 8,
    },
  ];

  const questions: ClientQuestion[] = [
    {
      id: 'dq-1',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-05',
      question:
        'Do customers only need to view products (catalog/lookbook), or do you also need a shopping cart and online checkout?',
      context:
        'This single decision can double or triple the build time, platform cost, and payment/tax setup required.',
      priority: 'high',
      resolved: false,
      clientAnswer: '',
      order: 1,
    },
    {
      id: 'dq-2',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-04',
      question: 'What is your realistic budget range for the initial launch?',
      context:
        'Defines whether a lightweight template setup or a custom store architecture fits comfortably.',
      priority: 'high',
      resolved: false,
      clientAnswer: '',
      order: 2,
    },
    {
      id: 'dq-3',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-03',
      question: 'What exact target date do you have in mind for launch?',
      context: 'Replaces "ASAP" with a realistic milestone schedule and content cutoff date.',
      priority: 'high',
      resolved: false,
      clientAnswer: '',
      order: 3,
    },
    {
      id: 'dq-4',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-06',
      question:
        'Approximately how many garments and size/color options should appear at launch?',
      context: 'Helps estimate product upload, photography sizing, and navigation filter complexity.',
      priority: 'medium',
      resolved: false,
      clientAnswer: '',
      order: 4,
    },
    {
      id: 'dq-5',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-07',
      question:
        'Do you already have a logo, edited product photos, and pricing/descriptions ready?',
      context: 'Asset gaps are the primary risk factor on fast-turnaround apparel launches.',
      priority: 'medium',
      resolved: false,
      clientAnswer: '',
      order: 5,
    },
    {
      id: 'dq-6',
      briefId: brief.id,
      ownerId: 'demo',
      requirementCode: 'R-02',
      question:
        'Could you share 2 clothing websites whose style feels close to "clean and modern"?',
      context: 'Aligns visual expectations early so design review rounds stay focused.',
      priority: 'low',
      resolved: false,
      clientAnswer: '',
      order: 6,
    },
  ];

  return { brief, requirements, questions };
}
