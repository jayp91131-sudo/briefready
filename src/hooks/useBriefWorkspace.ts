import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  createBriefFromAnalysis,
  deleteBriefWithSubcollections,
  ensureUserProfile,
  listUserBriefs,
  loadBriefDetails,
  saveFinalBriefSections,
  setBriefApprovalStatus,
  updateQuestionDoc,
  updateRequirementDoc,
} from '../lib/briefService';
import { briefApiService } from '../lib/apiClient';
import { SAMPLE_BRIEF_DATA } from '../lib/sampleBrief';
import { buildDemoClothingBrief } from '../data/projectChecklists';
import {
  ActiveView,
  Brief,
  ClientQuestion,
  DraftBriefResponse,
  ProjectType,
  Requirement,
  SourceType,
} from '../types';
import { useSpaNavigation } from './useSpaNavigation';

/**
 * Workspace Controller Hook (MVC Controller equivalent).
 * Manages authentication, brief archive, active analysis state, and async API/Firestore actions.
 */
export function useBriefWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [briefs, setBriefs] = useState<Brief[]>([]);
  const [loadingBriefs, setLoadingBriefs] = useState(false);

  const [activeBrief, setActiveBrief] = useState<Brief | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [buildingBrief, setBuildingBrief] = useState(false);
  const [savingBrief, setSavingBrief] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const analyzingRef = useRef(false);
  const buildingRef = useRef(false);

  const { activeView, navigate } = useSpaNavigation('home', Boolean(activeBrief));

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          setLoadingBriefs(true);
          const items = await listUserBriefs(nextUser.uid);
          setBriefs(items);
        } catch (err) {
          console.error('Failed to load user workspace:', err);
        } finally {
          setLoadingBriefs(false);
        }
      } else {
        setBriefs([]);
      }
    });
    return () => {
      unsubscribe();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigateTo = useCallback(
    (view: ActiveView) => {
      setIntakeError(null);
      navigate(view);
    },
    [navigate],
  );

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google.');
    } catch (err) {
      console.error('Sign in failed:', err);
      notify('Google sign-in was cancelled or blocked. Please try again.');
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setActiveBrief(null);
      setRequirements([]);
      setQuestions([]);
      navigateTo('home');
      notify('Signed out.');
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, [navigateTo, notify]);

  const handleOpenSample = useCallback(() => {
    setActiveBrief({ ...SAMPLE_BRIEF_DATA.brief, isDemoData: true });
    setRequirements(SAMPLE_BRIEF_DATA.requirements.map((r) => ({ ...r })));
    setQuestions(SAMPLE_BRIEF_DATA.questions.map((q) => ({ ...q })));
    navigateTo('analysis');
  }, [navigateTo]);

  const handleOpenClothingDemo = useCallback(
    (rawOverride?: string) => {
      const demo = buildDemoClothingBrief(rawOverride);
      setActiveBrief(demo.brief);
      setRequirements(demo.requirements);
      setQuestions(demo.questions);
      navigateTo('analysis');
      notify('Loaded demonstration clothing-business analysis.');
    },
    [navigateTo, notify],
  );

  const handleOpenBrief = useCallback(
    async (brief: Brief) => {
      if (brief.isSample) {
        if (brief.id === 'demo-clothing-store') {
          handleOpenClothingDemo(brief.rawRequest);
        } else {
          handleOpenSample();
        }
        return;
      }
      if (!user) return;
      setActiveBrief(brief);
      navigateTo('analysis');
      try {
        const details = await loadBriefDetails(user.uid, brief.id);
        setRequirements(details.requirements);
        setQuestions(details.questions);
      } catch (err) {
        console.error('Failed to open brief details:', err);
        notify('Could not load brief details.');
      }
    },
    [handleOpenClothingDemo, handleOpenSample, navigateTo, notify, user],
  );

  const handleAnalyzeSubmit = useCallback(
    async (input: {
      title: string;
      clientName: string;
      sourceType: SourceType;
      projectType: ProjectType;
      rawRequest: string;
    }) => {
      if (analyzingRef.current) return;
      analyzingRef.current = true;
      setIntakeError(null);
      setAnalyzing(true);
      try {
        const data = await briefApiService.analyzeRequest(input);

        if (!user) {
          const guestBriefId = `guest_${Date.now().toString(36)}`;
          const now = new Date();
          const confirmedCount = data.requirements.filter(
            (r) => r.classification === 'confirmed',
          ).length;
          const unclearCount = data.requirements.filter(
            (r) => r.classification === 'unclear',
          ).length;
          const missingCount = data.requirements.filter(
            (r) => r.classification === 'missing',
          ).length;

          const guestBrief: Brief = {
            id: guestBriefId,
            ownerId: 'guest',
            briefNumber: 1,
            title: input.title,
            clientName: input.clientName,
            sourceType: input.sourceType,
            projectType: input.projectType,
            rawRequest: input.rawRequest,
            summary: data.summary,
            status: 'in_review',
            revision: 1,
            confirmedCount,
            unclearCount,
            missingCount,
            finalObjective: data.summary,
            finalConfirmedScope: '',
            finalAssumptions: '',
            finalTimeline: '',
            finalOpenQuestions: data.questions
              .map((q, idx) => `${idx + 1}. ${q.question}`)
              .join('\n'),
            createdAt: now,
            updatedAt: now,
            isSample: false,
            isDemoData: false,
          };

          const guestRequirements: Requirement[] = data.requirements.map(
            (r, idx) => ({
              ...r,
              id: `greq_${idx + 1}`,
              briefId: guestBriefId,
              ownerId: 'guest',
              approved: false,
            }),
          );

          const guestQuestions: ClientQuestion[] = data.questions.map(
            (q, idx) => ({
              ...q,
              id: `gq_${idx + 1}`,
              briefId: guestBriefId,
              ownerId: 'guest',
            }),
          );

          setActiveBrief(guestBrief);
          setRequirements(guestRequirements);
          setQuestions(guestQuestions);
          navigateTo('analysis');
          notify('Requirements extracted and verified in temporary guest session.');
          return;
        }

        const nextNumber =
          briefs.reduce((max, b) => Math.max(max, b.briefNumber), 0) + 1;

        const created = await createBriefFromAnalysis(
          user.uid,
          nextNumber,
          {
            title: input.title,
            clientName: input.clientName,
            sourceType: input.sourceType,
            rawRequest: input.rawRequest,
          },
          data,
        );

        setBriefs((prev) => [created.brief, ...prev]);
        setActiveBrief({ ...created.brief, projectType: input.projectType });
        setRequirements(created.requirements);
        setQuestions(created.questions);
        navigateTo('analysis');
        notify('Requirements extracted and checked against source quotes.');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to analyze this request.';
        setIntakeError(message);
      } finally {
        analyzingRef.current = false;
        setAnalyzing(false);
      }
    },
    [briefs, navigateTo, notify, user],
  );

  const handleUpdateRequirement = useCallback(
    async (updated: Requirement) => {
      const nextList = requirements.map((r) => (r.id === updated.id ? updated : r));
      setRequirements(nextList);

      if (activeBrief) {
        const confirmedCount = nextList.filter(
          (r) => r.classification === 'confirmed',
        ).length;
        const unclearCount = nextList.filter(
          (r) => r.classification === 'unclear',
        ).length;
        const missingCount = nextList.filter(
          (r) => r.classification === 'missing',
        ).length;
        const nextBrief: Brief = {
          ...activeBrief,
          confirmedCount,
          unclearCount,
          missingCount,
          updatedAt: new Date(),
        };
        setActiveBrief(nextBrief);
        if (user && !activeBrief.isSample) {
          setBriefs((prev) =>
            prev.map((b) => (b.id === nextBrief.id ? nextBrief : b)),
          );
          await updateRequirementDoc(activeBrief.id, updated, nextList);
        }
      }
    },
    [activeBrief, requirements, user],
  );

  const handleUpdateQuestion = useCallback(
    async (updated: ClientQuestion) => {
      setQuestions((prev) =>
        prev.map((q) => (q.id === updated.id ? updated : q)),
      );
      if (user && activeBrief && !activeBrief.isSample) {
        await updateQuestionDoc(activeBrief.id, updated);
      }
    },
    [activeBrief, user],
  );

  const handleBuildFinalBrief = useCallback(async () => {
    if (!activeBrief || buildingRef.current) return;
    if (activeBrief.isSample) {
      navigateTo('brief');
      return;
    }

    buildingRef.current = true;
    setBuildingBrief(true);
    try {
      const draft = await briefApiService.draftFinalBrief({
        title: activeBrief.title,
        clientName: activeBrief.clientName,
        summary: activeBrief.summary,
        requirements,
        questions,
      });

      const nextBrief: Brief = {
        ...activeBrief,
        ...draft,
        updatedAt: new Date(),
      };
      setActiveBrief(nextBrief);

      if (user) {
        await saveFinalBriefSections(activeBrief.id, draft);
        setBriefs((prev) =>
          prev.map((b) => (b.id === nextBrief.id ? nextBrief : b)),
        );
      }

      navigateTo('brief');
      notify('Editorial project brief drafted from your reviewed items.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to draft brief.';
      notify(msg);
    } finally {
      buildingRef.current = false;
      setBuildingBrief(false);
    }
  }, [activeBrief, navigateTo, notify, questions, requirements, user]);

  const handleSaveSections = useCallback(
    async (sections: DraftBriefResponse) => {
      if (!activeBrief) return;
      const nextBrief: Brief = {
        ...activeBrief,
        ...sections,
        updatedAt: new Date(),
      };
      setActiveBrief(nextBrief);
      if (activeBrief.isSample) {
        notify('Updated in demonstration preview (sign in to save permanently).');
        return;
      }
      if (!user) {
        notify('Saved in temporary guest session (sign in to save to cloud archive).');
        return;
      }
      setSavingBrief(true);
      try {
        await saveFinalBriefSections(activeBrief.id, sections);
        setBriefs((prev) =>
          prev.map((b) => (b.id === nextBrief.id ? nextBrief : b)),
        );
        notify('Brief changes saved to cloud archive.');
      } finally {
        setSavingBrief(false);
      }
    },
    [activeBrief, notify, user],
  );

  const handleToggleApprove = useCallback(async () => {
    if (!activeBrief) return;
    const nextStatus =
      activeBrief.status === 'approved' ? 'in_review' : 'approved';
    const nextRevision =
      nextStatus === 'in_review'
        ? activeBrief.revision + 1
        : activeBrief.revision;
    const nextBrief: Brief = {
      ...activeBrief,
      status: nextStatus,
      revision: nextRevision,
      updatedAt: new Date(),
    };
    setActiveBrief(nextBrief);
    if (user && !activeBrief.isSample) {
      await setBriefApprovalStatus(activeBrief.id, nextStatus, nextRevision);
      setBriefs((prev) =>
        prev.map((b) => (b.id === nextBrief.id ? nextBrief : b)),
      );
    }
    notify(
      nextStatus === 'approved'
        ? 'Brief marked Approved and locked.'
        : `Reopened as Revision ${String(nextRevision).padStart(2, '0')}.`,
    );
  }, [activeBrief, notify]);

  const handleDeleteBrief = useCallback(
    async (briefId: string) => {
      if (!user) return;
      setBriefs((prev) => prev.filter((b) => b.id !== briefId));
      if (activeBrief?.id === briefId) {
        setActiveBrief(null);
        setRequirements([]);
        setQuestions([]);
      }
      await deleteBriefWithSubcollections(user.uid, briefId);
      notify('Brief removed from archive.');
    },
    [activeBrief?.id, notify, user],
  );

  return {
    authReady,
    user,
    activeView,
    briefs,
    loadingBriefs,
    activeBrief,
    requirements,
    questions,
    analyzing,
    buildingBrief,
    savingBrief,
    intakeError,
    toast,
    notify,
    navigateTo,
    handleSignIn,
    handleSignOut,
    handleOpenSample,
    handleOpenClothingDemo,
    handleOpenBrief,
    handleAnalyzeSubmit,
    handleUpdateRequirement,
    handleUpdateQuestion,
    handleBuildFinalBrief,
    handleSaveSections,
    handleToggleApprove,
    handleDeleteBrief,
  };
}
