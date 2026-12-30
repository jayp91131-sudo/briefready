import { Brief, ClientQuestion, Requirement } from '../types';

export function formatBriefNumber(num: number): string {
  return String(num).padStart(3, '0');
}

export function formatShortDate(date: Date | null): string {
  if (!date) return 'Just now';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildBriefMarkdown(
  brief: Brief,
  requirements: Requirement[],
  questions: ClientQuestion[],
): string {
  const verifiedDate = formatShortDate(brief.updatedAt || brief.createdAt);
  const confirmed = requirements.filter((r) => r.classification === 'confirmed');
  const openQuestions = questions.filter((q) => !q.resolved);

  const lines: string[] = [
    `# ${brief.title}`,
    '',
    `**Project Brief No.** ${formatBriefNumber(brief.briefNumber)}  `,
    `**Prepared for:** ${brief.clientName}  `,
    `**Status:** ${brief.status === 'approved' ? 'Approved' : 'In Review'} (Revision ${String(brief.revision).padStart(2, '0')})  `,
    `**Last Verified:** ${verifiedDate}  `,
    '',
    '---',
    '',
    '## 1.0 Project Objective',
    '',
    brief.finalObjective.trim() || brief.summary.trim() || 'Pending summary.',
    '',
    '## 2.0 Confirmed Scope & Deliverables',
    '',
    brief.finalConfirmedScope.trim() ||
      (confirmed.length
        ? confirmed.map((r) => `- **${r.code} (${r.category}):** ${r.title}`).join('\n')
        : '_No confirmed deliverables recorded yet._'),
    '',
    '## 3.0 Assumptions & Boundaries',
    '',
    brief.finalAssumptions.trim() || '_No assumptions recorded yet._',
    '',
    '## 4.0 Timeline & Milestones',
    '',
    brief.finalTimeline.trim() || '_Timeline pending client confirmation._',
    '',
    '## 5.0 Pending Client Clarifications',
    '',
    brief.finalOpenQuestions.trim() ||
      (openQuestions.length
        ? openQuestions
            .map((q, idx) => `${idx + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
            .join('\n')
        : 'All initial clarification questions have been resolved.'),
    '',
    '---',
    '',
    '## Appendix — Source Verification Summary',
    '',
    `- **Confirmed requirements:** ${brief.confirmedCount}`,
    `- **Unclear items requiring review:** ${brief.unclearCount}`,
    `- **Missing scope decisions:** ${brief.missingCount}`,
    '',
    'Prepared with BriefReady by TEAM 404.',
    '',
  ];

  return lines.join('\n');
}

export function buildQuestionsEmail(
  brief: Brief,
  questions: ClientQuestion[],
): string {
  const open = questions.filter((q) => !q.resolved);
  const body = open.length
    ? open
        .map(
          (q, idx) =>
            `${idx + 1}. ${q.question}${q.context ? `\n   (${q.context})` : ''}`,
        )
        .join('\n\n')
    : 'All open questions have already been resolved.';

  return `Subject: Quick questions before we finalize the ${brief.title} brief

Hi ${brief.clientName} team,

Thank you for sharing your request for ${brief.title}. Before I lock the final scope and proposal, could you confirm a few quick details below?

${body}

Once you reply, I will update the project brief and share the final version for sign-off.

Best regards,`;
}

export function triggerMarkdownDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
