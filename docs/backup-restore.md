# PairBudget Backup And Restore Plan

## Scope

Back up Firestore application data:

- `users`
- `publicUsers`
- `pockets`
- `transactions`
- `inviteCodes`
- `audit-logs`

Excluded:

- Firebase Authentication credentials. Use Firebase Auth provider controls for account recovery and exports.
- Local browser caches.
- Sentry events, Vercel logs, and other third-party operational logs.
- Generated export ZIP/CSV files after the user downloads them.

## Backup Method

Use managed Firestore backups or scheduled Firestore exports to a private Google Cloud Storage bucket owned by the Firebase project.

Recommended command for manual export:

```bash
gcloud firestore export gs://<backup-bucket>/pairbudget/$(date +%Y-%m-%d)
```

Access to the backup bucket should be limited to maintainers who can deploy production and handle privacy requests.

## Cadence

- Export cadence: daily for MVP.
- Restore test cadence: monthly before launch, then quarterly after real users.
- Retention: `TODO: define retention with legal/privacy owner`.

MVP recovery targets:

- RTO: same day for owner-operated app.
- RPO: 24 hours when daily backups are healthy.
- Review RTO/RPO after real users or paid usage.

## Restore Procedure

1. Declare an incident and assign an incident lead.
2. Disable or pause scheduled cleanup before restore:
   - Preferred: deploy a temporary functions config/commit that disables `cleanupSoftDeletedData`.
   - Alternative: pause Cloud Scheduler for the cleanup job in Google Cloud Console.
3. Identify the restore point and record its bucket path.
4. Restore Firestore into the target project using Firebase/Google Cloud restore tooling.
5. Deploy matching Firestore rules and indexes from the release that matches the restored data model.
6. Run smoke tests from [`release-runbook.md`](release-runbook.md).
7. Re-enable cleanup only after confirming restored documents and retention windows are correct.
8. Record affected users, restored collections, restore start/end time, and any data loss estimate.

## Verification

After restore, verify:

- A known user can sign in.
- Pocket membership and roles load.
- Dashboard shows bounded recent transactions.
- All Transactions pagination works.
- Exports work and do not exceed the configured cap.
- Audit logs are not client-readable.
- Cleanup function succeeds after it is re-enabled.

## Failure Modes

- If restore fails because of permissions, verify the operator has Firestore import/export IAM permissions and backup bucket access.
- If queries fail after restore, redeploy `firestore.indexes.json`.
- If users report missing recent transactions, compare the incident time with the backup timestamp to estimate RPO data loss.
- If cleanup deletes unexpectedly restored soft-deleted records, stop the cleanup schedule immediately and restore again from the selected backup.
