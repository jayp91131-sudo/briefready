import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, Trash2 } from 'lucide-react';
import { Brief } from '../types';
import { formatBriefNumber, formatShortDate } from '../lib/markdownExport';
import { filterBriefs } from '../utils/filters';
import { SegmentedTabs } from './ui/SegmentedTabs';

interface ArchiveViewProps {
  briefs: Brief[];
  loading: boolean;
  userSignedIn: boolean;
  userName?: string | null;
  onSignIn: () => void;
  onNewBrief: () => void;
  onOpenBrief: (brief: Brief) => void;
  onOpenSample: () => void;
  onDeleteBrief: (briefId: string) => void;
}

export function ArchiveView({
  briefs,
  loading,
  userSignedIn,
  userName,
  onSignIn,
  onNewBrief,
  onOpenBrief,
  onOpenSample,
  onDeleteBrief,
}: ArchiveViewProps) {
  const [queryText, setQueryText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_review' | 'approved'>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterBriefs(briefs, statusFilter, queryText),
    [briefs, queryText, statusFilter],
  );

  if (!userSignedIn) {
    return (
      <main className="max-w-[900px] mx-auto px-6 py-20">
        <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-3">
          Private Project Archive
        </p>
        <h1 className="font-display text-3xl lg:text-4xl font-medium text-[#14233C] mb-4">
          Sign in to save and manage your client briefs.
        </h1>
        <p className="text-[16px] leading-relaxed text-[#2D3744] max-w-[56ch] mb-8">
          Each designer account stores client requests, verified evidence
          quotes, unanswered questions, and final project briefs privately in the
          cloud.
        </p>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 text-sm font-medium bg-[#14233C] text-white rounded-[3px] hover:bg-[#1F6F78] transition-colors"
          >
            Continue with Google
          </button>
          <button
            type="button"
            onClick={onOpenSample}
            className="text-sm font-medium text-[#1F6F78] border-b border-[#1F6F78]/50 pb-0.5 hover:border-[#1F6F78]"
          >
            Preview sample brief instead
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1160px] mx-auto px-6 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#DDD7CB]">
        <div>
          <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-2">
            {userName ? `${userName} · Cloud Archive` : 'Cloud Archive'}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-medium text-[#14233C]">
            Project Briefs
          </h1>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onOpenSample}
            className="text-sm font-medium text-[#626A73] hover:text-[#14233C] transition-colors whitespace-nowrap"
          >
            Sample brief
          </button>
          <button
            type="button"
            onClick={onNewBrief}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Request
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD7CB]">
        <div className="self-start">
          <SegmentedTabs
            ariaLabel="Filter briefs by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'in_review', label: 'In Review' },
              { value: 'approved', label: 'Approved' },
            ]}
          />
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="archive-search" className="sr-only">
            Filter briefs by project or client
          </label>
          <Search className="w-4 h-4 text-[#626A73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="archive-search"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter by project or client"
            className="w-full pl-9 pr-3 py-2 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/80"
          />
        </div>
      </div>

      {/* Archive List */}
      {loading ? (
        <div className="divide-y divide-[#DDD7CB]">
          {[1, 2, 3].map((row) => (
            <div key={row} className="py-6 animate-pulse flex items-center justify-between gap-6">
              <div className="space-y-2.5 flex-1">
                <div className="h-5 w-64 bg-[#F2EFE8]" />
                <div className="h-3.5 w-44 bg-[#F2EFE8]" />
              </div>
              <div className="h-4 w-36 bg-[#F2EFE8]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <h2 className="font-display text-2xl font-medium text-[#14233C] mb-3">
            {briefs.length === 0 ? 'No saved briefs yet' : 'No matching briefs'}
          </h2>
          <p className="text-sm leading-relaxed text-[#626A73] mb-7">
            {briefs.length === 0
              ? 'Paste your first client email to extract verified requirements, or explore the Oakwood Studio specimen brief.'
              : 'Try clearing your search or switching the status filter above.'}
          </p>
          {briefs.length === 0 && (
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={onNewBrief}
                className="px-5 py-2.5 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] transition-colors"
              >
                Create First Brief
              </button>
              <button
                type="button"
                onClick={onOpenSample}
                className="text-sm font-medium text-[#14233C] border-b border-[#14233C]/40 pb-0.5 hover:text-[#1F6F78] hover:border-[#1F6F78]"
              >
                Open specimen
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#DDD7CB]">
          {filtered.map((brief) => (
            <div
              key={brief.id}
              className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F2EFE8]/45 px-2 -mx-2 transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenBrief(brief)}
                className="text-left flex-1 min-w-0 group"
              >
                <div className="flex items-baseline gap-3 mb-1">
                  <span className="font-mono text-xs text-[#626A73] tabular-nums shrink-0">
                    No. {formatBriefNumber(brief.briefNumber)}
                  </span>
                  <h2 className="font-display text-xl font-medium text-[#14233C] group-hover:text-[#1F6F78] transition-colors truncate">
                    {brief.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#626A73]">
                  <span>{brief.clientName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {brief.status === 'approved' ? 'Approved' : 'In review'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Rev. {String(brief.revision).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatShortDate(brief.updatedAt)}</span>
                </div>
              </button>

              <div className="flex flex-wrap items-center gap-5 shrink-0">
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span className="text-[#1F6F78]">
                    {brief.confirmedCount} confirmed
                  </span>
                  <span className="text-[#94631E]">
                    {brief.unclearCount} unclear
                  </span>
                  <span className="text-[#9A3931]">
                    {brief.missingCount} missing
                  </span>
                </div>

                {pendingDeleteId === brief.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBrief(brief.id);
                        setPendingDeleteId(null);
                      }}
                      className="text-[#9A3931] font-medium hover:underline"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(null)}
                      className="text-[#626A73] hover:text-[#14233C]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${brief.title}`}
                    onClick={() => setPendingDeleteId(brief.id)}
                    className="p-1.5 text-[#626A73] hover:text-[#9A3931] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenBrief(brief)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14233C] hover:text-[#1F6F78] transition-colors"
                >
                  Open
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
