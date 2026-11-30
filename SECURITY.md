# Security Policy

## Supported deployment

Security reports are welcome for the currently maintained default branch and the live portal:

- Repository: https://github.com/Narsing-s/Chowduvada-digital-seva-community
- Public portal: https://narsing-s.github.io/Chowduvada-digital-seva-community/

## Report a vulnerability privately

**Do not publish exploitable details, resident data, credentials, access tokens, database records, or proof-of-concept attacks in public issues or discussions.**

Use GitHub's private vulnerability reporting / Security Advisories page:

https://github.com/Narsing-s/Chowduvada-digital-seva-community/security/advisories/new

If private vulnerability reporting is unavailable, contact the repository owner through the GitHub profile and request a private security-reporting channel. Do not send secrets or personal data in a public issue.

Include, where safe:
- A concise description and affected page, workflow, or component.
- Reproduction steps using test accounts and synthetic data only.
- Potential impact and the minimum evidence needed to validate the issue.
- Any suggested mitigation.

Please allow the maintainer reasonable time to investigate and coordinate a fix before public disclosure. A response or remediation timeline is not guaranteed.

## Security expectations

- Never put Supabase service_role keys, secret API keys, SMTP passwords, signing secrets, or private tokens in browser code, HTML, Git history, screenshots, issues, or pull requests.
- The Supabase publishable/anon key may be present in the browser; it is not an authorization boundary. Row Level Security (RLS), least-privilege grants, and server-side authorization must enforce access.
- Keep private resident requests, complaint evidence, profile details, and administrator notes out of public feeds and public/offline caches.
- Store private uploads in private buckets and use short-lived signed URLs only where required.
- Validate authentication and administrator privileges inside every privileged Edge Function and database operation; never trust a client-side admin flag.
- Do not weaken or remove existing RLS policies to make a UI feature work.
- Use test accounts and synthetic records for validation. Never add fabricated village contacts, public project budgets, resident records, or complaints.
- Review every database migration for RLS, grants, ownership checks, indexes, and rollback implications before applying it to production.
- Keep dependencies and GitHub Actions updated. Review CodeQL findings and dependency alerts before release.
- Enable GitHub secret scanning and push protection where available, and enable Supabase leaked-password protection in the project Auth security settings.

## Scope and limitations

This is a community information and request-tracking portal, not an emergency dispatch system or a replacement for statutory government services. Report security issues that could affect confidentiality, integrity, or availability of the portal or its users. Do not conduct denial-of-service, social engineering, destructive, or privacy-invasive testing.
