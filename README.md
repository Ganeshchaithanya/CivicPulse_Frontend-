# CivicPulse — React Frontend (V10)

A clean, accessible citizen and authority portal, connected to the separate `civicpulse-backend` FastAPI repository by HTTP. This folder contains no Python agents, database, private AI keys or live payment credentials.

## Start locally

Prerequisites: Node.js 18+ and npm. Start the backend first (see its own README).

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

In Bash/macOS/Linux use `cp .env.example .env`. Open **http://127.0.0.1:5173/**. Demo PIN: **1234** for the fictional citizen and authority accounts. To see seeded records, run the optional backend seed script.

## API connection

`CIVICPULSE_API_BASE=http://127.0.0.1:8000` is the default public backend origin in `.env`. Set it to the actual FastAPI origin if you use a different port/host. Restart the frontend after editing `.env`. The backend must list this frontend's exact origin in `CIVICPULSE_ALLOWED_ORIGINS` (default port 5173).

The shared API URL helper in `src/workflows.js` consistently routes JSON requests, evidence images and tracking commands to the configured backend. Server-generated runtime `config.js` contains only the public API URL. A wrong API URL shows a retry screen. Demo role tokens remain browser-session scoped; no Groq keys belong in this repository.

## Build and hosting

```bash
npm run build
npm start
```

The build writes `dist/` (static index, CSS, bundled React, config and standalone preview). The supplied Node server serves those files at port 5173. To serve the static files on a static hosting service instead, set the actual backend HTTPS origin in `public/config.js` before building, or customize the deployed `dist/config.js`. The generated files require no CDN. Do not deploy the backend's demo authentication as a production public service. GPS/camera permission requires a secure browser context (localhost or HTTPS). Optional OpenStreetMap tiles need internet.

## Layout and workflows

- Citizen dashboard: public issue reporting (free), personal pickup (one-time simulated fee), photo capture/upload, automatic photo EXIF GPS and fallback location input, status tracking, evidence, history, ratings and review.
- Authority dashboard: department/ward-specific queue, priority, distinct reporter counts, complaint map, matching evidence, job assignment, tracking, verification, personal services and completed work.
- Human-friendly labels and obvious next steps; white, warm sand and teal palette. Keyboard focus, reduced motion, responsive card grids and mobile navigation.
- Existing workflow controllers are retained within React-rendered components, not blindly rewritten.

## Repository layout

```text
src/react-ui.jsx        React layout and reusable dashboard components
src/workflows.js        API and report/map/tracking workflows
public/index.html      HTML shell
public/style.css       Responsive theme and spacing
public/config.js       Public static-host API URL
scripts/build.mjs      esbuild React bundle + preview
scripts/serve.mjs      Local static server and runtime config
demo/preview-template.html  Read-only synthetic preview fixture
tests/                 Browser and rendering tests
outputs/               Test results
licenses/              Third-party runtime licenses
.env.example           Public local configuration
package-lock.json      Pinned npm dependencies
```

## Tests

```bash
npm ci
npm run build
npx playwright install chromium
npm run test:frontend
npm run test:layout
```

For the connected test, run the backend against a fresh temporary demo database and start the frontend with its matching API URL. Run `npm run test:connected`. Set `CIVICPULSE_TEST_URL` if the frontend is not at http://127.0.0.1:5173. This test creates a synthetic complaint, assigns it and simulates vehicle tracking; never point it at real data. The standalone preview (`dist/preview.html`) is read-only and uses synthetic fixtures, not the backend. V10 verification: 12 rendering/API URL helper checks, 87 responsive Chromium checks (including the final mobile menu), and 12 connected browser checks across independent frontend/backend origins passed. The connected test used offline inference and simulated tracking.

## GitHub

Create a separate empty GitHub repository named `civicpulse-frontend`, then run from this directory:

```bash
git init
git add .
git commit -m "Initial CivicPulse React frontend"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/civicpulse-frontend.git
git push -u origin main
```

Never commit local `.env`, node_modules or generated dist files. The source and package lock are sufficient to rebuild. Keep private configuration and runtime data on the backend.
