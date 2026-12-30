import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText, Loader2, Search } from 'lucide-react';
import {
  AnalysisTab,
  Brief,
  ClientQuestion,
  Requirement,
} from '../types';
import { formatBriefNumber } from '../lib/markdownExport';
import { computeRequirementMetrics } from '../utils/evidence';
import { ApprovalFilter, filterRequirements } from '../utils/filters';
import { RequirementSection } from './RequirementSection';
import { EvidenceInspector } from './EvidenceInspector';
import { ClarificationSection } from './ClarificationSection';
import { SegmentedTabs } from './ui/SegmentedTabs';

interface AnalysisViewProps {
  brief: Brief;
  requirements: Requirement[];
  questions: ClientQuestion[];
  buildingBrief: boolean;
  onBack: () => void;
  onUpdateRequirement: (updated: Requirement) => void;
  onUpdateQuestion: (updated: ClientQuestion) => void;
  onBuildFinalBrief: () => void;
  onOpenExistingBrief: () => void;
  onNotify: (msg: string) => void;
}

export function AnalysisView({
  brief,
  requirements,
  questions,
  buildingBrief,
  onBack,
  onUpdateRequirement,
  onUpdateQuestion,
  onBuildFinalBrief,
  onOpenExistingBrief,
  onNotify,
}: AnalysisViewProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('overview');
  const [selectedReqId, setSelectedReqId] = useState<string | null>(
    requirements[0]?.id || null,
  );
  const [reqQuery, setReqQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('all');

  useEffect(() => {
    if (!requirements.some((r) => r.id === selectedReqId)) {
      setSelectedReqId(requirements[0]?.id || null);
    }
  }, [brief.id, requirements, selectedReqId]);

  const metrics = useMemo(
    () => computeRequirementMetrics(requirements),
    [requirements],
  );

  const visibleRequirements = useMemo(
    () => filterRequirements(requirements, reqQuery, approvalFilter),
    [requirements, reqQuery, approvalFilter],
  );

  const confirmedReqs = useMemo(
    () => visibleRequirements.filter((r) => r.classification === 'confirmed'),
    [visibleRequirements],
  );
  const unclearReqs = useMemo(
    () => visibleRequirements.filter((r) => r.classification === 'unclear'),
    [visibleRequirements],
  );
  const missingReqs = useMemo(
    () => visibleRequirements.filter((r) => r.classification === 'missing'),
    [visibleRequirements],
  );

  const openQuestionsCount = useMemo(
    () => questions.filter((q) => !q.resolved).length,
    [questions],
  );

  const selectedReq = useMemo(
    () => requirements.find((r) => r.id === selectedReqId) || null,
    [requirements, selectedReqId],
  );

  function handleInspectRequirement(req: Requirement) {
    setSelectedReqId(req.id);
    setActiveTab('evidence');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="max-w-[1160px] mx-auto px-6 py-10 lg:py-14">
      {/* Honest Demonstration Data Banner */}
      {(brief.isSample || brief.isDemoData) && (
        <div className="mb-8 px-5 py-3 border border-[#DDD7CB] bg-[#F2EFE8] text-xs text-[#2D3744] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="font-medium text-[#14233C]">
              Demonstration data:
            </strong>{' '}
            Showing structured sample analysis for frontend review. Sign in with
            Google to run live extraction and save changes to your cloud archive.
          </span>
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DDD7CB]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#626A73] mb-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 hover:text-[#14233C] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              No. {formatBriefNumber(brief.briefNumber)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{brief.clientName}</span>
          </div>
          <h1 className="font-display text-3xl lg:text-[2.25rem] font-medium text-[#14233C] leading-tight">
            {brief.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#2D3744] max-w-[68ch]">
            {brief.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!brief.isSample && (
            <button
              type="button"
              onClick={onOpenExistingBrief}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#14233C] border border-[#DDD7CB] rounded-[3px] hover:border-[#14233C] transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              Final Brief
            </button>
          )}
          <button
            type="button"
            disabled={buildingBrief}
            onClick={onBuildFinalBrief}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] disabled:opacity-70 transition-colors whitespace-nowrap"
          >
            {buildingBrief ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Drafting brief…
              </>
            ) : (
              <>
                {brief.isSample ? 'Open Final Brief' : 'Build Final Brief'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Unboxed Summary Counts + Section Tabs */}
      <div className="py-5 border-b border-[#DDD7CB] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm tabular-nums">
          <span className="text-[#14233C] font-medium">
            {metrics.total} Requirements
          </span>
          <span aria-hidden="true" className="text-[#DDD7CB]">|</span>
          <span className="text-[#1F6F78]">{metrics.confirmed} Confirmed</span>
          <span aria-hidden="true" className="text-[#626A73]">·</span>
          <span className="text-[#94631E]">{metrics.unclear} Unclear</span>
          <span aria-hidden="true" className="text-[#626A73]">·</span>
          <span className="text-[#9A3931]">{metrics.missing} Missing</span>
          <span aria-hidden="true" className="text-[#626A73]">·</span>
          <span className="text-[#626A73]">
            {metrics.approved} Designer approved
          </span>
        </div>

        <div className="self-start lg:self-auto">
          <SegmentedTabs
            ariaLabel="Analysis views"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'overview', label: 'Requirement Analysis' },
              { value: 'evidence', label: 'Evidence Inspector' },
              { value: 'clarification', label: `Clarification (${openQuestionsCount})` },
            ]}
          />
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="view-transition">
          <div className="py-4 border-b border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <label htmlFor="req-search" className="sr-only">
                Filter requirements by keyword or code
              </label>
              <Search className="w-4 h-4 text-[#626A73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="req-search"
                type="search"
                value={reqQuery}
                onChange={(e) => setReqQuery(e.target.value)}
                placeholder="Filter by keyword, category, or R-01"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/80"
              />
            </div>

            <SegmentedTabs
              ariaLabel="Filter requirements by designer approval"
              value={approvalFilter}
              onChange={setApprovalFilter}
              options={[
                { value: 'all', label: 'All items' },
                { value: 'approved', label: 'Approved' },
                { value: 'pending', label: 'Awaiting approval' },
              ]}
            />
          </div>
          <RequirementSection
            title="Confirmed"
            subtitle="Explicitly stated and supported by the original client message. Designer approval is tracked separately."
            classification="confirmed"
            requirements={confirmedReqs}
            rawRequest={brief.rawRequest}
            selectedReqId={selectedReqId}
            onSelectInspect={handleInspectRequirement}
            onUpdateRequirement={onUpdateRequirement}
          />
          <RequirementSection
            title="Unclear"
            subtitle="Vague wording, conditional goals, or conflicting statements awaiting clarification."
            classification="unclear"
            requirements={unclearReqs}
            rawRequest={brief.rawRequest}
            selectedReqId={selectedReqId}
            onSelectInspect={handleInspectRequirement}
            onUpdateRequirement={onUpdateRequirement}
          />
          <RequirementSection
            title="Missing"
            subtitle="Essential web-design checklist items absent from the client request."
            classification="missing"
            requirements={missingReqs}
            rawRequest={brief.rawRequest}
            selectedReqId={selectedReqId}
            onSelectInspect={handleInspectRequirement}
            onUpdateRequirement={onUpdateRequirement}
          />
        </div>
      )}

      {activeTab === 'evidence' && (
        <EvidenceInspector
          rawRequest={brief.rawRequest}
          requirements={requirements}
          selectedRequirement={selectedReq}
          onSelectRequirement={(req) => setSelectedReqId(req.id)}
          onUpdateRequirement={onUpdateRequirement}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'clarification' && (
        <ClarificationSection
          brief={brief}
          questions={questions}
          onUpdateQuestion={onUpdateQuestion}
          onNotify={onNotify}
        />
      )}
    </main>
  );
}
