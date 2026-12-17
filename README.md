# PairBudget

**Shared expense tracking built for two.**

[![CI](https://github.com/kahliidc3/Pairbudget/actions/workflows/ci.yml/badge.svg)](https://github.com/kahliidc3/Pairbudget/actions/workflows/ci.yml)

PairBudget is a real-time, mobile-first web app that lets two people manage shared finances together — with distinct roles, live balance tracking, and a clean interface that works seamlessly on any device.

---

## Features

- **Two roles** — Both members can fund the pocket, record expenses and delete the pocket. Individual transaction permissions differ by role.
- **Real-time sync** — Firestore listeners push changes instantly to both users.
- **Invite system** — Share a 6-character code or link to bring your partner in.
- **Multi-pocket** — Create or join multiple pockets and switch between them.
- **Full transaction history** — Filter by type, date, and category across all time.
- **Data export** — Download your own profile/user transaction export, or export the currently filtered transaction list as CSV.
- **Three languages** — English, Français, العربية (RTL supported).
- **Profile page** — Edit your display name and switch language at any time.
- **Mobile-first** — Bottom navigation, pocket switcher sheet, always-visible actions.
- **Responsive desktop** — Sidebar quick-actions, sticky header, full stat cards.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| State | Zustand |
| Backend | Firebase Auth + Firestore |
| Scheduled jobs | Firebase Cloud Functions v2 cleanup for soft-deleted data |
| i18n | next-intl (en / fr / ar) |
| Forms | React Hook Form |
| Motion | CSS transitions with reduced-motion support |
| Notifications | Sonner |
| Monitoring | Sentry |
| Tests | Vitest unit tests, Playwright e2e tests, GitHub Actions CI |

---

## Getting Started

### Prerequisites

- Node.js 22.13 or newer for the app. Firebase Functions target Node.js 22.
- Java 25 or newer to run the Firestore emulator.
- A [Firebase](https://console.firebase.google.com) project with **Authentication** (Email/Password) and **Firestore** enabled

### 1 — Clone and install

```bash
git clone https://github.com/kahliidc3/Pairbudget.git
cd pairbudget
npm install
```

### 2 — Configure environment variables

Copy `.env.example` to `.env.local` and fill in the Firebase values from your Firebase project settings. `.env.local` is ignored by Git and must never be committed.

Required production configuration:

- Firebase public config: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
- Public app URL: `NEXT_PUBLIC_APP_URL`.
- Release tagging: `NEXT_PUBLIC_APP_VERSION` or `SENTRY_RELEASE`.
- Sentry: `NEXT_PUBLIC_SENTRY_DSN` when enabled; leave empty to disable.
- Remote logger: `NEXT_PUBLIC_LOGGER_ENDPOINT` only when the endpoint has been privacy-reviewed.
- Emulator flags: `NEXT_PUBLIC_USE_FIREBASE_EMULATOR`, `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`, and `GCLOUD_PROJECT` for local emulator runs.

### 3 — Firestore indexes

Deploy the Firestore rules and composite indexes before production use:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

The canonical index manifest is [`firestore.indexes.json`](firestore.indexes.json). The data model, query map, and performance budget are documented in [`docs/data-model.md`](docs/data-model.md).

Release the app and Rules together so both use the same invite, membership, and atomic balance updates. Existing pockets register their six-character codes when a member opens the invite dialog. The Functions configuration points to the existing audit and archival cleanup jobs.

### 4 — Run

```bash
npm run dev       # development server at http://localhost:3000
npm run build     # production build
npm run lint      # ESLint
npm test          # unit tests (Vitest)
npm run test:e2e  # end-to-end tests (Playwright)
```

### Local Firebase verification

Start the emulators with `npx firebase emulators:start --only auth,firestore --project demo-pairbudget`. Use a dedicated shell with `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-pairbudget`. Set the six required client Firebase values to demo values, using the same project ID for the auth domain and storage bucket. The app connects to Authentication on port 9099 and Firestore on port 52514.

With the app running in that shell, point `E2E_BASE_URL` at its local URL and run `npm run test:e2e:full` with `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true`. The shared-pocket test creates disposable users in the demo project. Run `npm run test:rules` for direct Firestore Rules coverage.

## Design

[Design guidelines](DESIGN.md) cover the palette, layout, type, and logo. [Brand board](docs/brand/board.png)

---

## How It Works

1. **Sign up** with email and password.
2. **Create a pocket** (or join one with an invite code).
3. **Choose your role** — Provider or Spender.
4. **Share the invite link** with your partner so they can join.
5. **Track together** — add funds, log expenses, view history in real time.

### Roles

| | Provider | Spender |
|---|---|---|
| Add funds | ✓ | ✓ |
| Record expenses | ✓ | ✓ |
| Edit any transaction | ✓ | own only |
| Delete any transaction | ✓ | own only |
| View full history | ✓ | ✓ |
| Invite partners | ✓ | ✓ |
| Delete pocket | ✓ | ✓ |

Transaction edit semantics:

- `date` is the business date used to order history.
- `createdAt` is immutable.
- `updatedAt` is set when a transaction is edited.
- Editing a transaction does not move an older transaction to the top of history.

### Exports

- **Export My Data** downloads a ZIP with the current user's profile and transactions created by that user.
- **Export Filtered CSV** on All Transactions downloads only the currently visible filtered list.
- Full pocket export is not exposed in the MVP.

See [`docs/product-contract.md`](docs/product-contract.md) for the full role, pocket, transaction, export, and deletion contract.

---

## Project Structure

```
src/
├── app/[locale]/             # App Router pages (i18n)
│   ├── dashboard/            # Main app page
│   ├── all-transactions/     # Full transaction history
│   ├── pocket-setup/         # Create / join pockets
│   ├── profile/              # User profile & settings
│   └── join/                 # Invite link handler
├── components/
│   ├── dashboard/            # Dashboard sub-components
│   │   ├── AddTransactionModal.tsx
│   │   ├── EditTransactionModal.tsx
│   │   ├── DeleteTransactionModal.tsx
│   │   ├── InviteModal.tsx
│   │   ├── LeaveModal.tsx
│   │   ├── DesktopHeader.tsx
│   │   └── DesktopSidebar.tsx
│   ├── pocket-setup/         # Pocket-setup sub-components
│   │   ├── CreatePocketForm.tsx
│   │   ├── JoinPocketForm.tsx
│   │   ├── PocketList.tsx
│   │   ├── DeletePocketModal.tsx
│   │   └── RoleSelector.tsx
│   ├── ui/                   # Shared UI primitives
│   ├── Dashboard.tsx
│   ├── PocketSetup.tsx
│   ├── Profile.tsx
│   └── AuthForm.tsx
├── services/                 # Firebase service layer
├── store/                    # Zustand stores (auth, pocket)
├── types/                    # TypeScript definitions
├── hooks/                    # Custom React hooks
├── lib/                      # Firebase init, utilities, logger
└── messages/                 # i18n strings (en / fr / ar)
```

---

## Deployment

### Vercel (recommended)

1. Push to GitHub.
2. Import the repo in [Vercel](https://vercel.com).
3. Add all `NEXT_PUBLIC_*` environment variables in the Vercel dashboard.
4. Deploy — Vercel handles the rest automatically.

Any other Next.js-compatible host (Netlify, Railway, AWS Amplify) works the same way.

---

## Operations

- Release, rollback, smoke tests, monitoring signals, and incident handling: [`docs/release-runbook.md`](docs/release-runbook.md).
- Privacy data map, processors, exports, deletion behavior, and local caching: [`docs/privacy-data-map.md`](docs/privacy-data-map.md).
- Firestore backup cadence, restore procedure, RTO/RPO targets, and cleanup pause guidance: [`docs/backup-restore.md`](docs/backup-restore.md).
- Release QA checklist for auth, pockets, transactions, exports, responsive checks, and security review: [`docs/qa-checklist.md`](docs/qa-checklist.md).
- Current release-candidate decision record: [`docs/release-candidate-checklist.md`](docs/release-candidate-checklist.md) and [`docs/release-notes/2026-07-02-release-candidate.md`](docs/release-notes/2026-07-02-release-candidate.md).

Protected app routes send `Cache-Control: no-store, max-age=0`. Firebase Auth and Firestore can still maintain local browser storage for session/offline behavior; PairBudget clears known Firebase auth caches during sign-out and emergency reset paths.

---

## Security

- Firestore security rules enforce per-pocket data isolation — users can only read pockets and transactions they belong to.
- Private `users/{uid}` profiles are owner-only. Transaction display names come from minimal `publicUsers/{uid}` documents that do not include email, pocket IDs, language preferences, or private settings.
- Transaction rules match the product contract: providers can edit/delete any transaction in their pocket, while spenders can edit/delete only their own.
- Transaction rules lock immutable fields such as `pocketId`, `userId`, `createdAt`, and `date`.
- Audit logs are written through a trusted callable Cloud Function and are not readable, writable, updateable, or deleteable by clients.
- Invite creation, pocket join, transaction creation, and destructive actions are designed to be retry-safe; see [`docs/abuse-control-and-idempotency.md`](docs/abuse-control-and-idempotency.md).
- Firestore reads are bounded for dashboard, history, and export paths; see [`docs/data-model.md`](docs/data-model.md).
- Logger and Sentry payloads are recursively redacted before remote send; see [`docs/release-runbook.md`](docs/release-runbook.md#monitoring-signals).
- Firestore rules are covered by emulator-backed tests with `npm run test:rules`.
- Firebase Authentication handles all credential management.
- Financial data is not intentionally sent to third-party telemetry providers.

---

## License

MIT
