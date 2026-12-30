import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AnalyzeResponse,
  Brief,
  BriefStatus,
  ClientQuestion,
  DraftBriefResponse,
  Requirement,
  SourceType,
} from '../types';

function safeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clamp(val: string, max: number): string {
  return (val || '').trim().slice(0, max);
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapBriefDoc(id: string, data: Record<string, unknown>): Brief {
  return {
    id,
    ownerId: String(data.ownerId || ''),
    briefNumber: typeof data.briefNumber === 'number' ? data.briefNumber : 1,
    title: String(data.title || 'Untitled Brief'),
    clientName: String(data.clientName || 'Client'),
    sourceType: (data.sourceType === 'message' || data.sourceType === 'notes'
      ? data.sourceType
      : 'email') as SourceType,
    rawRequest: String(data.rawRequest || ''),
    summary: String(data.summary || ''),
    status: (data.status === 'approved' ? 'approved' : 'in_review') as BriefStatus,
    revision: typeof data.revision === 'number' ? data.revision : 1,
    confirmedCount: typeof data.confirmedCount === 'number' ? data.confirmedCount : 0,
    unclearCount: typeof data.unclearCount === 'number' ? data.unclearCount : 0,
    missingCount: typeof data.missingCount === 'number' ? data.missingCount : 0,
    finalObjective: String(data.finalObjective || ''),
    finalConfirmedScope: String(data.finalConfirmedScope || ''),
    finalAssumptions: String(data.finalAssumptions || ''),
    finalTimeline: String(data.finalTimeline || ''),
    finalOpenQuestions: String(data.finalOpenQuestions || ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = clamp(
      user.displayName || user.email?.split('@')[0] || 'Designer',
      120,
    );
    const email = clamp(user.email || 'user@example.com', 200);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      if (existingData.displayName !== displayName || existingData.email !== email) {
        await updateDoc(ref, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserBriefs(uid: string): Promise<Brief[]> {
  const path = 'briefs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) =>
      mapBriefDoc(d.id, d.data() as Record<string, unknown>),
    );
    return items.sort(
      (a, b) => (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadBriefDetails(
  uid: string,
  briefId: string,
): Promise<{ requirements: Requirement[]; questions: ClientQuestion[] }> {
  const reqPath = `briefs/${briefId}/requirements`;
  const qPath = `briefs/${briefId}/questions`;
  try {
    const reqQuery = query(
      collection(db, 'briefs', briefId, 'requirements'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const qQuery = query(
      collection(db, 'briefs', briefId, 'questions'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const [reqSnap, qSnap] = await Promise.all([getDocs(reqQuery), getDocs(qQuery)]);

    const requirements: Requirement[] = reqSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          briefId: String(data.briefId || briefId),
          ownerId: String(data.ownerId || uid),
          code: String(data.code || 'R-01'),
          title: String(data.title || ''),
          category: String(data.category || 'Scope'),
          classification: (data.classification === 'confirmed' ||
          data.classification === 'missing'
            ? data.classification
            : 'unclear') as Requirement['classification'],
          rationale: String(data.rationale || ''),
          sourceQuote: String(data.sourceQuote || ''),
          lineStart: typeof data.lineStart === 'number' ? data.lineStart : 0,
          lineEnd: typeof data.lineEnd === 'number' ? data.lineEnd : 0,
          evidenceVerified: Boolean(data.evidenceVerified),
          approved: Boolean(data.approved),
          designerNote: String(data.designerNote || ''),
          order: typeof data.order === 'number' ? data.order : 0,
        };
      })
      .sort((a, b) => a.order - b.order);

    const questions: ClientQuestion[] = qSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          briefId: String(data.briefId || briefId),
          ownerId: String(data.ownerId || uid),
          requirementCode: String(data.requirementCode || ''),
          question: String(data.question || ''),
          context: String(data.context || ''),
          priority: (data.priority === 'high' || data.priority === 'low'
            ? data.priority
            : 'medium') as ClientQuestion['priority'],
          resolved: Boolean(data.resolved),
          clientAnswer: String(data.clientAnswer || ''),
          order: typeof data.order === 'number' ? data.order : 0,
        };
      })
      .sort((a, b) => a.order - b.order);

    return { requirements, questions };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${reqPath} | ${qPath}`);
  }
}

export async function createBriefFromAnalysis(
  uid: string,
  briefNumber: number,
  input: {
    title: string;
    clientName: string;
    sourceType: SourceType;
    rawRequest: string;
  },
  analysis: AnalyzeResponse,
): Promise<{
  brief: Brief;
  requirements: Requirement[];
  questions: ClientQuestion[];
}> {
  const briefId = safeId('brief');
  const path = `briefs/${briefId}`;

  const confirmedCount = analysis.requirements.filter(
    (r) => r.classification === 'confirmed',
  ).length;
  const unclearCount = analysis.requirements.filter(
    (r) => r.classification === 'unclear',
  ).length;
  const missingCount = analysis.requirements.filter(
    (r) => r.classification === 'missing',
  ).length;

  const cleanTitle = clamp(input.title, 160);
  const cleanClient = clamp(input.clientName, 120);
  const cleanRaw = input.rawRequest.trim().slice(0, 30000);
  const cleanSummary = clamp(analysis.summary, 2000);

  const defaultConfirmedScope = analysis.requirements
    .filter((r) => r.classification === 'confirmed')
    .map((r) => `- ${r.title}`)
    .join('\n');

  const defaultOpenQuestions = analysis.questions
    .map((q, idx) => `${idx + 1}. ${q.question}`)
    .join('\n');

  try {
    const batch = writeBatch(db);
    const briefRef = doc(db, 'briefs', briefId);
    batch.set(briefRef, {
      ownerId: uid,
      briefNumber: Math.min(Math.max(1, briefNumber), 100000),
      title: cleanTitle,
      clientName: cleanClient,
      sourceType: input.sourceType,
      rawRequest: cleanRaw,
      summary: cleanSummary,
      status: 'in_review',
      revision: 1,
      confirmedCount,
      unclearCount,
      missingCount,
      finalObjective: cleanSummary,
      finalConfirmedScope: clamp(defaultConfirmedScope, 12000),
      finalAssumptions: '',
      finalTimeline: '',
      finalOpenQuestions: clamp(defaultOpenQuestions, 8000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const requirements: Requirement[] = analysis.requirements.map((r, idx) => {
      const reqId = safeId(`req${idx + 1}`);
      const reqRef = doc(db, 'briefs', briefId, 'requirements', reqId);
      const docPayload = {
        briefId,
        ownerId: uid,
        code: clamp(r.code || `R-${String(idx + 1).padStart(2, '0')}`, 16),
        title: clamp(r.title, 240) || `Requirement ${idx + 1}`,
        category: clamp(r.category, 80) || 'Scope',
        classification: r.classification,
        rationale: clamp(r.rationale, 1500),
        sourceQuote: clamp(r.sourceQuote, 1500),
        lineStart: Math.max(0, Math.min(50000, Math.floor(r.lineStart || 0))),
        lineEnd: Math.max(0, Math.min(50000, Math.floor(r.lineEnd || 0))),
        evidenceVerified: Boolean(r.evidenceVerified),
        approved: Boolean(r.approved),
        designerNote: clamp(r.designerNote, 1500),
        order: idx + 1,
      };
      batch.set(reqRef, {
        ...docPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { id: reqId, ...docPayload };
    });

    const questions: ClientQuestion[] = analysis.questions.map((q, idx) => {
      const qId = safeId(`q${idx + 1}`);
      const qRef = doc(db, 'briefs', briefId, 'questions', qId);
      const docPayload = {
        briefId,
        ownerId: uid,
        requirementCode: clamp(q.requirementCode, 16),
        question: clamp(q.question, 800),
        context: clamp(q.context, 800),
        priority: q.priority,
        resolved: Boolean(q.resolved),
        clientAnswer: clamp(q.clientAnswer, 1500),
        order: idx + 1,
      };
      batch.set(qRef, {
        ...docPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { id: qId, ...docPayload };
    });

    await batch.commit();

    const now = new Date();
    const brief: Brief = {
      id: briefId,
      ownerId: uid,
      briefNumber,
      title: cleanTitle,
      clientName: cleanClient,
      sourceType: input.sourceType,
      rawRequest: cleanRaw,
      summary: cleanSummary,
      status: 'in_review',
      revision: 1,
      confirmedCount,
      unclearCount,
      missingCount,
      finalObjective: cleanSummary,
      finalConfirmedScope: clamp(defaultConfirmedScope, 12000),
      finalAssumptions: '',
      finalTimeline: '',
      finalOpenQuestions: clamp(defaultOpenQuestions, 8000),
      createdAt: now,
      updatedAt: now,
    };

    return { brief, requirements, questions };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRequirementDoc(
  briefId: string,
  req: Requirement,
  allRequirements: Requirement[],
): Promise<void> {
  const reqPath = `briefs/${briefId}/requirements/${req.id}`;
  try {
    const confirmedCount = allRequirements.filter(
      (r) => r.classification === 'confirmed',
    ).length;
    const unclearCount = allRequirements.filter(
      (r) => r.classification === 'unclear',
    ).length;
    const missingCount = allRequirements.filter(
      (r) => r.classification === 'missing',
    ).length;

    const batch = writeBatch(db);
    batch.update(doc(db, 'briefs', briefId, 'requirements', req.id), {
      title: clamp(req.title, 240),
      category: clamp(req.category, 80),
      classification: req.classification,
      rationale: clamp(req.rationale, 1500),
      sourceQuote: clamp(req.sourceQuote, 1500),
      lineStart: Math.max(0, Math.min(50000, Math.floor(req.lineStart))),
      lineEnd: Math.max(0, Math.min(50000, Math.floor(req.lineEnd))),
      evidenceVerified: req.evidenceVerified,
      approved: req.approved,
      designerNote: clamp(req.designerNote, 1500),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'briefs', briefId), {
      confirmedCount,
      unclearCount,
      missingCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export async function updateQuestionDoc(
  briefId: string,
  question: ClientQuestion,
): Promise<void> {
  const qPath = `briefs/${briefId}/questions/${question.id}`;
  try {
    await updateDoc(doc(db, 'briefs', briefId, 'questions', question.id), {
      question: clamp(question.question, 800),
      context: clamp(question.context, 800),
      priority: question.priority,
      resolved: question.resolved,
      clientAnswer: clamp(question.clientAnswer, 1500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, qPath);
  }
}

export async function saveFinalBriefSections(
  briefId: string,
  sections: DraftBriefResponse & { title?: string; clientName?: string; revision?: number },
): Promise<void> {
  const path = `briefs/${briefId}`;
  try {
    const payload: Record<string, unknown> = {
      finalObjective: clamp(sections.finalObjective, 8000),
      finalConfirmedScope: clamp(sections.finalConfirmedScope, 12000),
      finalAssumptions: clamp(sections.finalAssumptions, 8000),
      finalTimeline: clamp(sections.finalTimeline, 6000),
      finalOpenQuestions: clamp(sections.finalOpenQuestions, 8000),
      updatedAt: serverTimestamp(),
    };
    if (sections.title) payload.title = clamp(sections.title, 160);
    if (sections.clientName) payload.clientName = clamp(sections.clientName, 120);
    if (typeof sections.revision === 'number') {
      payload.revision = Math.min(1000, Math.max(1, sections.revision));
    }
    await updateDoc(doc(db, 'briefs', briefId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setBriefApprovalStatus(
  briefId: string,
  status: BriefStatus,
  nextRevision?: number,
): Promise<void> {
  const path = `briefs/${briefId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'in_review' && typeof nextRevision === 'number') {
      payload.revision = Math.min(1000, Math.max(1, nextRevision));
    }
    await updateDoc(doc(db, 'briefs', briefId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBriefWithSubcollections(
  uid: string,
  briefId: string,
): Promise<void> {
  const path = `briefs/${briefId}`;
  try {
    const { requirements, questions } = await loadBriefDetails(uid, briefId);
    const batch = writeBatch(db);
    for (const r of requirements) {
      batch.delete(doc(db, 'briefs', briefId, 'requirements', r.id));
    }
    for (const q of questions) {
      batch.delete(doc(db, 'briefs', briefId, 'questions', q.id));
    }
    batch.delete(doc(db, 'briefs', briefId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    await deleteDoc(doc(db, 'briefs', briefId)).catch(() => {});
  }
}
