# Honest Job Match

Shows which of today's remote jobs suit your CV, and why you might get rejected.

- `scripts/collect.mjs` collects jobs from Remotive, Remote OK and Jobicy into `public/jobs.json`
- `.github/workflows/daily.yml` runs it every day on GitHub Actions and commits the result
- `public/` is the website; matching and PDF reading run in the visitor's browser, and `map.js` draws the 3D job map
- `functions/api/analyze.js` asks Gemini for feedback (5 checks per visitor per day, approximate)

## Run locally
Create `.dev.vars` containing `GEMINI_API_KEY=your-key` (git ignores it), then run `node scripts/dev.mjs` and open http://localhost:8788.

## Go live (free)
1. **Gemini key:** create one at https://aistudio.google.com/apikey. Leave billing off to stay on the free tier.
2. **GitHub:** create an empty **public** repository and push this folder to its `main` branch.
3. **Cloudflare:** in the dashboard, create a **Pages** project (not a Worker) connected to that repository. Framework preset: None. Build command: empty. Output directory: `public`.
4. **Secret:** in the Pages project's settings, add a secret variable `GEMINI_API_KEY`, then redeploy.
5. **Daily run:** in GitHub, open Actions > "Collect jobs daily" > Run workflow, to check it works. After that it runs daily, and each update redeploys the site.

Never put the key in a file that you push.

To show the contact link, set `CONTACT` in `public/index.html`. To change the AI model, set a `GEMINI_MODEL` variable in Cloudflare.

Keep the source names and direct links: the job sites require them.
