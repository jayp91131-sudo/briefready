# BriefReady — Editorial Professional Implementation Plan

BriefReady (by TEAM 404) is an AI-powered project clarification platform for freelance web designers that turns ambiguous client messages into evidence-verified, client-ready project briefs. Built in the confirmed **Option A — Editorial Professional** visual direction, it combines calm magazine-inspired typography, real server-side requirement extraction, cloud-saved project archives with user accounts, and print-ready PDF plus Markdown exports.

## User Review & Critical Decisions

> [!IMPORTANT]
> **Cloud Database Provisioning Gate:** Because you selected a cloud database with user accounts, execution will open the Firebase setup approval step first before provisioning Firestore and Google Sign-In. You can approve Firebase setup once we begin building.

- **Confirmed Visual Direction:** Option A — Editorial Professional (warm alabaster canvas, deep navy serif ink, restrained muted teal accents, generous margins, hairline dividers).
- **Confirmed Persistence:** Firebase Firestore cloud database with Google user authentication (`signInWithPopup`), keeping each designer's client requests, extracted requirements, verification decisions, and final briefs private to their account.
- **Confirmed Export Workflow:** Print-optimized PDF brief layout (`@media print` editorial broadsheet formatting) plus one-click Markdown copy and `.md` file download.
- **AI Extraction Engine Default:** Server-side Express API powered by Gemini (`gemini-helium`) using structured JSON output to extract requirements, classify `Confirmed` / `Unclear` / `Missing`, cite verbatim source quotes with line anchors, rank unanswered client questions, and draft the final editable brief.

---

## 1. Overview & Core Concept

- **What It Does:** Guides freelance web designers through a structured clarification workflow: pasting an original client message, extracting requirements with evidence verification, resolving flagged gaps and unanswered questions, approving final scope items, and generating an editable, shareable project brief.
- **Target Audience:** Independent freelance web designers, boutique web studios, and creative consultants who need to eliminate scope creep before sending proposals or signing contracts.
- **Key Value:** Replaces ad-hoc back-and-forth emails with an authoritative, quote-backed project brief where every confirmed requirement traces directly to the client's own words and every missing decision is prioritised for review.

---

## 2. User Experience & Visual Design

### Key User Flows (5 Core Screens)

1. **Editorial Homepage & Landing Entry:**
   - Single-row top hairline header (`BriefReady` wordmark, 4 concise text links, 1 primary action).
   - High-contrast editorial serif hero explaining the clarification workflow alongside a primary `Start a New Brief` action and an interactive `Inspect Sample Brief` preview that lets visitors examine the complete flow before signing in.
   - Editorial 3-step method overview (`01. Extract`, `02. Verify`, `03. Deliver`) and signed-in archive preview below.
2. **Project Archive (Authenticated Dashboard):**
   - Clean, unboxed ledger listing the designer's saved client briefs with client name, revision number, confirmed/unclear/missing counts, last updated date, and quick actions to open, duplicate, or delete.
   - Includes a one-click sample project loader so new accounts can experience the full verification workflow immediately without typing first.
3. **Request Intake Screen:**
   - Manuscript-style intake sheet with project title, client name, source type (Email, Message thread, Discovery call notes), and generous line-numbered paste area for the original client request.
   - Live word/line count and clear validation before submitting to the server-side extraction route, plus smooth editorial loading state while requirements are analyzed.
4. **Requirement Analysis & Evidence Verification Workspace:**
   - Summary header showing project title, revision index, and unboxed counts (`Confirmed · Unclear · Missing`) with functional segmented filter controls (`All`, `Confirmed`, `Unclear`, `Missing`, `Priority Questions`).
   - Structured requirement ledger where clicking any row opens the asymmetric **Evidence Verification View** (two-column split: left column displays the verbatim original client request with the matched passage subtly highlighted and line-numbered; right column shows the classification rationale, editable status selector, approval toggle, designer notes, and prioritised client question).
   - Dedicated **Prioritised Questions** section ranking unanswered scope questions by risk/impact (`High`, `Medium`, `Low`) with one-click `Copy Questions Email` to send straight to the client.
5. **Final Editable Project Brief Screen:**
   - Magazine-grade consulting layout (`PROJECT BRIEF · NO. XXX`) featuring a balanced 70% main narrative column and 30% editorial margin notes column (source verification date, open clarifications summary, revision metadata).
   - Fully editable sections: Executive Summary, Confirmed Scope & Deliverables, Out of Scope / Assumptions, Timeline & Milestones, and Pending Client Clarifications.
   - Top toolbar with `Save Changes`, `Copy Markdown`, `Download .md`, and `Print / Save PDF` (activating a crisp print-only stylesheet that strips app chrome and preserves serif hierarchy, margins, and page breaks).

### Visual Identity & Theme (Option A — Editorial Professional)

- **Aesthetic Direction:** Calm, authoritative consulting publication inspired by architectural monographs and broadsheet journalism—zero neon gradients, purple AI clichés, glowing borders, robot imagery, heavy drop shadows, or pill-badge clutter.
- **Colour Palette (60 / 30 / 10 Discipline):**
  - *60% Dominant Canvas:* Warm alabaster paper (`#FAF8F4`)
  - *30% Structural Surfaces & Ink:* Soft limestone subtle wash (`#F2EFE8`), warm hairline borders (`#DDD7CB`), deep navy primary ink (`#14233C`), slate body prose (`#2D3744`), muted stone metadata (`#626A73`)
  - *10% Accent & Semantic State:* Muted teal primary action & confirmed marker (`#1F6F78`), warm ochre unclear marker (`#94631E`), brick clay missing marker (`#9A3931`). Semantic states are always paired with explicit text labels (never colour alone).
- **Typography & Hierarchy (2+1 System):**
  - *Display & Section Headings:* `Fraunces` (Regular 400 & SemiBold 600, `text-wrap: balance` to eliminate orphan headline words)
  - *Body Prose & Controls:* `Plus Jakarta Sans` (Regular 400 & Medium 500, 15px–16px prose with `1.65` line-height constrained to `65ch–72ch` column measure)
  - *Indices, Line Anchors & Tabular Counts:* `IBM Plex Mono` (`tabular-nums`) for requirement IDs, line numbers, revision indices, and counts
- **Layout System & Component Styling:**
  - Centered `1120px` editorial grid with generous vertical breathing room (`64px–96px` section spacing).
  - Top bar obeys the strict 3-zone contract (`BriefReady` single-line wordmark — concise single-line text links with underline hover — 1 primary button).
  - Sharp architectural corners (`2px–4px` radius), flat surfaces separated by whitespace and `1px` hairline rules (never nested rounded cards or thick left accent borders).
  - Static metadata rendered as clean unboxed inline text separated by typographic middots (`·`), reserving button/tab framing exclusively for interactive filters and actions.
- **Interactive Feedback & Motion:**
  - Subtle opacity/transform transitions settling in `≤ 200ms` with smooth settling curves.
  - Complete state coverage: populated ledger, guided empty state for new accounts, skeleton loading placeholders during AI extraction and cloud reads, clear inline error banners for API or permission failures, and brief confirmation notices on save/copy/export.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Full-Stack Express + Server-Side Gemini API**
  - *Chosen Approach:* Route requirement extraction and final brief drafting through server-side Express API endpoints using `@google/genai` `ai.interactions.create` with `gemini-helium` and strict JSON Schema `response_format` (`store: false`).
  - *Why:* Keeps API keys exclusively server-side, guarantees structured JSON output with verbatim quote citations and line numbers, and handles transient errors gracefully without faking outputs.
  - *Alternatives Considered:* Client-side prompting was rejected to preserve security and structured reliability.
- **Decision 2: Firestore Subcollection Architecture & Ownership Isolation**
  - *Chosen Approach:* Store each user's project briefs under user-scoped Firestore collections (`/users/{userId}/profile` and `/briefs/{briefId}` with `ownerId` enforcement, plus bounded arrays / subcollection for requirements & revisions).
  - *Why:* Ensures private multi-user isolation with strict Firestore security rules, efficient bounded queries (`limit(50)`), and low read/write costs (auto-saving edits only on explicit save or debounced `>= 1.5s` blur, never per keystroke).
  - *Alternatives Considered:* Browser-only `localStorage` was declined per your selection of cloud database with user accounts; storing everything in a single monolithic document was avoided to prevent size/cost spikes on long project histories.
- **Decision 3: Dedicated `@media print` Editorial PDF Engine**
  - *Chosen Approach:* Render the final brief using semantic print typography and CSS `@media print` rules alongside `window.print()` plus a clean Markdown serializer for Copy & Download.
  - *Why:* Produces crisp vector-sharp, selectable-text PDFs directly from the browser with zero heavy client PDF bundles, faithful `Fraunces` serif rendering, and exact WYSIWYG parity with the on-screen brief.
  - *Alternatives Considered:* Raster canvas PDF screenshot tools were avoided because they produce blurry non-selectable text.
- **Decision 4: Verbatim Evidence Grounding Validation**
  - *Chosen Approach:* After AI extraction returns `sourceQuote` and `lineStart`/`lineEnd`, the server verifies and maps quote positions against the numbered lines of the original client request so the UI highlights the exact real passage and marks unquoted items transparently as `No direct quote — inferred gap`.
  - *Why:* Prevents hallucinated citations and directly supports BriefReady's core trust promise.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                           Browser Client (React)                        │
│                                                                         │
│  ┌──────────────┐   ┌────────────────┐   ┌───────────────────────────┐  │
│  │  Top Header  │   │ Auth & Session │   │    Active Editorial View  │  │
│  │   (3 Zones)  │   │ (Google Popup) │   │ Home · Archive · Intake · │  │
│  └──────────────┘   └───────┬────────┘   │ Analysis · Evidence ·     │  │
│                             │            │ Final Brief (+ Print CSS) │  │
│                             │            └───────┬───────────┬───────┘  │
└─────────────────────────────┼────────────────────┼───────────┼──────────┘
                              │                    │           │
                 Auth/Data    ▼       AI Requests  ▼           ▼ Export
                 (SDK + Rules)        (REST POST)              (Local)
                 ┌────────────────────┐ ┌──────────────────┐  ┌──────────┐
                 │  Firebase Platform │ │  Express Server  │  │ PrintPDF │
                 │  • Google Auth     │ │  /api/analyze    │  │ Markdown │
                 │  • Firestore DB    │ │  /api/draft-brief│  │ Download │
                 │  • Security Rules  │ └────────┬─────────┘  └──────────┘
                 └────────────────────┘          │
                                                 ▼
                                        ┌──────────────────┐
                                        │    Gemini API    │
                                        │ (gemini-helium)  │
                                        │ Structured JSON  │
                                        └──────────────────┘
```

### Data Model & Entities

- **`UserProfile` (`/users/{userId}`):** `ownerId`, `displayName`, `email` (strictly owner-only read/write, PII isolated), `createdAt`.
- **`Brief` (`/briefs/{briefId}`):** `ownerId`, `title`, `clientName`, `sourceType` (`email | message | notes`), `rawRequest` (line-preserved client text), `summary`, `status` (`draft | in_review | approved`), `revision`, `confirmedCount`, `unclearCount`, `missingCount`, `finalBrief` (structured editable sections: `objective`, `confirmedScope`, `assumptions`, `timeline`, `openQuestions`), `createdAt`, `updatedAt`.
- **`Requirement` (`/briefs/{briefId}/requirements/{requirementId}`):** `briefId`, `ownerId`, `code` (`R-01`), `title`, `category`, `classification` (`confirmed | unclear | missing`), `rationale`, `sourceQuote`, `lineStart`, `lineEnd`, `evidenceVerified` (boolean), `approved` (boolean), `designerNote`, `order`.
- **`ClientQuestion` (`/briefs/{briefId}/questions/{questionId}`):** `briefId`, `ownerId`, `requirementId`, `question`, `priority` (`high | medium | low`), `resolved` (boolean), `clientAnswer`, `order`.

All entities will be declared in `firebase-blueprint.json` with strict `maxLength`, `enum`, and required field definitions mirrored identically in client validation and hardened `firestore.rules` (default-deny catch-all, owner-scoped `allow list`, strict server `request.time` timestamps, immutable `ownerId`/`createdAt`, validated with `@firebase/eslint-plugin-security-rules` and a full security test spec).

### Interactive Component & State Mapping

- **Auth Gate & Session Flow:** Signed-out users can explore the Editorial Homepage and an interactive read-only/sandbox Sample Brief; attempting to save or run private briefs prompts Google Sign-In via `signInWithPopup` cleanly with fallback error messages.
- **Intake Submission & Extraction:** Validates non-empty title and client request text (`minLength: 20`), posts to `/api/analyze`, maps verified line anchors onto the raw message, writes the brief + requirement/question subcollection records in a batched Firestore write, and routes directly into the Requirement Analysis ledger.
- **Analysis Filtering & Evidence Inspection:** Segmented filter bar updates displayed rows in memory (`All`, `Confirmed`, `Unclear`, `Missing`, `Priority Questions`); selecting any requirement opens the two-column Evidence Verification panel synced to the exact quoted lines in the original request. Updating classification, approval status, rationale notes, or answering a question updates local state immediately and persists via targeted `updateDoc` calls (recomputing summary counts accurately).
- **Brief Generation & Live Editing:** Clicking `Build Final Brief` calls `/api/draft-brief` using the designer's *approved and verified* requirements (respecting human overrides over the initial AI pass), renders the editable editorial manuscript, tracks unsaved changes with a debounced/manual save indicator, and enables instant Markdown copy, `.md` download, and print-formatted PDF output.
- **Error Handling:** Express endpoints return structured HTTP status messages for missing keys, rate limits, or upstream errors (never substituting fake AI results). All Firestore operations wrap errors in structured JSON diagnostics (`OperationType`, `path`, `authInfo`) inside a React Error Boundary.

### Key Endpoints & Sequences

- **`POST /api/analyze`**: Accepts `{ title, clientName, sourceType, rawRequest }`. Runs `ai.interactions.create` with `model: "gemini-helium"`, `store: false`, and strict JSON Schema returning `summary`, `requirements[]` (with `classification`, `sourceQuote`, `rationale`, `category`), and `questions[]` (with `priority`, `question`, `relatedCode`). Server post-processes exact line numbers for each `sourceQuote`.
- **`POST /api/draft-brief`**: Accepts `{ title, clientName, requirements, questions, existingSummary }`. Returns polished consulting-grade structured brief sections (`objective`, `confirmedScope`, `assumptions`, `timeline`, `openQuestions`) grounded strictly in the designer-reviewed data.
