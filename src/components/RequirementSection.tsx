import { useState } from 'react';
import { Check, Pencil, Search } from 'lucide-react';
import { Classification, Requirement } from '../types';
import { verifyExactQuotation } from '../utils/evidence';

interface RequirementSectionProps {
  title: string;
  subtitle: string;
  classification: Classification;
  requirements: Requirement[];
  rawRequest: string;
  selectedReqId: string | null;
  onSelectInspect: (req: Requirement) => void;
  onUpdateRequirement: (updated: Requirement) => void;
}

const ACCENT_TEXT: Record<Classification, string> = {
  confirmed: 'text-[#1F6F78]',
  unclear: 'text-[#94631E]',
  missing: 'text-[#9A3931]',
};

export function RequirementSection({
  title,
  subtitle,
  classification,
  requirements,
  rawRequest,
  selectedReqId,
  onSelectInspect,
  onUpdateRequirement,
}: RequirementSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editRationale, setEditRationale] = useState('');
  const [editClassification, setEditClassification] =
    useState<Classification>(classification);
  const [editError, setEditError] = useState<string | null>(null);

  function startEdit(req: Requirement) {
    setEditingId(req.id);
    setEditTitle(req.title);
    setEditCategory(req.category);
    setEditRationale(req.rationale);
    setEditClassification(req.classification);
    setEditError(null);
  }

  function saveEdit(req: Requirement) {
    if (!editTitle.trim()) {
      setEditError('Requirement name cannot be empty.');
      return;
    }
    setEditError(null);
    onUpdateRequirement({
      ...req,
      title: editTitle.trim(),
      category: editCategory.trim() || req.category,
      rationale: editRationale.trim(),
      classification: editClassification,
    });
    setEditingId(null);
  }

  return (
    <section aria-labelledby={`section-${classification}`} className="py-8 border-b border-[#DDD7CB]">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#14233C]/15">
        <div>
          <h2
            id={`section-${classification}`}
            className="font-display text-2xl font-medium text-[#14233C] flex items-baseline gap-3"
          >
            <span>{title}</span>
            <span className={`font-mono text-sm tabular-nums ${ACCENT_TEXT[classification]}`}>
              {requirements.length}
            </span>
          </h2>
          <p className="text-sm text-[#626A73] mt-1">{subtitle}</p>
        </div>
      </div>

      {requirements.length === 0 ? (
        <p className="py-6 text-sm text-[#626A73]">
          No requirements currently classified under {title.toLowerCase()}.
        </p>
      ) : (
        <div className="divide-y divide-[#DDD7CB]">
          {requirements.map((req) => {
            const isEditing = editingId === req.id;
            const isSelected = req.id === selectedReqId;
            const quoteCheck = verifyExactQuotation(rawRequest, req.sourceQuote);

            return (
              <article
                key={req.id}
                className={`py-5 px-3 -mx-3 transition-colors ${
                  isSelected ? 'bg-[#F2EFE8]' : 'hover:bg-[#F2EFE8]/45'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-4 bg-[#FFFFFF] border border-[#DDD7CB] p-5">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor={`edit-title-${req.id}`}
                          className="block font-mono text-[11px] text-[#626A73] mb-1"
                        >
                          Requirement name
                        </label>
                        <input
                          id={`edit-title-${req.id}`}
                          type="text"
                          required
                          maxLength={240}
                          value={editTitle}
                          aria-invalid={Boolean(editError)}
                          aria-describedby={editError ? `edit-title-err-${req.id}` : undefined}
                          onChange={(e) => {
                            setEditTitle(e.target.value);
                            if (editError && e.target.value.trim()) {
                              setEditError(null);
                            }
                          }}
                          className="w-full py-1.5 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                        />
                        {editError && (
                          <p id={`edit-title-err-${req.id}`} className="field-error-text">
                            {editError}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-cat-${req.id}`}
                          className="block font-mono text-[11px] text-[#626A73] mb-1"
                        >
                          Category
                        </label>
                        <input
                          id={`edit-cat-${req.id}`}
                          type="text"
                          maxLength={80}
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="w-full py-1.5 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`edit-desc-${req.id}`}
                        className="block font-mono text-[11px] text-[#626A73] mb-1"
                      >
                        Description / verification rationale
                      </label>
                      <textarea
                        id={`edit-desc-${req.id}`}
                        rows={2}
                        maxLength={1500}
                        value={editRationale}
                        onChange={(e) => setEditRationale(e.target.value)}
                        className="w-full p-2.5 text-sm bg-[#FAF8F4] border border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center gap-1 p-1 bg-[#F2EFE8] rounded-[4px]">
                        {(['confirmed', 'unclear', 'missing'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setEditClassification(status)}
                            className={`px-3 py-1 text-xs font-medium rounded-[3px] transition-colors ${
                              editClassification === status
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
                        ))}
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 text-[#626A73] hover:text-[#14233C]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(req)}
                          className="px-4 py-1.5 font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E]"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* Details */}
                    <div className="lg:col-span-8 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#626A73] mb-1.5">
                        <span className="font-mono tabular-nums">{req.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            quoteCheck.matched
                              ? 'text-[#1F6F78]'
                              : 'text-[#626A73]'
                          }
                        >
                          {quoteCheck.matched
                            ? `Verified quote · L${String(quoteCheck.lineStart).padStart(2, '0')}`
                            : 'No verbatim quote'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            req.approved
                              ? 'text-[#1F6F78] font-medium'
                              : 'text-[#626A73]'
                          }
                        >
                          {req.approved ? 'Approved by designer' : 'Awaiting approval'}
                        </span>
                        {req.semanticStatus === 'contradicted' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#9A3931] font-medium">
                              Contradicted
                            </span>
                          </>
                        )}
                        {req.semanticStatus !== 'contradicted' && req.requiresHumanReview && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#94631E]">
                              Review needed
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-medium text-[#14233C] leading-snug mb-1.5">
                        {req.title}
                      </h3>

                      {req.rationale && (
                        <p className="text-sm leading-relaxed text-[#2D3744] max-w-[66ch]">
                          {req.rationale}
                        </p>
                      )}

                      {req.sourceQuote && (
                        <p className="mt-2 font-display italic text-[14px] text-[#626A73]">
                          Evidence: “{req.sourceQuote}”
                        </p>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRequirement({ ...req, approved: !req.approved })
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                          req.approved
                            ? 'border border-[#1F6F78] text-[#1F6F78] bg-[#1F6F78]/[0.05]'
                            : 'border border-[#DDD7CB] text-[#14233C] hover:border-[#1F6F78] hover:text-[#1F6F78]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {req.approved ? 'Approved' : 'Approve'}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(req)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2D3744] border border-[#DDD7CB] rounded-[3px] hover:border-[#14233C] transition-colors whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectInspect(req)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F6F78] hover:underline whitespace-nowrap"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
