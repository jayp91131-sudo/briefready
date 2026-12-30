import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  Brief,
  ClientQuestion,
  DraftBriefResponse,
  Requirement,
} from '../types';
import {
  buildBriefMarkdown,
  formatBriefNumber,
  formatShortDate,
  triggerMarkdownDownload,
} from '../lib/markdownExport';
import { useClipboard } from '../hooks/useClipboard';
import { useLocalChecklist } from '../hooks/useLocalChecklist';
import { validateChecklistLabel } from '../utils/validation';

interface BriefViewProps {
  brief: Brief;
  requirements: Requirement[];
  questions: ClientQuestion[];
  saving: boolean;
  rebuilding: boolean;
  onBackToAnalysis: () => void;
  onSaveSections: (sections: DraftBriefResponse) => void;
  onRebuildDraft: () => void;
  onToggleApprove: () => void;
  onNotify: (msg: string) => void;
}

export function BriefView({
  brief,
  requirements,
  questions,
  saving,
  rebuilding,
  onBackToAnalysis,
  onSaveSections,
  onRebuildDraft,
  onToggleApprove,
  onNotify,
}: BriefViewProps) {
  const { copiedId, copyText } = useClipboard();
  const checklist = useLocalChecklist(brief.id);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');

  const [finalObjective, setFinalObjective] = useState(brief.finalObjective);
  const [finalConfirmedScope, setFinalConfirmedScope] = useState(
    brief.finalConfirmedScope,
  );
  const [finalAssumptions, setFinalAssumptions] = useState(brief.finalAssumptions);
  const [finalTimeline, setFinalTimeline] = useState(brief.finalTimeline);
  const [finalOpenQuestions, setFinalOpenQuestions] = useState(
    brief.finalOpenQuestions,
  );

  const initialOverview = brief.summary || brief.finalObjective;
  const derivedFeatures = useMemo(
    () =>
      requirements
        .filter((r) => r.classification !== 'missing')
        .map(
          (r) =>
            `- ${r.title}${r.classification === 'unclear' ? ' (pending confirmation)' : ''}`,
        )
        .join('\n'),
    [requirements],
  );

  // Additional editorial brief text blocks cleanly managed in React state
  const [savedOverview, setSavedOverview] = useState(initialOverview);
  const [projectOverview, setProjectOverview] = useState(initialOverview);
  const [savedFeatures, setSavedFeatures] = useState(derivedFeatures);
  const [featuresText, setFeaturesText] = useState(derivedFeatures);

  useEffect(() => {
    setFinalObjective(brief.finalObjective);
    setFinalConfirmedScope(brief.finalConfirmedScope);
    setFinalAssumptions(brief.finalAssumptions);
    setFinalTimeline(brief.finalTimeline);
    setFinalOpenQuestions(brief.finalOpenQuestions);
    const nextOverview = brief.summary || brief.finalObjective;
    setSavedOverview(nextOverview);
    setProjectOverview(nextOverview);
    setSavedFeatures(derivedFeatures);
    setFeaturesText(derivedFeatures);
  }, [
    brief.id,
    brief.summary,
    brief.finalObjective,
    brief.finalConfirmedScope,
    brief.finalAssumptions,
    brief.finalTimeline,
    brief.finalOpenQuestions,
    derivedFeatures,
  ]);

  const confirmedReqs = useMemo(
    () => requirements.filter((r) => r.classification === 'confirmed'),
    [requirements],
  );
  const missingReqs = useMemo(
    () => requirements.filter((r) => r.classification === 'missing'),
    [requirements],
  );
  const openQuestions = useMemo(
    () => questions.filter((q) => !q.resolved),
    [questions],
  );

  const checklistDone = checklist.items.filter((i) => i.checked).length;

  const isDirty =
    projectOverview !== savedOverview ||
    featuresText !== savedFeatures ||
    finalObjective !== brief.finalObjective ||
    finalConfirmedScope !== brief.finalConfirmedScope ||
    finalAssumptions !== brief.finalAssumptions ||
    finalTimeline !== brief.finalTimeline ||
    finalOpenQuestions !== brief.finalOpenQuestions;

  const isApproved = brief.status === 'approved';
  const approvedReqCount = requirements.filter((r) => r.approved).length;

  function buildFullMarkdown(): string {
    const base = buildBriefMarkdown(
      {
        ...brief,
        summary: projectOverview,
        finalObjective,
        finalConfirmedScope,
        finalAssumptions,
        finalTimeline,
        finalOpenQuestions,
      },
      requirements,
      questions,
    );
    const overviewBlock = projectOverview.trim()
      ? `## Project Overview\n\n${projectOverview.trim()}\n\n`
      : '';
    const featuresBlock = featuresText.trim()
      ? `## Features\n\n${featuresText.trim()}\n\n`
      : '';
    const checklistMd = checklist.items
      .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.label}`)
      .join('\n');

    return `${overviewBlock}${base}\n${featuresBlock}## Deliverables Checklist (${checklistDone}/${checklist.items.length})\n\n${checklistMd}\n`;
  }

  async function handleCopyMarkdown() {
    const ok = await copyText(buildFullMarkdown(), 'md');
    onNotify(
      ok
        ? 'Project brief copied as Markdown.'
        : 'Unable to copy automatically — please use Download .md.',
    );
  }

  function handleDownloadMarkdown() {
    const slug = brief.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    triggerMarkdownDownload(
      `brief-${formatBriefNumber(brief.briefNumber)}-${slug || 'project'}.md`,
      buildFullMarkdown(),
    );
    onNotify('Markdown file downloaded.');
  }

  function handleAddChecklist(e: React.FormEvent) {
    e.preventDefault();
    const error = validateChecklistLabel(newChecklistLabel);
    if (error) {
      onNotify(error);
      return;
    }
    checklist.addItem(newChecklistLabel);
    setNewChecklistLabel('');
  }

  return (
    <main className="max-w-[1160px] mx-auto px-6 py-10 lg:py-14">
      {/* Action Toolbar (Hidden when printing to PDF) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-10 border-b border-[#DDD7CB]">
        <button
          type="button"
          onClick={onBackToAnalysis}
          className="inline-flex items-center gap-2 text-sm text-[#626A73] hover:text-[#14233C] transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Analysis
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {!isApproved && !brief.isSample && (
            <button
              type="button"
              disabled={rebuilding}
              onClick={onRebuildDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2D3744] border border-[#DDD7CB] rounded-[3px] hover:border-[#14233C] transition-colors whitespace-nowrap"
            >
              {rebuilding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Regenerate Draft
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2D3744] border border-[#DDD7CB] rounded-[3px] hover:border-[#14233C] transition-colors whitespace-nowrap"
          >
            {copiedId === 'md' ? (
              <Check className="w-3.5 h-3.5 text-[#1F6F78]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedId === 'md' ? 'Copied' : 'Copy Markdown'}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2D3744] border border-[#DDD7CB] rounded-[3px] hover:border-[#14233C] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download .md
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#14233C] text-white rounded-[3px] hover:bg-[#1F6F78] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Editorial Consulting Brief Sheet (Print Surface) */}
      <article className="print-surface editorial-sheet px-6 py-10 sm:px-10 lg:px-16 lg:py-16 max-w-[1040px] mx-auto">
        <header className="pb-10 mb-10 border-b border-[#14233C]/20">
          <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs tracking-[0.08em] text-[#626A73] mb-5">
            <span>
              Project Brief · No. {formatBriefNumber(brief.briefNumber)}
            </span>
            <span>
              {isApproved ? 'Approved' : 'In Review'} · Rev.{' '}
              {String(brief.revision).padStart(2, '0')}
            </span>
          </div>

          <h1 className="font-display text-3xl lg:text-[2.65rem] font-medium text-[#14233C] leading-[1.12] mb-4">
            {brief.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-sm text-[#626A73]">
            <span>Prepared for {brief.clientName}</span>
            <span aria-hidden="true">·</span>
            <span>Verified {formatShortDate(brief.updatedAt || brief.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>BriefReady by TEAM 404</span>
            {(brief.isSample || brief.isDemoData) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#94631E]">Demonstration Data</span>
              </>
            )}
          </div>
        </header>

        {/* Asymmetric 70 / 30 Editorial Reading Grid */}
        <div className="print-grid grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
          <div className="lg:col-span-8 space-y-10">
            <BriefSectionEditor
              index="1.0"
              title="Project Overview"
              value={projectOverview}
              disabled={isApproved}
              rows={3}
              onChange={setProjectOverview}
            />

            <BriefSectionEditor
              index="2.0"
              title="Objectives"
              value={finalObjective}
              disabled={isApproved}
              rows={4}
              onChange={setFinalObjective}
            />

            {/* 3.0 Confirmed Requirements Ledger */}
            <section className="print-break-avoid">
              <h2 className="font-display text-xl font-medium text-[#14233C] mb-3 flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#1F6F78] tabular-nums">
                  3.0
                </span>
                Confirmed Requirements
              </h2>
              {confirmedReqs.length === 0 ? (
                <p className="text-sm text-[#626A73]">
                  No requirements have been confirmed against source evidence yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#DDD7CB] border-t border-b border-[#DDD7CB]">
                  {confirmedReqs.map((r) => (
                    <li key={r.id} className="py-3 text-sm">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-medium text-[#14233C]">
                          <span className="font-mono text-xs text-[#626A73] mr-2">
                            {r.code}
                          </span>
                          {r.title}
                        </span>
                        <span className="font-mono text-[11px] text-[#1F6F78]">
                          {r.approved ? 'Approved' : 'Awaiting approval'}
                        </span>
                      </div>
                      {r.sourceQuote && (
                        <p className="mt-1 text-xs font-display italic text-[#626A73]">
                          “{r.sourceQuote}”
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <BriefSectionEditor
              index="4.0"
              title="Deliverables"
              value={finalConfirmedScope}
              disabled={isApproved}
              rows={5}
              onChange={setFinalConfirmedScope}
            />

            <BriefSectionEditor
              index="5.0"
              title="Features"
              value={featuresText}
              disabled={isApproved}
              rows={4}
              onChange={setFeaturesText}
            />

            <BriefSectionEditor
              index="6.0"
              title="Constraints & Assumptions"
              value={finalAssumptions}
              disabled={isApproved}
              rows={4}
              onChange={setFinalAssumptions}
            />

            <BriefSectionEditor
              index="6.1"
              title="Timeline & Milestones"
              value={finalTimeline}
              disabled={isApproved}
              rows={3}
              onChange={setFinalTimeline}
            />

            {/* 7.0 Missing Information */}
            <section className="print-break-avoid">
              <h2 className="font-display text-xl font-medium text-[#14233C] mb-3 flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#9A3931] tabular-nums">
                  7.0
                </span>
                Missing Information
              </h2>
              {missingReqs.length === 0 ? (
                <p className="text-sm text-[#1F6F78]">
                  All project-type checklist items have been addressed.
                </p>
              ) : (
                <ul className="space-y-2 text-sm text-[#2D3744] list-disc pl-5">
                  {missingReqs.map((r) => (
                    <li key={r.id}>
                      <span className="font-medium text-[#14233C]">{r.title}</span>
                      {r.rationale ? ` — ${r.rationale}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <BriefSectionEditor
              index="8.0"
              title="To Be Confirmed Fields"
              value={finalOpenQuestions}
              disabled={isApproved}
              rows={5}
              onChange={setFinalOpenQuestions}
            />

            {/* 9.0 Interactive Deliverables Checklist */}
            <section className="print-break-avoid">
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="font-display text-xl font-medium text-[#14233C] flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[#1F6F78] tabular-nums">
                    9.0
                  </span>
                  Deliverables Checklist
                </h2>
                <span className="font-mono text-xs text-[#626A73] tabular-nums">
                  {checklistDone} / {checklist.items.length} complete
                </span>
              </div>

              <ul className="divide-y divide-[#DDD7CB] border-t border-b border-[#DDD7CB]">
                {checklist.items.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => checklist.toggleItem(item.id)}
                        className="w-4 h-4 accent-[#1F6F78] shrink-0"
                      />
                      <span
                        className={
                          item.checked
                            ? 'text-[#626A73] line-through'
                            : 'text-[#14233C]'
                        }
                      >
                        {item.label}
                      </span>
                    </label>
                    <button
                      type="button"
                      aria-label={`Remove ${item.label}`}
                      onClick={() => checklist.removeItem(item.id)}
                      className="no-print p-1 text-[#626A73] hover:text-[#9A3931]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>

              <form
                onSubmit={handleAddChecklist}
                noValidate
                className="no-print mt-3 flex gap-3 items-center"
              >
                <label htmlFor="new-checklist-item" className="sr-only">
                  Add deliverable checklist item
                </label>
                <input
                  id="new-checklist-item"
                  type="text"
                  maxLength={200}
                  value={newChecklistLabel}
                  onChange={(e) => setNewChecklistLabel(e.target.value)}
                  placeholder="Add deliverable checklist item..."
                  className="flex-1 py-2 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1F6F78] border border-[#DDD7CB] rounded-[3px] hover:border-[#1F6F78]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </section>
          </div>

          {/* Right Margin Notes Column */}
          <aside className="print-margin-notes lg:col-span-4 space-y-8 text-sm">
            <div className="pt-4 border-t border-[#DDD7CB]">
              <h2 className="font-mono text-[11px] tracking-[0.08em] text-[#626A73] mb-3">
                Verification Summary
              </h2>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#626A73]">Confirmed items</dt>
                  <dd className="font-mono tabular-nums text-[#1F6F78] font-medium">
                    {confirmedReqs.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#626A73]">Unclear items</dt>
                  <dd className="font-mono tabular-nums text-[#94631E] font-medium">
                    {requirements.filter((r) => r.classification === 'unclear').length}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#626A73]">Missing decisions</dt>
                  <dd className="font-mono tabular-nums text-[#9A3931] font-medium">
                    {missingReqs.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-[#DDD7CB]">
                  <dt className="text-[#626A73]">Designer approved</dt>
                  <dd className="font-mono tabular-nums text-[#14233C] font-medium">
                    {approvedReqCount} / {requirements.length}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-4 border-t border-[#DDD7CB]">
              <h2 className="font-mono text-[11px] tracking-[0.08em] text-[#626A73] mb-2">
                Source Grounding
              </h2>
              <p className="text-[13px] leading-relaxed text-[#2D3744]">
                Confirmed entries link directly to verbatim client phrasing.
                Assumptions and missing checklist gaps are clearly isolated so
                unapproved ideas never enter scope silently.
              </p>
            </div>

            <div className="pt-4 border-t border-[#DDD7CB]">
              <h2 className="font-mono text-[11px] tracking-[0.08em] text-[#626A73] mb-2">
                Open Items
              </h2>
              <p className="text-[13px] leading-relaxed text-[#2D3744]">
                {openQuestions.length === 0
                  ? 'All clarification questions have been marked resolved.'
                  : `${openQuestions.length} clarification question${
                      openQuestions.length === 1 ? '' : 's'
                    } remain open pending client confirmation.`}
              </p>
            </div>

            {/* Print-only Sign-off Block */}
            <div className="print-only pt-8 mt-8 border-t border-[#DDD7CB]">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[#626A73] mb-6">
                Client Sign-Off
              </p>
              <div className="space-y-6 text-xs text-[#626A73]">
                <div className="border-b border-[#14233C]/40 pb-1">Signature</div>
                <div className="border-b border-[#14233C]/40 pb-1">Name & Title</div>
                <div className="border-b border-[#14233C]/40 pb-1">Date</div>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {/* Save & Approval Bar (Hidden when printing) */}
      <div className="no-print max-w-[1040px] mx-auto mt-8 pt-6 border-t border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <span className="text-xs text-[#626A73]">
          {isApproved
            ? 'This brief is locked as Approved. Reopen to edit sections.'
            : isDirty
            ? 'You have unsaved edits to this project brief.'
            : 'All brief sections are saved.'}
        </span>

        <div className="flex flex-wrap items-center gap-3">
          {!isApproved && (
            <button
              type="button"
              disabled={!isDirty || saving}
              onClick={() => {
                setSavedOverview(projectOverview);
                setSavedFeatures(featuresText);
                onSaveSections({
                  finalObjective,
                  finalConfirmedScope,
                  finalAssumptions,
                  finalTimeline,
                  finalOpenQuestions,
                });
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border border-[#14233C] text-[#14233C] rounded-[3px] hover:bg-[#14233C] hover:text-white disabled:opacity-40 transition-colors"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save Changes
            </button>
          )}

          <button
            type="button"
            onClick={onToggleApprove}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium rounded-[3px] transition-colors ${
              isApproved
                ? 'border border-[#DDD7CB] text-[#14233C] hover:border-[#14233C]'
                : 'bg-[#1F6F78] text-white hover:bg-[#18575E]'
            }`}
          >
            <Check className="w-4 h-4" />
            {isApproved ? 'Reopen for Revision' : 'Mark Brief Approved'}
          </button>
        </div>
      </div>
    </main>
  );
}

interface BriefSectionEditorProps {
  index: string;
  title: string;
  value: string;
  disabled: boolean;
  rows: number;
  onChange: (val: string) => void;
}

function BriefSectionEditor({
  index,
  title,
  value,
  disabled,
  rows,
  onChange,
}: BriefSectionEditorProps) {
  const fieldId = `brief-section-${index.replace(/[^a-zA-Z0-9]/g, '-')}`;
  return (
    <section className="print-break-avoid">
      <label
        htmlFor={fieldId}
        className="font-display text-xl font-medium text-[#14233C] mb-3 flex items-baseline gap-3 cursor-pointer"
      >
        <span className="font-mono text-xs text-[#1F6F78] tabular-nums">
          {index}
        </span>
        {title}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Add editorial notes for this section..."
        className="print-textarea w-full p-3.5 -mx-3.5 text-[15px] leading-[1.7] text-[#2D3744] bg-transparent border border-transparent hover:border-[#DDD7CB] focus:bg-[#FAF8F4] focus:border-[#1F6F78] focus:outline-none disabled:hover:border-transparent resize-y transition-colors"
      />
      <div className="print-prose text-[10.5pt] leading-[1.6] text-[#2D3744]">
        {value.trim() || '—'}
      </div>
    </section>
  );
}
