# Sprint 05 - UX States, Accessibility, And Responsive Polish

## Goal

Make every primary PairBudget workflow feel stable on mobile, tablet, desktop, RTL Arabic, slow network, and error states.

Vault basis:

- UI UX Best Practices: navigation where users expect it, related information grouped, primary actions visible, small screens planned, touch targets around 44px.
- App Development Standards: screens need loading, empty, filtered empty, error, success, unauthorized, and permission-denied states.
- Responsive SaaS CRM UI Patterns: mobile is not smaller desktop; use different patterns for filters, lists, and operational actions.

## Current State

Good:

- Mobile bottom navigation exists.
- Dashboard uses mobile header and desktop sidebar/header variants.
- Transaction list has empty states.
- Modals use FocusLock and responsive bottom-sheet behavior.
- Arabic locale and RTL support exist.

Needs a systematic QA pass:

- Many strings are hardcoded in English inside components.
- Permission-denied states are not consistently designed.
- Offline/degraded states are partial.
- Filter UI should be checked as a mobile bottom-sheet/drawer pattern.
- Long names, long pocket titles, long categories, large currency values, and Arabic labels need stress testing.
- Touch targets and icon-only buttons need an accessibility pass.

## Files To Review

- `src/app/globals.css`
- `src/components/Dashboard.tsx`
- `src/app/[locale]/all-transactions/page.tsx`
- `src/components/PocketSetup.tsx`
- `src/components/Profile.tsx`
- `src/components/ui/BottomNavigation.tsx`
- `src/components/ui/MobileModal.tsx`
- `src/components/ui/MobilePocketSheet.tsx`
- `src/components/ui/TransactionCard.tsx`
- `src/components/dashboard/*.tsx`
- `src/components/pocket-setup/*.tsx`
- `src/messages/en.json`
- `src/messages/fr.json`
- `src/messages/ar.json`

## Tasks

### 1. Build A Screen-State Inventory

Create `docs/ux-state-inventory.md` covering:

- Landing/auth
- Signup
- Sign in
- Pocket setup
- Join invite
- Dashboard
- Add transaction
- Edit transaction
- Delete transaction
- All transactions
- Filters
- Profile
- Delete account
- Pocket switcher
- Leave pocket

For each screen, list:

- loading
- empty
- filtered empty
- error
- permission denied
- offline/degraded
- success
- destructive confirmation

### 2. Remove Hardcoded User-Facing English

Move hardcoded strings into locale files.

Examples to check:

- "Signed in as"
- "Step 2 of 3 - Your Pocket"
- "Setup Your Pocket"
- "Create New"
- "Join Existing"
- "Add transaction"
- "Invalid Invite Link"
- "Your Role"
- "Delete Account"
- "Type DELETE to confirm"
- toast messages in Dashboard

All visible copy must exist in:

- `src/messages/en.json`
- `src/messages/fr.json`
- `src/messages/ar.json`

### 3. Permission-Denied States

Add clear states for:

- user is not a pocket participant anymore
- user's role changed while modal is open
- spender tries to add expense/fund if policy changes
- user opens stale invite
- user opens deleted pocket
- provider-only delete is unavailable

Do not show blank screens for protected flows.

### 4. Offline And Degraded Network States

Make network failure understandable:

- dashboard subscription failure shows degraded banner
- add transaction failure preserves form input
- join invite failure allows retry
- export failure shows safe message
- Firebase internal recovery UI does not expose raw scary technical detail to normal users in production

### 5. Mobile And Touch QA

Check:

- all tap targets near 44px
- bottom nav does not cover content
- bottom sheets fit small screens
- forms are not hidden by keyboard where possible
- destructive buttons are not too close to common actions
- labels are clickable for radio/role options
- no horizontal scrolling at 320px, 375px, 390px, 430px

### 6. RTL Arabic QA

Check:

- nav order
- input icons
- currency display
- transaction row truncation
- filter layout
- bottom nav labels
- modal close/back placement

Keep icons semantically correct. Directional icons may need mirroring or locale-specific handling.

### 7. Accessibility Pass

Add or verify:

- aria labels for icon buttons
- dialog titles and focus return
- escape key closes dialogs
- tab order is predictable
- visible focus state exists
- color contrast is acceptable
- loading states announce useful text
- form errors are linked to fields where practical

## Acceptance Criteria

- UX state inventory exists.
- No important user-facing strings remain hardcoded in English.
- Primary flows have loading, empty, error, success, permission-denied, and offline/degraded states.
- Mobile screens pass 320px to desktop visual QA.
- Arabic RTL pass is documented.
- Accessibility issues found during QA are fixed or explicitly listed as backlog.

## Required Tests

Automated:

- component tests for modal close/focus basics where practical
- e2e smoke tests for mobile viewport and Arabic route
- e2e invalid invite and offline paths

Manual viewport checks:

- 320x700
- 375x812
- 390x844
- 430x932
- 768x1024
- 1440x900

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

## Done Means

PairBudget feels intentionally designed under real user conditions, not only the happy path.

