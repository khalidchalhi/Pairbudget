# UX State Inventory

Sprint 05 QA target: PairBudget should remain understandable on mobile, tablet, desktop, RTL Arabic, slow networks, permission changes, and destructive flows.

## State Matrix

| Screen | Loading | Empty | Filtered empty | Error | Permission denied | Offline/degraded | Success | Destructive confirmation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Landing/auth | Auth provider spinner; form submit overlay | Not applicable | Not applicable | Localized auth errors | Disabled/unsupported auth provider message | Firebase recovery boundary hides raw internals in production | Account created/sign-in toast | Not applicable |
| Signup | Submit button loading; terms disabled until checked | Not applicable | Not applicable | Field validation and Firebase auth errors | Disabled account/operation messages | Network error copy through auth error mapping | Account created toast | Terms consent checkbox |
| Sign in | Submit button loading | Not applicable | Not applicable | Invalid credential/too-many-requests copy | Disabled account message | Network error copy; recovery UI if Firebase internal state fails | Welcome/redirect toast | Not applicable |
| Pocket setup | Pocket list loading state | First-pocket create/join setup | Not applicable | Create/join/delete errors shown inline | Only active members can delete their shared pocket | Retry-safe create/join, errors preserve form inputs | Redirect to dashboard after create/join | Delete pocket modal requires DELETE |
| Join invite | Auth/profile loading spinner | Missing code card | Not applicable | Invalid/stale invite error with retryable button | Rules/service reject deleted/full/stale invite | Join failure preserves role and code | Redirect to dashboard | Not applicable |
| Dashboard | Route loading state; waiting overlay for mutations | Recent transactions empty state | Not applicable | Toasts for add/edit/delete/export/leave | Stale/deleted/non-participant pocket state with manage-pockets action | Offline/degraded banner while subscriptions retry | Transaction/export/delete/leave success toasts | Leave pocket modal |
| Add transaction | Submit spinner; form input preserved on failure | Not applicable | Not applicable | Local validation/toast errors | Add buttons hidden/disabled by role; modal receives permission flags | Failure keeps modal open and form values intact | Modal closes after successful add | Not destructive |
| Edit transaction | Submit spinner | Not applicable | Not applicable | Local validation/toast errors | Actions available to either active pocket member | Failure keeps modal open and form values intact | Modal closes after successful edit | Not destructive |
| Delete transaction | Delete spinner | Not applicable | Not applicable | Delete failure toast | Actions available to either active pocket member | Retry-safe delete operation | Modal closes after successful delete | Confirmation modal |
| All transactions | Page and load-more spinners | No transactions recorded | Filtered empty state | Missing-index/load error card with retry | Actions available to either active pocket member | Load error keeps current page state and retry button | Update/delete success toasts | Delete transaction modal |
| Filters | Filter panel state | Not applicable | Filtered empty state | Missing index fails safely | Same as All transactions | Search remains client-side over loaded pages | Clear filters resets controls | Not destructive |
| Profile | Auth loading spinner; save buttons loading | Not applicable | Not applicable | Inline form and delete errors | Auth redirect if signed out | Delete-account partial failure gives recovery copy | Name/language success toasts | Delete account section requires DELETE |
| Delete account | Button loading | Not applicable | Not applicable | Reauth/support recovery errors | Auth required | Firestore cleanup is retry-safe before Auth deletion | Redirect after deletion | DELETE confirmation input |
| Pocket switcher | Loading row/spinner | No pockets available | Not applicable | Switch failure logged and existing pocket remains | Missing/deleted pocket routes to selection/manage state | Switch can be retried from sheet/page | Current pocket updates | Not destructive |
| Leave pocket | Leave spinner | Not applicable | Not applicable | Leave failure toast | Non-member retry cleanup is safe | Retry-safe leave operation | Current pocket cleared/redirected | Leave confirmation modal |

## Mobile QA Notes

- Primary buttons, icon buttons, modal close buttons, bottom navigation, and sheet rows now target roughly 44px or larger.
- Bottom navigation reserves safe-area padding; primary content containers keep mobile bottom padding.
- Bottom sheets use bounded height and scroll internally.
- Long pocket names, transaction descriptions, and sheet labels use wrapping/truncation guards to prevent horizontal scroll.
- Manual viewport checks required before release: 320x700, 375x812, 390x844, 430x932, 768x1024, 1440x900.

## RTL Arabic QA Notes

- Locale layout sets `dir` and CSS mirrors input icons.
- Pocket/action rows use RTL text alignment when `dir="rtl"`.
- Transaction row metadata is constrained to avoid forcing horizontal scroll.
- Directional icons are kept semantic: back/navigation arrows remain route actions; transaction up/down direction remains financial direction.

## Accessibility Notes

- Icon-only buttons in reviewed primary flows have translated `aria-label` values.
- Responsive modals use `aria-labelledby`, FocusLock, return focus, and Escape close.
- Loading overlays expose polite status text.
- Visible focus state exists globally.
- Form labels are explicit for transaction, invite, delete, and profile fields.

## Backlog

- Add automated visual checks for all required viewport sizes once test auth fixtures are stable.
- Add a dedicated offline dashboard e2e using mocked authenticated state instead of a live Firebase project.
- Replace remaining development-only diagnostics text in `FirebaseErrorBoundary` with localized production copy if that boundary becomes user-facing outside recovery scenarios.
