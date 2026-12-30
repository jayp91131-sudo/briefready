import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { ArchiveView } from './components/ArchiveView';
import { IntakeView } from './components/IntakeView';
import { AnalysisView } from './components/AnalysisView';
import { BriefView } from './components/BriefView';
import { useBriefWorkspace } from './hooks/useBriefWorkspace';

function BriefReadyApp() {
  const {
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
  } = useBriefWorkspace();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center">
        <span className="font-display text-lg text-[#14233C]">BriefReady</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#14233C]">
      <TopBar
        activeView={activeView}
        isSampleActive={Boolean(activeBrief?.isSample)}
        user={user}
        onNavigate={navigateTo}
        onOpenSample={handleOpenSample}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {activeView === 'home' && (
        <HomeView
          user={user}
          onStartBrief={() => navigateTo('intake')}
          onOpenSample={handleOpenSample}
          onOpenClothingDemo={() => handleOpenClothingDemo()}
          onOpenArchive={() => navigateTo('archive')}
        />
      )}

      {activeView === 'archive' && (
        <ArchiveView
          briefs={briefs}
          loading={loadingBriefs}
          userSignedIn={Boolean(user)}
          userName={user?.displayName || user?.email}
          onSignIn={handleSignIn}
          onNewBrief={() => navigateTo('intake')}
          onOpenBrief={handleOpenBrief}
          onOpenSample={handleOpenSample}
          onDeleteBrief={handleDeleteBrief}
        />
      )}

      {activeView === 'intake' && (
        <IntakeView
          userSignedIn={Boolean(user)}
          submitting={analyzing}
          errorMessage={intakeError}
          onBack={() => navigateTo(user ? 'archive' : 'home')}
          onSignIn={handleSignIn}
          onSubmitLive={handleAnalyzeSubmit}
          onPreviewDemo={(raw) => handleOpenClothingDemo(raw)}
        />
      )}

      {activeView === 'analysis' && activeBrief && (
        <AnalysisView
          brief={activeBrief}
          requirements={requirements}
          questions={questions}
          buildingBrief={buildingBrief}
          onBack={() => navigateTo(activeBrief.isSample ? 'home' : 'archive')}
          onUpdateRequirement={handleUpdateRequirement}
          onUpdateQuestion={handleUpdateQuestion}
          onBuildFinalBrief={handleBuildFinalBrief}
          onOpenExistingBrief={() => navigateTo('brief')}
          onNotify={notify}
        />
      )}

      {activeView === 'brief' && activeBrief && (
        <BriefView
          brief={activeBrief}
          requirements={requirements}
          questions={questions}
          saving={savingBrief}
          rebuilding={buildingBrief}
          onBackToAnalysis={() => navigateTo('analysis')}
          onSaveSections={handleSaveSections}
          onRebuildDraft={handleBuildFinalBrief}
          onToggleApprove={handleToggleApprove}
          onNotify={notify}
        />
      )}

      {toast && (
        <div
          id="briefready-toast"
          role="status"
          aria-live="polite"
          className="no-print px-5 py-3 bg-[#14233C] text-[#FAF8F4] text-sm rounded-[3px] border border-[#1F6F78]/40"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BriefReadyApp />
    </ErrorBoundary>
  );
}
