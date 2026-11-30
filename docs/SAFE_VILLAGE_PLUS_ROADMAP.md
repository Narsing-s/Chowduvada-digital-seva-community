# Chowduvada Digital Community — safe advancement plan

This plan is additive. The existing resident sign-in, registration, password recovery, complaint submission/tracking, admin access, public pages, bilingual content and current database records remain the baseline and must not be removed or rewritten.

## Implemented in this upgrade branch

- Service-worker cache allowlist: only known static shell files and the pinned Supabase browser module are cacheable. Arbitrary same-origin GET requests are network-only and are not placed in the offline cache.
- Cache version increment to v30 so existing browsers replace the older shell cache on activation.
- Privacy notice corrected to match the current account-deletion implementation: in-app confirmation, no separate deletion-completion email.
- Static regression checks expanded to cover PWA assets, published-only dashboard queries, admin report default visibility, bilingual scheme text, emergency-service disclaimer and privacy/offline-cache statements.
- A separate GitHub Actions quality workflow runs JavaScript syntax checks and regression checks on branch pushes and pull requests. It does not deploy or require secrets.

## Additive product phases

### 1. Reliability and resident trust
- Add browser-level smoke tests for sign-up, sign-in, password recovery, sign-out, complaint submission, resident-only complaint visibility and admin-only actions.
- Add a visible last-updated/verification date to published services and emergency contacts.
- Add clear retry states for network failures without resubmitting a complaint automatically.
- Test PWA update, offline-to-online recovery and storage-disabled behavior on Android and desktop.

### 2. Resident notification centre
- Extend the existing resident notification list with unread/read state, category filters and notification preferences.
- Trigger notifications from the server when complaint status changes, a resident action is required, or a published notice/event is relevant.
- Keep every notification scoped to its recipient with RLS. Never expose private complaint content in public feeds or offline caches.

### 3. Transparent development records
- Add optional milestone history, funding source, approved budget, expenditure, work order reference, responsible department, verification date and before/during/after media.
- Display only administrator-published records and label budget/expenditure as reported values, not audited certification.
- Keep resident/private attachment storage separate from public project media.

### 4. Complaint operations
- Add duplicate-case suggestions (never auto-merge), department queues, escalation reminders, internal-only notes, resident receipts and trend reports.
- Preserve the current complaint status model and existing case history.
- Internal notes and assignments must be inaccessible to residents; resident-visible status notes remain explicitly separate.

### 5. Community participation
- Optional, consent-based local business/service directory with owner verification and report/update request flow.
- Event registration and volunteer interest forms with consent and limited data collection.
- Optional community polls and diaspora participation, with moderation and publication controls.
- Do not publish personal phone numbers or donor/health-related directories by default.

## Database and security gates before phases 2–5

The features above require review of the actual Supabase schema, existing migrations, Edge Functions and RLS policies before any SQL is written. The next database changes must be additive migrations only, with:
1. New tables/columns and indexes only; no destructive table rebuilds or existing-row rewrites.
2. RLS enabled before exposing a new table to browser roles.
3. Resident ownership checks and explicit administrator-role checks.
4. No service-role/secret key in browser code or GitHub.
5. A rollback migration or documented rollback procedure.
6. A test with separate resident A, resident B and authorised administrator accounts.
7. A backup/export before production migration.

No placeholder village contacts, fabricated budgets, fake events, sample complaints or unverified public statistics should be seeded.

## Release acceptance checklist

- Existing login, registration, forgot-password and sign-out flows work.
- Resident A cannot read Resident B's complaints, notifications, profile or attachments.
- Non-admin users cannot open admin panels, export reports or change published records.
- Admin access is still granted only through the existing authorised role mechanism.
- Private data never appears in service-worker caches, public dashboard output, public exports or browser logs.
- English and Telugu labels are present for all new resident-facing controls.
- GitHub quality checks pass before deployment.
- GitHub Pages deployment is confirmed before calling the changes live.

## Operator follow-up

- Enable Supabase leaked-password protection in Authentication → Security and Protection.
- Review and publish a verified privacy contact and data-retention schedule.
- Verify emergency numbers, government-service links, project budgets and public updates before publishing.
- Keep email_delivery_log inaccessible to browser roles; do not add a public read policy.


## Additional Village Plus implementation completed

- Resident-controlled in-app complaint notification preference. The complaint-update trigger respects the preference and defaults to enabled for existing residents.
- Upcoming event registration and cancellation for signed-in residents. Registrations are private to the resident and authorised admins.
- Community business/service directory submissions with explicit consent for public display, admin review, verification timestamp and publication.
- Project milestone timelines with English/Telugu title and description, status and target date. Only published milestones under published projects are publicly readable.
- Separate frontend module and stylesheet; existing main application JavaScript remains untouched.
- Additive database migrations recorded under `supabase/migrations/`.

The directory and milestone admin controls are shown only after the existing `is_village_admin` RPC confirms administrator access. No public placeholder listings or event records were seeded.


## Smart Village Suite implementation

- Added an isolated bilingual service guide that maps common Telugu/English questions to the existing service centre, resident account, events and verified Key Contacts sections. It is a deterministic offline guide, not a hosted generative AI service.
- Added browser voice input when SpeechRecognition is supported; typed search remains available on unsupported browsers.
- Added a published-project explorer with search, status filters, refresh and public CSV export.
- Project budgets remain itemised by active project; completed project budgets are not displayed; no aggregate village budget is calculated.
- Public explorer reads only `development_projects` rows with `published=true`. It does not read resident data or write to Supabase.
- No schema changes, new permissions, fake records or production secrets were introduced.
- The module is independently styled, bilingual, responsive, PWA-cached and included in static validation and Pages deployment.
