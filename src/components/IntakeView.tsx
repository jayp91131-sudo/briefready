import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, RotateCcw } from 'lucide-react';
import { ProjectType, SourceType } from '../types';
import { SAMPLE_BRIEF_DATA } from '../lib/sampleBrief';
import {
  CLOTHING_EXAMPLE_REQUEST,
  getProjectTypeOption,
  PROJECT_TYPES,
} from '../data/projectChecklists';
import { IntakeFieldErrors, validateIntakeForm } from '../utils/validation';

interface IntakeViewProps {
  userSignedIn: boolean;
  submitting: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onSignIn: () => void;
  onSubmitLive: (payload: {
    title: string;
    clientName: string;
    sourceType: SourceType;
    projectType: ProjectType;
    rawRequest: string;
  }) => void;
  onPreviewDemo: (rawRequest: string, projectType: ProjectType) => void;
}

export function IntakeView({
  userSignedIn,
  submitting,
  errorMessage,
  onBack,
  onSignIn,
  onSubmitLive,
  onPreviewDemo,
}: IntakeViewProps) {
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('message');
  const [projectType, setProjectType] = useState<ProjectType>('ecommerce');
  const [rawRequest, setRawRequest] = useState('');
  const [fieldErrors, setFieldErrors] = useState<IntakeFieldErrors>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  const lineCount = rawRequest.trim() ? rawRequest.split(/\r?\n/).length : 0;
  const wordCount = rawRequest.trim()
    ? rawRequest.trim().split(/\s+/).length
    : 0;

  const activeChecklist = getProjectTypeOption(projectType);

  function loadClothingExample() {
    setTitle('Clothing Business Product Website');
    setClientName('Clothing Business');
    setSourceType('message');
    setProjectType('ecommerce');
    setRawRequest(CLOTHING_EXAMPLE_REQUEST);
    setFieldErrors({});
    setValidationError(null);
  }

  function loadArchitectureExample() {
    setTitle(SAMPLE_BRIEF_DATA.brief.title);
    setClientName(SAMPLE_BRIEF_DATA.brief.clientName);
    setSourceType(SAMPLE_BRIEF_DATA.brief.sourceType);
    setProjectType('portfolio');
    setRawRequest(SAMPLE_BRIEF_DATA.brief.rawRequest);
    setFieldErrors({});
    setValidationError(null);
  }

  function handleClear() {
    setTitle('');
    setClientName('');
    setRawRequest('');
    setFieldErrors({});
    setValidationError(null);
  }

  function validateInput(): boolean {
    const errors = validateIntakeForm({ title, clientName, rawRequest });
    setFieldErrors(errors);
    const firstError = errors.title || errors.clientName || errors.rawRequest || null;
    setValidationError(firstError);
    return Object.keys(errors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!validateInput()) return;

    onSubmitLive({
      title: title.trim(),
      clientName: clientName.trim(),
      sourceType,
      projectType,
      rawRequest: rawRequest.trim(),
    });
  }

  return (
    <main className="max-w-[980px] mx-auto px-6 py-12 lg:py-16">
      <div className="flex items-center justify-between gap-4 pb-8 border-b border-[#DDD7CB]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#626A73] hover:text-[#14233C] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <span className="font-mono text-xs text-[#626A73]">
          Step 1 of 4 · Request Intake
        </span>
      </div>

      <div className="pt-10 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl lg:text-4xl font-medium text-[#14233C] mb-3">
            Client Request Intake
          </h1>
          <p className="text-[16px] leading-relaxed text-[#2D3744] max-w-[60ch]">
            Paste the original client email, chat message, or discovery notes
            verbatim. Select a project type so missing checklist gaps are
            flagged accurately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0 text-xs">
          <button
            type="button"
            disabled={submitting}
            onClick={loadClothingExample}
            className="font-medium text-[#1F6F78] border-b border-[#1F6F78]/40 hover:border-[#1F6F78] pb-0.5 whitespace-nowrap"
          >
            Load clothing example
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={loadArchitectureExample}
            className="font-medium text-[#626A73] hover:text-[#14233C] whitespace-nowrap"
          >
            Load studio email
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-9 view-transition">
        {/* Project Type Selector */}
        <fieldset disabled={submitting}>
          <legend className="text-xs font-medium tracking-[0.04em] text-[#626A73] mb-3">
            Project type & missing-info checklist
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PROJECT_TYPES.map((opt) => {
              const active = projectType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProjectType(opt.id)}
                  className={`text-left p-4 border transition-colors rounded-[3px] ${
                    active
                      ? 'border-[#1F6F78] bg-[#FFFFFF] text-[#14233C]'
                      : 'border-[#DDD7CB] bg-transparent text-[#2D3744] hover:border-[#14233C]/40'
                  }`}
                >
                  <span className="font-display text-[15px] font-medium block mb-1">
                    {opt.shortLabel}
                  </span>
                  <span className="text-xs text-[#626A73] leading-snug block">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-[#DDD7CB]/70 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#626A73]">
            <span className="font-mono text-[#14233C]">Checklist:</span>
            {activeChecklist.checklist.slice(0, 4).map((item) => (
              <span key={item}>· {item}</span>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label
              htmlFor="brief-title"
              className="block text-xs font-medium tracking-[0.04em] text-[#626A73] mb-2"
            >
              Project title
            </label>
            <input
              id="brief-title"
              type="text"
              required
              maxLength={160}
              value={title}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'brief-title-error' : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              disabled={submitting}
              placeholder="e.g. Clothing Business Product Website"
              className="w-full py-2.5 text-[16px] bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/60"
            />
            {fieldErrors.title && (
              <p id="brief-title-error" className="field-error-text">
                {fieldErrors.title}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="client-name"
              className="block text-xs font-medium tracking-[0.04em] text-[#626A73] mb-2"
            >
              Client or organization
            </label>
            <input
              id="client-name"
              type="text"
              required
              maxLength={120}
              value={clientName}
              aria-invalid={Boolean(fieldErrors.clientName)}
              aria-describedby={fieldErrors.clientName ? 'client-name-error' : undefined}
              onChange={(e) => {
                setClientName(e.target.value);
                if (fieldErrors.clientName) {
                  setFieldErrors((prev) => ({ ...prev, clientName: undefined }));
                }
              }}
              disabled={submitting}
              placeholder="e.g. Harbor Apparel"
              className="w-full py-2.5 text-[16px] bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/60"
            />
            {fieldErrors.clientName && (
              <p id="client-name-error" className="field-error-text">
                {fieldErrors.clientName}
              </p>
            )}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium tracking-[0.04em] text-[#626A73] mb-3">
            Source format
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2EFE8] rounded-[4px]">
            {([
              ['email', 'Email'],
              ['message', 'Message Thread'],
              ['notes', 'Discovery Notes'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={submitting}
                onClick={() => setSourceType(key)}
                className={`px-4 py-1.5 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                  sourceType === key
                    ? 'bg-[#FAF8F4] text-[#14233C]'
                    : 'text-[#626A73] hover:text-[#14233C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4 mb-2.5">
            <label
              htmlFor="raw-request"
              className="text-xs font-medium tracking-[0.04em] text-[#626A73]"
            >
              Original client request
            </label>
            <button
              type="button"
              disabled={submitting || (!title && !clientName && !rawRequest)}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-xs text-[#626A73] hover:text-[#9A3931] disabled:opacity-40 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Clear fields
            </button>
          </div>
          <textarea
            id="raw-request"
            rows={10}
            required
            maxLength={30000}
            value={rawRequest}
            aria-invalid={Boolean(fieldErrors.rawRequest)}
            aria-describedby={fieldErrors.rawRequest ? 'raw-request-error' : undefined}
            onChange={(e) => {
              setRawRequest(e.target.value);
              if (fieldErrors.rawRequest) {
                setFieldErrors((prev) => ({ ...prev, rawRequest: undefined }));
              }
            }}
            disabled={submitting}
            placeholder="Paste the client's message verbatim without summarizing..."
            className="w-full p-5 text-[15px] leading-[1.7] bg-[#FFFFFF] border border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/60 resize-y"
          />
          {fieldErrors.rawRequest && (
            <p id="raw-request-error" className="field-error-text">
              {fieldErrors.rawRequest}
            </p>
          )}
          <div className="mt-2 flex items-center justify-between font-mono text-xs text-[#626A73] tabular-nums">
            <span>
              {wordCount} words · {lineCount} lines
            </span>
            <span>{rawRequest.length.toLocaleString()} / 30,000 chars</span>
          </div>
        </div>

        {(validationError || errorMessage) && (
          <div
            role="alert"
            className="p-4 border border-[#9A3931]/40 bg-[#9A3931]/[0.04] text-sm text-[#9A3931]"
          >
            {validationError || errorMessage}
          </div>
        )}

        <div className="pt-5 border-t border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#626A73]">
            {userSignedIn ? (
              'Runs live extraction and saves privately to your cloud archive.'
            ) : (
              <span>
                Guest session: runs live analysis in your browser, or{' '}
                <button
                  type="button"
                  onClick={onSignIn}
                  className="text-[#1F6F78] underline"
                >
                  sign in with Google
                </button>{' '}
                to save briefs to your cloud archive.
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] disabled:opacity-70 transition-colors whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Request…
              </>
            ) : (
              <>
                Analyze Request
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
