# Honest Job Match

Shows people the remote jobs that fit their CV, why they might be turned down, and keeps their applications in one place.

- `public/` the website: `index.html` (front page), `app.html` (accounts, matches, applications, profile), `match.js` (the matching rules), `crystal.js` (3D)
- `functions/api/` the server: accounts, applications, AI feedback, cover letters and job emails
- `scripts/collect.mjs` collects jobs every day through GitHub Actions
- `scripts/dev.mjs` runs everything on your computer: `node scripts/dev.mjs`
- `scripts/test.mjs` checks accounts, privacy, limits, emails and matching: `node scripts/test.mjs`

## Cloudflare Pages settings

| Name | Kind | What it is |
| --- | --- | --- |
| `GEMINI_API_KEY` | Secret | Google AI key |
| `DB` | D1 binding | An empty D1 database. Tables are made automatically |
| `MAILER_URL` | Text | Web app address of the Gmail script |
| `MAILER_KEY` | Secret | Key of the Gmail script. The same key protects `/api/hourly` |

Without `DB` and the mailer, the CV check still works and accounts are switched off.

Jobs come from Himalayas, Jobicy, Remote OK and Remotive, and every job links to its original page.
