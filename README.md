# Pehla Kadam — Fresher Job Feed (Frontend)

A mobile-first job discovery webpage (**Pehla Kadam**) built for the BEEP Hiring Assignment (Frontend Track). It loads `data/jobs.json` (325 fictional job posts), deduplicates entries (`249` unique), filters to fresher-eligible roles (`173` jobs), sorts newest first, and provides instant city filtering and role search.

## Technologies Used

- **HTML5** (semantic markup and accessible form controls)
- **CSS3** (mobile-first Flexbox/Grid responsive layout)
- **Vanilla JavaScript (ES6+)** (`fetch`, `URL`/`URLSearchParams`, `Set`, DOM APIs)

## Prerequisites

Any static HTTP server, for example:
- **Python 3** (`python3 -m http.server`) or **Node.js** (`npx serve`)

## Installation & Setup

```bash
git clone <your-repo-url>
cd pehlakadam-job-feed
```

No npm packages or build dependencies need to be installed.

## Run the Frontend Locally

Serve the repository root over HTTP (opening `index.html` directly via `file://` is blocked by browser CORS rules when fetching `./data/jobs.json`):

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173/` in your browser.

## Build the Project

No build step is required. `index.html`, `styles.css`, `app.js`, and `data/jobs.json` are production-ready static files.

## Deployment Instructions

### Option 1: GitHub Pages (Simplest)
1. Push this repository to GitHub on branch `main`.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/`.

### Option 2: Vercel or Netlify
Import the GitHub repository with no build command and publish/output directory `.` (repository root).
