# BriefReady Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership:** Every `UserProfile`, `Brief`, `Requirement`, and `ClientQuestion` belongs to exactly one authenticated, email-verified user (`ownerId == request.auth.uid`).
2. **PII Isolation:** `users/{userId}` contains `email` and is readable/writable strictly by `userId == request.auth.uid` — never by any other authenticated user.
3. **Master Gate Sync:** Every `Requirement` and `ClientQuestion` subcollection operation verifies that its parent `/briefs/{briefId}` exists and has `ownerId == request.auth.uid`.
4. **Immutable Identity & Creation Time:** `ownerId`, `briefId`, and `createdAt` can never change on update.
5. **Server Timestamps:** `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
6. **Terminal Approval Lock:** Once a `Brief` is marked `approved`, content edits require explicitly moving back to `in_review` through the allowed `reopen` action (or keeping `final*` edits locked while `approved`). Here, approved briefs prevent direct silent edits to `rawRequest` or `status` skipping.
7. **Strict Key & Size Enforcement:** Every string has bounded `.size()`, every enum is allowlisted, and unknown shadow keys are rejected on both create (`hasOnly`) and update (`affectedKeys().hasOnly`).
8. **Secure List Queries:** Every `allow list` validates `resource.data.ownerId == request.auth.uid` so queries cannot scrape other users' data.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read of `/briefs/b1`** -> Denied (Master Gate: `isSignedIn()` fails).
2. **Cross-user PII read of `/users/victimUid`** -> Denied (`userId == request.auth.uid` fails).
3. **Spoofed ownerId on create** (`{ ownerId: "victimUid", ... }`) -> Denied (`data.ownerId == request.auth.uid` fails).
4. **Unverified email write** (`email_verified: false`) -> Denied (`isVerifiedUser()` fails).
5. **Shadow ghost field on create** (`{ ..., isAdmin: true }`) -> Denied (`data.keys().hasOnly(...)` fails).
6. **Shadow ghost field on update** (`{ confirmedCount: 99, isAdmin: true }`) -> Denied (`affectedKeys().hasOnly(...)` fails).
7. **Client-forged timestamp** (`{ createdAt: "2020-01-01T00:00:00Z" }`) -> Denied (`data.createdAt == request.time` fails).
8. **ID poisoning** (`/briefs/` + 200-char invalid string with `$` spaces) -> Denied (`isValidId(briefId)` fails).
9. **1MB string DoS in `title`** -> Denied (`data.title.size() <= 160` fails).
10. **Invalid classification enum** (`classification: "guaranteed"`) -> Denied (enum allowlist fails).
11. **Orphaned requirement under non-existent or foreign brief** -> Denied (parent `get()` Master Gate fails).
12. **Blanket `list` query without owner filter** -> Denied (`resource.data.ownerId == request.auth.uid` fails).
