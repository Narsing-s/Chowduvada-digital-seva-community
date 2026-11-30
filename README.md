# Chowduvada Digital Community

[License](LICENSE) · [Security policy](SECURITY.md) · [Contributing guide](CONTRIBUTING.md)

The MIT license covers the software source and accompanying documentation only. It does not grant rights to resident data, private submissions, village identity artwork, photographs, trademarks, or third-party content.

A mobile-first Telugu/English digital community and village help-desk portal for **Chowduvada, K.Kotapadu, Anakapalli – 531034**.

Repository: https://github.com/Narsing-s/Chowduvada-digital-seva-community

## Features implemented

- Responsive bilingual public website with mobile navigation.
- Resident account registration and sign-in using Supabase Auth.
- Private complaint submission with category, issue details, area, landmark, optional contact details and evidence attachment.
- Unique complaint tracking reference and resident-only status timeline.
- Complaint workflow: Submitted → Under review → In progress / Waiting for resident → Resolved / Closed / Rejected.
- Authorised administrator dashboard for reviewing complaints and publishing resident-visible status notes.
- Village development tracker for roads, drainage, streetlights, water, sanitation and public facilities.
- Before, progress and after photo uploads for development projects.
- Public notices, confirmed events, verified emergency contacts and public-service information.
- Community suggestions with private resident tracking.
- Private complaint evidence storage and public gallery storage.
- Row Level Security policies for resident ownership and administrator access.

## Supabase project

- Project name: `Chowduvada-Community`
- Project reference: `etivjvxogrobkludmlie`
- Region: `ap-south-1` (Mumbai)
- API URL: `https://etivjvxogrobkludmlie.supabase.co`
- The frontend uses the **publishable** key in `app.js`. This key is intended for browser use; database access is restricted by RLS.
- Never put a Supabase secret/service-role key in frontend code or commit one to GitHub.

## First administrator setup

The admin dashboard is intentionally restricted. Signing up on the website does **not** automatically make someone an administrator.

1. Open the website and create an account with the email address that should administer the village portal.
2. Complete email verification if Supabase asks for it, then sign in.
3. In Supabase Dashboard → Authentication → Users, find that account and copy its User UID.
4. Repeat the assignment for both authorised people. Give the village president the `president` role and the Panchayat secretary the `village_admin` role. Each person must first create an account, verify their email and sign in once. Copy each person's own Auth User UID from Authentication → Users. Then run the SQL below once per person, replacing both placeholders with that person's exact UID and role:

```sql
insert into private.admin_users (user_id, admin_role)
values ('PASTE_AUTH_USER_UUID_HERE', 'president')
on conflict (user_id)
do update set admin_role = excluded.admin_role;
```

5. Sign out and sign in again on the website. The authorised Community Control Room will appear.

Assign `president` to the formally authorised village president and `village_admin` to the formally authorised Panchayat secretary (or their formally designated administrator). Both roles can access the private complaint review queue under the existing administrator permissions. Do not assign either role until the person's identity and authority are verified. The `moderator` role is available for an additional formally authorised reviewer.

## Resident account controls and email delivery

- Signed-in residents can open the **Profile** hub from the top bar on mobile or desktop. Separate panels let them edit personal details, change their password, or permanently delete their account.
- Password changes require the current password and a matching new password. **Forgot password?** requests a Supabase Auth recovery email; the recovery link opens the secure new-password form on the portal.
- Account deletion asks for the current password and the exact word `DELETE` before proceeding.
- Deletion runs through the authenticated `delete-account` Supabase Edge Function (JWT required). It removes the user's private complaint-evidence files, their complaints and complaint attachments/updates, suggestions, profile, own administrator assignment, and Auth account. The action is permanent.
- Account deletion displays an in-app success confirmation. No third-party email service, API key or email-sending secret is used by the deletion function. A separate deletion-completion email is not sent.
- The sign-in form includes **Email me a secure sign-in link** (passwordless email login) and **Resend email confirmation** for users who need a fresh sign-up verification message.
- To make sign-up confirmation emails mandatory, open Supabase Dashboard → Authentication → Providers → Email and enable **Confirm email**. The application already requests the live GitHub Pages redirect URL for confirmation links.
- Supabase Auth confirmation and passwordless sign-in emails use Supabase's configured Auth email service. Supabase's built-in sender is restricted to pre-authorised team addresses and is rate-limited; broad resident sign-up therefore requires an administrator to configure a suitable SMTP sender in Supabase Auth settings. This is separate from the account-deletion function, which sends no email.
- Configure the confirmation email template under Authentication → Email Templates. It must include `{{ .ConfirmationURL }}` and a clear **Confirm your email** link. Do not share SMTP passwords or API keys in chat or commit them to GitHub.

## Important privacy and trust rules

- Residents can read only their own complaints, attachments, and complaint updates.
- Authorised administrators can review complaints and contact details to process them.
- Complaint information and contact numbers are not published on public pages.
- Public project, notice, event, emergency-contact and service information is visible only when an authorised administrator marks it published.
- Do not publish unverified phone numbers, government contacts, work budgets, completion claims, photos or personal information.
- Use only photos for which the uploader has permission and avoid exposing residents' private information.
- Do not enter fake sample complaints or fabricated development statistics.
- Complaint submission is a facilitation and tracking channel. It does not replace statutory Panchayat procedures, emergency services or official grievance channels, and it cannot guarantee an outcome or resolution date.

## Local preview

Open `index.html` in a modern browser or serve the repository with any static web server. The Supabase client library is loaded as a pinned browser ES module from esm.sh.

## Before public launch

- Add the first authorised administrator using the steps above.
- Test resident sign-up, email confirmation, complaint submission, evidence upload, status updates and sign-out with separate resident and administrator accounts.
- Confirm official emergency contacts and public service information with the relevant departments before publishing.
- Add a verified community contact channel and privacy-policy contact details.
- Configure a custom domain and hosting. A Vercel project creation attempt previously returned a permission error; no live production URL is claimed here.
- Confirm Supabase Auth email settings. If residents outside the authorised team must receive confirmation emails, arrange an approved SMTP sender in Supabase Auth settings. No third-party API key is used by the account-deletion function.
- Test the full flow on Android mobile browsers and a desktop browser.

## Existing service pause

The Supabase project for **Durgamma Mens Ware** was paused to make room for this separate free-tier project, as explicitly approved by the project owner. Its data was not deleted. The Durgamma Mens Ware app's Supabase-backed features will be unavailable until that project is resumed.

## Enable free website hosting

A GitHub Pages workflow is included at `.github/workflows/deploy-pages.yml`. One-time repository setup is still required:

1. Open this repository on GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions** and save.
4. Open **Actions → Deploy Chowduvada community portal to GitHub Pages** and run the workflow if it has not started again after Pages was enabled.
5. Wait for the deployment job to finish successfully. GitHub will show the confirmed website URL in the workflow run.

The expected project-site address follows the GitHub Pages pattern `https://narsing-s.github.io/Chowduvada-digital-seva-community/`, but do not share it as live until the workflow reports a successful deployment.

After the site is live, set the Supabase Auth **Site URL** and allowed redirect URL to that exact HTTPS address in the Supabase Dashboard. Then test account confirmation and sign-in from the deployed site.


## Village Plus capabilities

- Resident complaint tracking with private evidence, public status timeline, priority handling and a seven-day attention flag for administrators (an attention indicator, not an official service-level promise).
- Telugu/English voice dictation where the browser supports speech recognition; residents can review and edit the text before submission.
- Resident resolution ratings after a complaint is marked resolved or closed.
- Unified search across published notices, services, emergency contacts, development projects, events and Village Life information.
- Installable Progressive Web App shell with a cached static app shell and browser-local cache of published public information for offline reading where browser storage is available.
- Administrator activity history records actor, table, record identifier, action and changed field names; it deliberately does not copy complaint descriptions, phone numbers or evidence into the audit log.
- Existing admin-managed government-service entries can include eligibility, required documents, department, office address, contact and official source link.

### Data and safety notes

- Public offline cache contains published public information only. Private complaints, resident profiles and evidence are not included.
- Voice dictation availability and audio processing depend on the browser's speech-recognition provider. Manual typing remains available.
- The seven-day complaint attention flag is an internal queue aid, not an official Panchayat resolution deadline.
- Emergency contact numbers, scheme eligibility, project budgets and completion claims must be verified and entered by an authorised administrator. No placeholder contacts or fabricated progress are seeded.
- The audit log stores metadata about administrative changes, not copies of sensitive record values.


## Smart Village upgrade — Phase 1
- Bilingual live dashboard for published development works, completed/active works, verified services, current notices, upcoming events, village stories and published project budgets.
- Counts use published records only. No population estimates or fabricated village statistics are seeded.
- Admin-only aggregate operations CSV for complaint status/priority, project status/budget and resident ratings. It excludes resident names, phone numbers, descriptions, IDs and attachments.
- Complaint administrators can assign a department while updating priority and status.
- Public service and government-scheme entries now display eligibility and required documents in English or Telugu; external links are restricted to HTTP(S).
- Dashboard caches only public aggregate information for offline viewing.
- Four additive indexes improve notification and Village Life foreign-key lookups; existing data and RLS policies are unchanged.
- GitHub Pages validates both JavaScript modules and static-site/PWA assets before deployment.

### Supabase security follow-up
- Enable leaked-password protection in Supabase Dashboard → Authentication → Security and Protection → Leaked password protection.
- `email_delivery_log` has RLS enabled with no browser policies. It remains inaccessible to browser roles intentionally; do not add a public read policy.
- GitHub CodeQL analysis and monthly Dependabot updates are configured. Review alerts and enable secret scanning and push protection in repository settings where available.


## Safe Village Plus advancement

The additive hardening and regression work is tracked in [docs/SAFE_VILLAGE_PLUS_ROADMAP.md](docs/SAFE_VILLAGE_PLUS_ROADMAP.md). This branch does not replace the current portal or alter resident/admin permissions. It tightens offline caching so only the static application shell is cached, corrects the account-deletion privacy wording, and adds a CI quality workflow that checks JavaScript syntax and key privacy/PWA regressions on pull requests. New database-backed capabilities are gated on a schema/RLS review and resident-versus-admin tests; no unreviewed production SQL or fake village data is introduced.


## Village Plus features added

The Village Plus upgrade adds resident notification preferences for complaint-status updates, event registration for signed-in residents, administrator-reviewed local service/business listings, and published project milestone timelines. These capabilities use separate additive tables with row-level security. Directory entries are private until administrator verification and publication; a submitter must explicitly consent to public display before submitting. Event registrations are scoped to the signed-in resident and administrators. Project milestones are visible only when both the milestone and its parent project are published.

The new frontend assets are `village-plus.js` and `village-plus.css`. The service worker cache is v33 and includes these assets. The Pages deployment workflow now syntax-checks and copies the new module and stylesheet.


## Smart Village Suite (additive release)

The Smart Village Suite adds a bilingual, offline-capable service guide inside Village Plus and a published-project transparency explorer. The guide routes residents to existing dedicated service forms and existing account/Key Contacts pages; it does not submit requests, make eligibility decisions, or claim to be a generative AI assistant. Voice input uses the browser's speech-recognition support when available. The project explorer reads only administrator-published development records, displays each current project budget separately, hides budget amounts for completed projects, never calculates a combined village budget, and exports only public project fields.

No database migration is required for this release. Existing resident authentication, service request ownership, admin permissions, notification records and project records remain unchanged. The new module and stylesheet are isolated from the core application JavaScript and are included in the PWA static-shell allowlist and GitHub Pages validation/deployment workflow.
