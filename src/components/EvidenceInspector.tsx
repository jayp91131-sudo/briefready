import { useEffect, useState } from 'react';
import { Check, FileSearch } from 'lucide-react';
import { Classification, Requirement } from '../types';
import {
  classifySemanticSupport,
  splitLineForHighlight,
  verifyExactQuotation,
} from '../utils/evidence';
import { StatusBadge } from './ui/StatusBadge';

interface EvidenceInspectorProps {
  rawRequest: string;
  requirements: Requirement[];
  selectedRequirement: Requirement | null;
  onSelectRequirement: (req: Requirement) => void;
  onUpdateRequirement: (updated: Requirement) => void;
  onNotify: (msg: string) => void;
}

export function EvidenceInspector({
  rawRequest,
  requirements,
  selectedRequirement,
  onSelectRequirement,
  onUpdateRequirement,
  onNotify,
}: EvidenceInspectorProps) {
  const activeReq = selectedRequirement || requirements[0] || null;
  const [noteDraft, setNoteDraft] = useState(activeReq?.designerNote || '');

  useEffect(() => {
    setNoteDraft(activeReq?.designerNote || '');
  }, [activeReq?.id, activeReq?.designerNote]);

  if (!activeReq) {
    return (
      <div className="py-16 text-center text-sm text-[#626A73]">
        No extracted requirements available to inspect.
      </div>
    );
  }

  const lines = rawRequest.split(/\r?\n/);
  const exactCheck = verifyExactQuotation(rawRequest, activeReq.sourceQuote);
  const fallbackSemantic = classifySemanticSupport(
    activeReq.classification,
    activeReq.sourceQuote,
    exactCheck.matched,
  );

  const semanticDisplay = activeReq.semanticStatus
    ? {
        tone:
          activeReq.semanticStatus === 'explicitly_supported'
            ? 'text-[#1F6F78]'
            : activeReq.semanticStatus === 'partially_supported'
            ? 'text-[#94631E]'
            : 'text-[#9A3931]',
        label:
          activeReq.semanticStatus === 'explicitly_supported'
            ? 'Explicitly supported'
            : activeReq.semanticStatus === 'partially_supported'
            ? 'Partially supported'
            : activeReq.semanticStatus === 'contradicted'
            ? 'Contradicted'
            : 'Unsupported',
        detail:
          activeReq.semanticExplanation || fallbackSemantic.detail,
        needsReview: Boolean(activeReq.requiresHumanReview),
      }
    : {
        tone:
          fallbackSemantic.level === 'explicit'
            ? 'text-[#1F6F78]'
            : fallbackSemantic.level === 'conditional'
            ? 'text-[#94631E]'
            : 'text-[#9A3931]',
        label: fallbackSemantic.label,
        detail: fallbackSemantic.detail,
        needsReview: fallbackSemantic.level !== 'explicit',
      };

  return (
    <section aria-label="Evidence inspector" className="pt-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Selector Sidebar List */}
        <aside className="lg:col-span-4 border-t border-[#DDD7CB]">
          <p className="py-3 font-mono text-[11px] tracking-[0.06em] text-[#626A73] border-b border-[#DDD7CB]">
            Select requirement to verify
          </p>
          <div className="divide-y divide-[#DDD7CB] max-h-[560px] overflow-y-auto">
            {requirements.map((req) => {
              const isActive = req.id === activeReq.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => onSelectRequirement(req)}
                  className={`w-full text-left py-3.5 px-3 transition-colors ${
                    isActive ? 'bg-[#F2EFE8]' : 'hover:bg-[#F2EFE8]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-mono text-[#626A73]">{req.code}</span>
                    <StatusBadge classification={req.classification} />
                  </div>
                  <p className="text-sm font-medium text-[#14233C] leading-snug">
                    {req.title}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Verification Workspace */}
        <div className="lg:col-span-8 border border-[#DDD7CB] bg-[#FFFFFF]">
          <div className="px-6 py-5 border-b border-[#DDD7CB] bg-[#F2EFE8]/55">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#626A73] mb-1.5">
              <FileSearch className="w-3.5 h-3.5 text-[#1F6F78]" />
              <span>{activeReq.code}</span>
              <span aria-hidden="true">·</span>
              <span>{activeReq.category}</span>
            </div>
            <h2 className="font-display text-2xl font-medium text-[#14233C] leading-snug">
              {activeReq.title}
            </h2>
          </div>

          <div className="p-6 space-y-7">
            {/* Two Verification Checks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-[#DDD7CB]">
              <div className="p-4 border border-[#DDD7CB] bg-[#FAF8F4]">
                <span className="font-mono text-[11px] tracking-[0.06em] text-[#626A73] block mb-1.5">
                  Exact Quotation Verification
                </span>
                <p
                  className={`text-sm font-semibold mb-1 ${
                    exactCheck.matched ? 'text-[#1F6F78]' : 'text-[#9A3931]'
                  }`}
                >
                  {exactCheck.label}
                </p>
                <p className="text-xs text-[#626A73] leading-relaxed">
                  {exactCheck.matched
                    ? `Located verbatim on line ${exactCheck.lineStart}${
                        exactCheck.lineEnd > exactCheck.lineStart
                          ? `–${exactCheck.lineEnd}`
                          : ''
                      } of the original client text.`
                    : 'No matching exact wording was found inside the original request.'}
                </p>
              </div>

              <div className="p-4 border border-[#DDD7CB] bg-[#FAF8F4]">
                <span className="font-mono text-[11px] tracking-[0.06em] text-[#626A73] block mb-1.5">
                  Semantic Support Verification
                </span>
                <p className={`text-sm font-semibold mb-1 ${semanticDisplay.tone}`}>
                  {semanticDisplay.label}
                  {semanticDisplay.needsReview ? ' · Human review required' : ''}
                </p>
                <p className="text-xs text-[#626A73] leading-relaxed">
                  {semanticDisplay.detail}
                </p>
              </div>
            </div>

            {/* Highlighted Original Client Text */}
            <div>
              <div className="flex items-center justify-between gap-4 mb-2.5">
                <h3 className="font-mono text-xs tracking-[0.06em] text-[#626A73]">
                  Original Client Request
                </h3>
                {activeReq.sourceQuote && (
                  <span className="text-xs text-[#626A73]">
                    Highlighted phrase linked to {activeReq.code}
                  </span>
                )}
              </div>

              <div className="max-h-[300px] overflow-y-auto border border-[#DDD7CB] bg-[#FAF8F4] divide-y divide-[#DDD7CB]/50">
                {lines.map((line, index) => {
                  const lineNo = index + 1;
                  const segments = splitLineForHighlight(line, activeReq.sourceQuote);
                  const lineHasMatch = segments.some((s) => s.highlighted);
                  return (
                    <div
                      key={lineNo}
                      className={`px-4 py-2 flex items-baseline gap-4 text-sm leading-relaxed ${
                        lineHasMatch ? 'bg-[#FFFFFF]' : 'text-[#2D3744]'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-[#626A73] w-6 shrink-0 tabular-nums select-none">
                        {String(lineNo).padStart(2, '0')}
                      </span>
                      <span className="whitespace-pre-wrap break-words">
                        {segments.length === 0 || line === '' ? (
                          '\u00A0'
                        ) : (
                          segments.map((seg, i) =>
                            seg.highlighted ? (
                              <mark
                                key={i}
                                className={`px-1 py-0.5 rounded-[2px] text-[#14233C] font-medium ${
                                  activeReq.classification === 'confirmed'
                                    ? 'bg-[#1F6F78]/20'
                                    : 'bg-[#94631E]/22'
                                }`}
                              >
                                {seg.text}
                              </mark>
                            ) : (
                              <span key={i}>{seg.text}</span>
                            ),
                          )
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Designer Review & Classification State */}
            <div className="pt-5 border-t border-[#DDD7CB] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] text-[#626A73] block mb-2">
                    Classification
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#F2EFE8] rounded-[4px]">
                    {(['confirmed', 'unclear', 'missing'] as Classification[]).map(
                      (status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            onUpdateRequirement({ ...activeReq, classification: status })
                          }
                          className={`px-3 py-1.5 text-xs font-medium rounded-[3px] transition-colors ${
                            activeReq.classification === status
                              ? 'bg-[#FFFFFF] text-[#14233C]'
                              : 'text-[#626A73] hover:text-[#14233C]'
                          }`}
                        >
                          {status === 'confirmed'
                            ? 'Confirmed'
                            : status === 'unclear'
                            ? 'Unclear'
                            : 'Missing'}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-[#626A73] block mb-2">
                    Designer Review State
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRequirement({
                        ...activeReq,
                        approved: !activeReq.approved,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-[3px] transition-colors ${
                      activeReq.approved
                        ? 'border border-[#1F6F78] text-[#1F6F78] bg-[#1F6F78]/[0.05]'
                        : 'bg-[#1F6F78] text-white hover:bg-[#18575E]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {activeReq.approved ? 'Approved by Designer' : 'Approve Requirement'}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="inspector-note"
                  className="font-mono text-[11px] text-[#626A73] block mb-1.5"
                >
                  Reviewer Note
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="inspector-note"
                    type="text"
                    maxLength={1500}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Record scope boundary or follow-up comment..."
                    className="flex-1 py-2 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateRequirement({
                        ...activeReq,
                        designerNote: noteDraft.trim(),
                      });
                      onNotify('Reviewer note saved.');
                    }}
                    className="px-4 py-2 text-xs font-medium border border-[#DDD7CB] text-[#14233C] rounded-[3px] hover:border-[#1F6F78] hover:text-[#1F6F78] whitespace-nowrap"
                  >
                    Save note
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
