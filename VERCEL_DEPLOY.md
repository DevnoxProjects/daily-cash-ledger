# Deploy to Vercel

This guide covers how to deploy the **Daily Cash Ledger** app to [Vercel](https://vercel.com).

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Prerequisites](#prerequisites)
3. [Deploy via Vercel Dashboard (Git Integration)](#deploy-via-vercel-dashboard-git-integration)
4. [Deploy via Vercel CLI](#deploy-via-vercel-cli)
5. [Build Configuration](#build-configuration)
6. [SPA Routing Configuration](#spa-routing-configuration)
7. [Post-Deployment](#post-deployment)
8. [Troubleshooting](#troubleshooting)

---

## Project Overview

| Property        | Value                                      |
|-----------------|--------------------------------------------|
| Framework       | React 18 + Vite 7                          |
| Router          | React Router DOM 6 (Client-side routing)   |
| Styling         | Tailwind CSS 3                             |
| Charts          | Chart.js + react-chartjs-2                 |
| Build Output    | `dist/` (static files)                     |
| Deployment Type | Static Site (SPA)                          |

---

## Prerequisites

- A [Vercel account](https://vercel.com/signup) (free tier works)
- Node.js 18+ installed locally
- The project pushed to a Git repository (GitHub, GitLab, or Bitbucket)

Install Vercel CLI (optional, for CLI deployment):

```bash
npm i -g vercel
```

---

## Deploy via Vercel Dashboard (Git Integration)

This is the **recommended** approach for production deployments with automatic CI/CD.

### Step 1: Push to GitHub

Ensure your code is committed and pushed to a GitHub repository:

```bash
git add .
git commit -m "Prepare for Vercel deployment"
git push origin main
```

### Step 2: Import Project in Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Select your Git provider and import the **daily-cash-ledger** repository
3. Vercel will auto-detect **Vite** as the framework

### Step 3: Configure Build Settings

Verify the following settings on the "Configure Project" screen:

| Setting           | Value           |
|-------------------|-----------------|
| Framework Preset  | Vite            |
| Build Command     | `vite build`    |
| Output Directory  | `dist`          |
| Install Command   | `npm install`   |

> **Note:** The included `vercel.json` already defines these, but confirm they match in the UI.

### Step 4: Deploy

Click **Deploy**. Vercel will:

1. Install dependencies
2. Run `vite build`
3. Deploy the `dist/` folder
4. Provide a live `.vercel.app` URL

Future pushes to your default branch will trigger **automatic re-deployments**.

---

## Deploy via Vercel CLI

Useful for quick previews or manual deployments.

### Step 1: Login

```bash
vercel login
```

### Step 2: Deploy

From the project root:

```bash
vercel
```

Follow the prompts:

- **Set up and deploy?** → `Y`
- **Which scope?** → Select your Vercel account
- **Link to existing project?** → `N` (first time)
- **Project name?** → `daily-cash-ledger` (or your preference)
- **Directory?** → `./` (current directory)

### Step 3: Production Deployment

After the initial preview deployment, promote to production:

```bash
vercel --prod
```

Or set the production domain in the Vercel dashboard.

---

## Build Configuration

The `package.json` already includes the correct build scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

The `vite.config.js` is configured with:

- `base: '/'` — serves from domain root
- `assetsDir: 'assets'` — hashed assets in `dist/assets/`

No changes are needed for Vercel deployment.

> **Note:** This project includes `@cloudflare/vite-plugin` in the main `vite.config.js` for Cloudflare Pages deployment. For Vercel, a separate config file `vite.vercel.config.js` is provided that excludes the Cloudflare plugin. The `vercel.json` automatically uses this config via `vite build --config vite.vercel.config.js`.

---

## SPA Routing Configuration

This app uses **React Router DOM** for client-side navigation. Since Vercel serves static files, direct access to routes like `/client-ledger` or `/salary-ledger` would normally return a 404.

The included **`vercel.json`** handles this with a catch-all rewrite:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This ensures:

- `your-app.vercel.app/` → loads `index.html`
- `your-app.vercel.app/client-ledger` → loads `index.html` (React Router handles the rest)
- `your-app.vercel.app/salary-ledger` → loads `index.html`

### Asset Caching

The `vercel.json` also includes long-term caching for hashed assets:

```json
{
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

---

## Post-Deployment

### Custom Domain (Optional)

1. In the Vercel dashboard, go to your project → **Settings** → **Domains**
2. Add your custom domain (e.g., `dailycashledger.com`)
3. Follow Vercel's DNS instructions
4. Remove or update the `CNAME` file in the repo if it conflicts

### App Script URLs (Cloud Sync)

This project uses **Google Apps Script Web Apps** for cloud data sync. You must configure the Web App URLs as environment variables in Vercel.

#### Step 1: Add Environment Variables in Vercel Dashboard

1. Go to your project → **Settings** → **Environment Variables**
2. Add the following variables:

| Variable Name               | Value (Your Apps Script URL)                          |
|-----------------------------|-------------------------------------------------------|
| `VITE_MAIN_WEB_APP_URL`     | `https://script.google.com/macros/s/YOUR_ID/exec`     |
| `VITE_CLIENT_WEB_APP_URL`   | `https://script.google.com/macros/s/YOUR_ID/exec`     |
| `VITE_SALARY_WEB_APP_URL`   | `https://script.google.com/macros/s/YOUR_ID/exec`     |

3. Choose which environments to apply the variables to:

| Option | When to Choose |
|--------|----------------|
| **Production** | Live site only (`*.vercel.app` or custom domain). Use this if you want different URLs for live vs. preview deployments. |
| **Preview** | Pull request / branch preview deployments only. Useful for testing with staging Apps Script endpoints. |
| **Production and Preview** | **Recommended for most users.** Uses the same URLs for both live site and preview deployments. |
| **Development** | Local `vercel dev` or when running the Vercel CLI locally. |

> **Recommendation:** Select **"Production and Preview"** so your cloud sync works on both the live site and any preview deployments from pull requests. Only select **"Development"** if you also use `vercel dev` locally; otherwise your local `.env.local` file handles local development.

4. Click **Save** and re-deploy

> **Why `VITE_` prefix?** Vite only exposes env variables starting with `VITE_` to the client-side code.

#### Step 2: Update Code to Use Env Variables

Replace hardcoded URLs in `src/utils/cloudSync.js`:

```javascript
// Before (hardcoded)
export const MAIN_WEB_APP_URL = 'https://script.google.com/macros/s/.../exec';
export const CLIENT_WEB_APP_URL = 'https://script.google.com/macros/s/.../exec';

// After (environment variables)
export const MAIN_WEB_APP_URL = import.meta.env.VITE_MAIN_WEB_APP_URL;
export const CLIENT_WEB_APP_URL = import.meta.env.VITE_CLIENT_WEB_APP_URL;
```

For the legacy `js/cloud-sync.js` file, add `VITE_SALARY_WEB_APP_URL`:

```javascript
const WEB_APP_URLS = {
    main: import.meta.env.VITE_MAIN_WEB_APP_URL,
    client: import.meta.env.VITE_CLIENT_WEB_APP_URL,
    salary: import.meta.env.VITE_SALARY_WEB_APP_URL,
};
```

#### Step 3: Local Development with `.env.local`

Create a `.env.local` file in the project root (do **not** commit this file):

```bash
VITE_MAIN_WEB_APP_URL=https://script.google.com/macros/s/YOUR_MAIN_ID/exec
VITE_CLIENT_WEB_APP_URL=https://script.google.com/macros/s/YOUR_CLIENT_ID/exec
VITE_SALARY_WEB_APP_URL=https://script.google.com/macros/s/YOUR_SALARY_ID/exec
```

Run locally:

```bash
npm run dev
```

#### Step 4: Deploy with New Variables

After adding environment variables in the Vercel dashboard, trigger a new deployment:

```bash
# Using CLI
vercel --prod

# Or push a new commit for Git-integrated auto-deploy
git commit --allow-empty -m "Trigger redeploy with env vars"
git push
```

> **Note:** Environment variables are injected at **build time**, so you must re-deploy after changing them.

---

### Environment Variables (General)

For other backend services or API keys:

1. Go to project **Settings** → **Environment Variables**
2. Add variables (e.g., `VITE_API_KEY`)
3. Re-deploy to apply

> Remember: Vite exposes only variables prefixed with `VITE_` to the client.

---

## Troubleshooting

| Issue                                | Solution                                                            |
|--------------------------------------|---------------------------------------------------------------------|
| 404 on page refresh / direct URL     | Ensure `vercel.json` is committed and the rewrite rule is present   |
| Blank page after deploy              | Check browser console for asset path errors; verify `base: '/'`     |
| Build fails / hangs during `vite build` | Check if `@cloudflare/vite-plugin` is active. Vercel uses `vite.vercel.config.js` which excludes it. |
| Styles not loading                   | Check `tailwind.config.js` and `postcss.config.cjs` are in the repo |
| Old version showing after deploy     | Hard refresh (`Ctrl + F5`) or check Vercel's cache settings         |

---

## Quick Reference Commands

```bash
# Local build test
npm run build
npm run preview

# CLI deploy (preview)
vercel

# CLI deploy (production)
vercel --prod

# Pull environment variables
vercel env pull .env.local
```

---

## Summary

| Method               | Best For                          |
|----------------------|-----------------------------------|
| Git Integration      | Production, auto-deploy on push   |
| Vercel CLI           | Quick previews, manual control    |

Both methods use the same `vercel.json` configuration for seamless SPA routing and optimized asset delivery.

