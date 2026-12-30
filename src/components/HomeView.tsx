import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { User } from 'firebase/auth';

interface HomeViewProps {
  user: User | null;
  onStartBrief: () => void;
  onOpenSample: () => void;
  onOpenClothingDemo: () => void;
  onOpenArchive: () => void;
}

const HERO_IMAGE = '/src/assets/images/editorial_brief_studio_1798548491614.jpg';

export function HomeView({
  user,
  onStartBrief,
  onOpenSample,
  onOpenClothingDemo,
  onOpenArchive,
}: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="max-w-[1160px] mx-auto px-6">
      {/* Editorial Hero Split */}
      <section className="pt-14 pb-20 lg:pt-20 lg:pb-24 border-b border-[#DDD7CB]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-5">
              Project Clarification for Freelance Web Designers
            </p>
            <h1
              className="font-display text-[#14233C] font-medium tracking-tight leading-[1.08] mb-6"
              style={{ fontSize: 'clamp(2.4rem, 4.2vw, 3.65rem)' }}
            >
              Turn vague client messages into verified project briefs.
            </h1>
            <p className="text-[16px] leading-[1.68] text-[#2D3744] max-w-[54ch] mb-9">
              Paste an unstructured client email or chat message. BriefReady
              separates Confirmed, Unclear, and Missing requirements, checks
              every quote verbatim against the source text, ranks unanswered
              questions, and prepares an editable brief for sign-off.
            </p>

            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onStartBrief}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] transition-colors whitespace-nowrap shrink-0"
              >
                {user ? 'Start a New Brief' : 'Open Request Workspace'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenClothingDemo}
                className="text-sm font-medium text-[#14233C] border-b border-[#14233C]/40 hover:border-[#1F6F78] hover:text-[#1F6F78] pb-0.5 transition-colors whitespace-nowrap shrink-0"
              >
                Try clothing site demo
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <figure className="h-full flex flex-col">
              <div className="relative flex-1 min-h-[300px] lg:min-h-[380px] bg-[#F2EFE8] border border-[#DDD7CB] overflow-hidden">
                {!imgFailed ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Warm alabaster project brief beside a navy fountain pen and linen notebook on a limestone desk"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-[#F2EFE8]">
                    <span className="font-display text-2xl text-[#14233C] mb-2">
                      BriefReady
                    </span>
                    <span className="text-xs text-[#626A73]">
                      Verified Scope & Consulting Briefs
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="mt-3 flex items-center justify-between text-xs text-[#626A73]">
                <span className="font-display italic">
                  Fig. 1 — Source-verified scope preparation before kickoff
                </span>
                <span className="font-mono">TEAM 404</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Editorial 3-Step Method Section */}
      <section id="method" className="py-20 border-b border-[#DDD7CB]">
        <div className="max-w-2xl mb-14">
          <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-3">
            The Clarification Method
          </p>
          <h2 className="font-display text-3xl font-medium text-[#14233C] leading-tight">
            Three disciplined steps between an initial inquiry and a signed proposal.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <article className="pt-5 border-t border-[#14233C]/20">
            <span className="font-mono text-xs text-[#1F6F78] block mb-4">
              01. Extract & Classify
            </span>
            <h3 className="font-display text-xl font-medium text-[#14233C] mb-3">
              Separate facts from assumptions
            </h3>
            <p className="text-[15px] leading-[1.65] text-[#2D3744]">
              Every stated goal, page, integration, and missing checklist detail
              is sorted into Confirmed, Unclear, or Missing—tracking designer
              approval separately from source extraction.
            </p>
          </article>

          <article className="pt-5 border-t border-[#14233C]/20">
            <span className="font-mono text-xs text-[#1F6F78] block mb-4">
              02. Inspect Evidence
            </span>
            <h3 className="font-display text-xl font-medium text-[#14233C] mb-3">
              Verify exact quotes and intent
            </h3>
            <p className="text-[15px] leading-[1.65] text-[#2D3744]">
              The Evidence Inspector pairs exact substring verification with
              semantic support checks, visually highlighting matching passages
              directly inside the client’s original message.
            </p>
          </article>

          <article className="pt-5 border-t border-[#14233C]/20">
            <span className="font-mono text-xs text-[#1F6F78] block mb-4">
              03. Deliver & Export
            </span>
            <h3 className="font-display text-xl font-medium text-[#14233C] mb-3">
              Publish a print-ready project brief
            </h3>
            <p className="text-[15px] leading-[1.65] text-[#2D3744]">
              Review prioritised client questions, edit all nine brief sections
              with an interactive deliverables checklist, and export as a clean
              PDF layout or Markdown.
            </p>
          </article>
        </div>
      </section>

      {/* Editorial Specimen Preview Strip */}
      <section className="py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs tracking-[0.08em] text-[#626A73] mb-3">
              Specimen Brief · Demonstration Data
            </p>
            <h2 className="font-display text-2xl font-medium text-[#14233C] leading-snug mb-4">
              Oakwood Architecture Website Redesign
            </h2>
            <p className="text-[15px] leading-[1.65] text-[#2D3744] mb-6">
              See how a four-paragraph client email becomes 9 classified
              requirements, 5 prioritised clarification questions, and a
              formatted brief with verbatim line citations.
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onOpenSample}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#1F6F78] hover:text-[#18575E] transition-colors"
              >
                Inspect full analysis
                <ArrowRight className="w-4 h-4" />
              </button>
              {user && (
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="text-sm font-medium text-[#626A73] hover:text-[#14233C] transition-colors"
                >
                  Open your archive
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 border-t border-[#DDD7CB]">
            <div className="py-3.5 border-b border-[#DDD7CB] flex items-baseline justify-between gap-4 text-sm">
              <span className="text-[#14233C] font-medium">
                <span className="font-mono text-xs text-[#626A73] mr-3">R-01</span>
                Launch two weeks before mid-October Architecture Fair
              </span>
              <span className="font-mono text-xs text-[#1F6F78] shrink-0">
                Confirmed · L03
              </span>
            </div>
            <div className="py-3.5 border-b border-[#DDD7CB] flex items-baseline justify-between gap-4 text-sm">
              <span className="text-[#14233C] font-medium">
                <span className="font-mono text-xs text-[#626A73] mr-3">R-05</span>
                Direct 20-minute intro call scheduling integration
              </span>
              <span className="font-mono text-xs text-[#94631E] shrink-0">
                Unclear · L07
              </span>
            </div>
            <div className="py-3.5 border-b border-[#DDD7CB] flex items-baseline justify-between gap-4 text-sm">
              <span className="text-[#14233C] font-medium">
                <span className="font-mono text-xs text-[#626A73] mr-3">R-06</span>
                Digital PDF renovation guidebook storefront & checkout
              </span>
              <span className="font-mono text-xs text-[#94631E] shrink-0">
                Unclear · L07
              </span>
            </div>
            <div className="py-3.5 border-b border-[#DDD7CB] flex items-baseline justify-between gap-4 text-sm">
              <span className="text-[#14233C] font-medium">
                <span className="font-mono text-xs text-[#626A73] mr-3">R-07</span>
                CMS platform preference and internal editing ownership
              </span>
              <span className="font-mono text-xs text-[#9A3931] shrink-0">
                Missing · No quote
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="py-10 border-t border-[#DDD7CB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#626A73]">
        <div className="flex items-center gap-3">
          <span className="font-display text-sm font-medium text-[#14233C]">
            BriefReady
          </span>
          <span aria-hidden="true">·</span>
          <span>TEAM 404</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span>Editorial project clarification for independent web designers.</span>
          <span aria-hidden="true">·</span>
          <a
            href="/api/download-project"
            download="briefready-project.zip"
            className="text-[#1F6F78] hover:underline font-medium whitespace-nowrap"
          >
            Download source (.zip)
          </a>
        </div>
      </footer>
    </main>
  );
}
