import { useMemo, useState } from 'react';
import { Check, Copy, Pencil } from 'lucide-react';
import { Brief, ClientQuestion, QuestionPriority } from '../types';
import { buildQuestionsEmail } from '../lib/markdownExport';
import { useClipboard } from '../hooks/useClipboard';
import { sortQuestionsByPriority } from '../utils/filters';

interface ClarificationSectionProps {
  brief: Brief;
  questions: ClientQuestion[];
  onUpdateQuestion: (updated: ClientQuestion) => void;
  onNotify: (msg: string) => void;
}

const GROUPS: Array<{
  priority: QuestionPriority;
  heading: string;
  description: string;
  accent: string;
}> = [
  {
    priority: 'high',
    heading: 'High-Impact Questions',
    description:
      'Decisions that materially change cost, architecture, platform choice, or launch deadline.',
    accent: 'text-[#9A3931]',
  },
  {
    priority: 'medium',
    heading: 'Medium-Impact Questions',
    description:
      'Content, workflow, and scope boundaries that reduce revision risk before build.',
    accent: 'text-[#94631E]',
  },
  {
    priority: 'low',
    heading: 'Low-Impact Questions',
    description:
      'Aesthetic preferences and secondary polish details that can align during kickoff.',
    accent: 'text-[#626A73]',
  },
];

export function ClarificationSection({
  brief,
  questions,
  onUpdateQuestion,
  onNotify,
}: ClarificationSectionProps) {
  const { copiedId, copyText } = useClipboard();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionDraft, setQuestionDraft] = useState('');
  const [contextDraft, setContextDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const orderedQuestions = useMemo(
    () => sortQuestionsByPriority(questions),
    [questions],
  );

  async function handleCopyEmail() {
    const ok = await copyText(buildQuestionsEmail(brief, questions), 'email');
    onNotify(
      ok ? 'Client clarification email copied.' : 'Unable to copy automatically.',
    );
  }

  function startEdit(q: ClientQuestion) {
    setEditingId(q.id);
    setQuestionDraft(q.question);
    setContextDraft(q.context);
    setEditError(null);
  }

  function saveEdit(q: ClientQuestion) {
    if (questionDraft.trim().length < 5) {
      setEditError('Question must be at least 5 characters.');
      return;
    }
    setEditError(null);
    onUpdateQuestion({
      ...q,
      question: questionDraft.trim(),
      context: contextDraft.trim(),
    });
    setEditingId(null);
    onNotify('Clarification question updated.');
  }

  return (
    <section aria-label="Client clarification questions" className="pt-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DDD7CB]">
        <div>
          <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-2">
            Prioritised Clarification Queue
          </p>
          <h2 className="font-display text-2xl font-medium text-[#14233C]">
            Questions to confirm with {brief.clientName}
          </h2>
        </div>
        <button
          type="button"
          onClick={handleCopyEmail}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#14233C] text-white rounded-[3px] hover:bg-[#1F6F78] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          {copiedId === 'email' ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copiedId === 'email' ? 'Email Copied' : 'Copy Questions Email'}
        </button>
      </div>

      {GROUPS.map((group) => {
        const items = orderedQuestions.filter((q) => q.priority === group.priority);
        if (items.length === 0) return null;

        return (
          <div key={group.priority} className="pt-8">
            <div className="pb-3 border-b border-[#14233C]/15">
              <h3 className="font-display text-xl font-medium text-[#14233C] flex items-baseline gap-3">
                <span>{group.heading}</span>
                <span className={`font-mono text-xs tabular-nums ${group.accent}`}>
                  {items.length}
                </span>
              </h3>
              <p className="text-xs text-[#626A73] mt-1">{group.description}</p>
            </div>

            <div className="divide-y divide-[#DDD7CB]">
              {items.map((q) => {
                const isEditing = editingId === q.id;
                const answerDraft = answerDrafts[q.id] ?? q.clientAnswer;

                return (
                  <article key={q.id} className="py-6">
                    {isEditing ? (
                      <div className="space-y-4 bg-[#FFFFFF] border border-[#DDD7CB] p-5">
                        <div>
                          <label
                            htmlFor={`q-edit-${q.id}`}
                            className="block font-mono text-[11px] text-[#626A73] mb-1"
                          >
                            Question text
                          </label>
                          <textarea
                            id={`q-edit-${q.id}`}
                            rows={2}
                            required
                            maxLength={800}
                            value={questionDraft}
                            aria-invalid={Boolean(editError)}
                            aria-describedby={editError ? `q-edit-err-${q.id}` : undefined}
                            onChange={(e) => {
                              setQuestionDraft(e.target.value);
                              if (editError && e.target.value.trim().length >= 5) {
                                setEditError(null);
                              }
                            }}
                            className="w-full p-2.5 text-sm bg-[#FAF8F4] border border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                          />
                          {editError && (
                            <p id={`q-edit-err-${q.id}`} className="field-error-text">
                              {editError}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor={`q-ctx-${q.id}`}
                            className="block font-mono text-[11px] text-[#626A73] mb-1"
                          >
                            Why this question matters
                          </label>
                          <input
                            id={`q-ctx-${q.id}`}
                            type="text"
                            maxLength={800}
                            value={contextDraft}
                            onChange={(e) => setContextDraft(e.target.value)}
                            className="w-full py-1.5 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C]"
                          />
                        </div>
                        <div className="flex justify-end gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 text-[#626A73] hover:text-[#14233C]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(q)}
                            className="px-4 py-1.5 font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E]"
                          >
                            Save Question
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-7">
                          <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                            {q.requirementCode && (
                              <span className="font-mono text-[#626A73]">
                                Ref {q.requirementCode}
                              </span>
                            )}
                            {q.requirementCode && (
                              <span aria-hidden="true" className="text-[#DDD7CB]">·</span>
                            )}
                            <span
                              className={
                                q.resolved
                                  ? 'text-[#1F6F78] font-medium'
                                  : group.accent
                              }
                            >
                              {q.resolved ? 'Resolved' : 'Open'}
                            </span>
                          </div>

                          <h4
                            className={`font-display text-lg font-medium leading-snug mb-1.5 ${
                              q.resolved
                                ? 'text-[#626A73] line-through'
                                : 'text-[#14233C]'
                            }`}
                          >
                            {q.question}
                          </h4>

                          {q.context && (
                            <p className="text-sm text-[#626A73] leading-relaxed">
                              Why it matters: {q.context}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                            <button
                              type="button"
                              onClick={() => startEdit(q)}
                              className="inline-flex items-center gap-1 text-[#2D3744] hover:text-[#1F6F78]"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit question
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await copyText(q.question, q.id);
                                onNotify(
                                  ok ? 'Question copied.' : 'Copy unavailable.',
                                );
                              }}
                              className="inline-flex items-center gap-1 text-[#2D3744] hover:text-[#1F6F78]"
                            >
                              {copiedId === q.id ? (
                                <Check className="w-3 h-3 text-[#1F6F78]" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              {copiedId === q.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>

                        <div className="lg:col-span-5 flex flex-col justify-center gap-2.5">
                          <label htmlFor={`q-answer-${q.id}`} className="sr-only">
                            Client answer for {q.question}
                          </label>
                          <input
                            id={`q-answer-${q.id}`}
                            type="text"
                            maxLength={1500}
                            value={answerDraft}
                            onChange={(e) =>
                              setAnswerDrafts((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Record client answer..."
                            className="w-full py-2 text-sm bg-transparent border-b border-[#DDD7CB] focus:border-[#1F6F78] focus:outline-none text-[#14233C] placeholder:text-[#626A73]/70"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuestion({
                                ...q,
                                clientAnswer: answerDraft.trim(),
                                resolved:
                                  Boolean(answerDraft.trim()) || !q.resolved,
                              })
                            }
                            className="self-start text-xs font-medium text-[#1F6F78] hover:underline"
                          >
                            {answerDraft.trim() &&
                            answerDraft.trim() !== q.clientAnswer
                              ? 'Save & mark resolved'
                              : q.resolved
                              ? 'Reopen question'
                              : 'Mark resolved'}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
