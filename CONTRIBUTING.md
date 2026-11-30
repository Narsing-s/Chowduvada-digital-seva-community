# Contributing to Chowduvada Digital Seva & Community

Thank you for helping improve the Chowduvada community portal. Contributions should make the service safer, more accessible, reliable, and useful to residents.

## Before you start

1. Check existing issues and pull requests to avoid duplicate work.
2. For a significant feature or schema change, open an issue first and describe the resident need, affected roles, data involved, and proposed approach.
3. Never include real resident data, private screenshots, credentials, API keys, or production exports in an issue, commit, test, or pull request.
4. For a suspected security vulnerability, follow [SECURITY.md](SECURITY.md); do not open a public issue.

## Development principles

- Preserve existing resident, administrator, complaint, service-request, and community workflows unless a change is explicitly approved.
- Prefer additive, small, reviewable changes. Do not replace existing tables or delete data to introduce a feature.
- Use real, verified information only. Do not seed fake residents, phone numbers, public contacts, projects, budgets, announcements, or completion claims.
- Keep Telugu and English experiences aligned.
- Design mobile-first and test on Android-sized screens as well as desktop.
- Keep private resident data, complaints, attachments, and administrator-only notes out of public UI, logs, analytics, and offline caches.
- Enforce permissions in Supabase RLS and server-side functions. Hiding a button is not access control.
- Keep Supabase service-role keys and other secrets out of client-side code and Git.
- Add database changes as timestamped migrations under supabase/migrations/; review RLS, grants, indexes, ownership checks, and existing-data compatibility.
- Do not add external dependencies or third-party services without explaining their purpose, privacy impact, and maintenance cost.

## Pull request checklist

- [ ] Explain the problem and the resident/admin workflow affected.
- [ ] Confirm existing features and records remain intact.
- [ ] Add or update regression checks for the changed behavior.
- [ ] Run JavaScript syntax checks and node scripts/validate-static-site.mjs.
- [ ] Test relevant flows with separate resident and administrator accounts.
- [ ] Check mobile layout, keyboard access, labels, focus states, and Telugu text.
- [ ] Verify private data is not exposed publicly or cached offline.
- [ ] Document any required Supabase migration, dashboard setting, or secret configuration.
- [ ] Include screenshots only with synthetic data and no personal information.

## Local checks

This is a static JavaScript application. With Node.js 22 installed, run:

    node --input-type=module --check < app.js
    node --check app-v41.js
    node --input-type=module --check < advanced.js
    node --input-type=module --check < village-plus.js
    node --input-type=module --check < operations-insights.js
    node --check service-worker.js
    node --check all-services.js
    node --check scripts/validate-static-site.mjs
    node scripts/validate-static-site.mjs

The GitHub Actions quality workflow runs the repository regression validator. The deployment workflow publishes the default branch to GitHub Pages after its configured checks pass.

## Review and merge

Submit focused pull requests with a clear title and concise description. Maintainers may request changes, additional tests, or clarification before merging. Do not assume a contribution is approved or deployed until it has been reviewed and the relevant workflow succeeds.
