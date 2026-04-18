# Momentum Notes — Setup Guide

## What you need
- [Node.js](https://nodejs.org) (LTS version)
- A [Supabase](https://supabase.com) account (free)
- A [Vercel](https://vercel.com) account (free)
- A [GitHub](https://github.com) account

---

## Step 1 — Install dependencies

Open Terminal, go to this folder and run:

```bash
cd /Users/jeppekristoffersen/Claude/momentum-notes
npm install
```

---

## Step 2 — Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → **New project**
2. Give it a name (e.g. "momentum-notes"), set a database password, choose a region
3. Wait ~2 minutes for it to start

---

## Step 3 — Create the database tables

1. In Supabase → **SQL Editor** → **New query**
2. Copy and paste the contents of `supabase/schema.sql`
3. Click **Run**

---

## Step 4 — Get your Supabase credentials

1. In Supabase → **Project Settings** → **API**
2. Copy:
   - **Project URL** (looks like `https://xxxx.supabase.co`)
   - **anon / public key** (long JWT string)

---

## Step 5 — Set up environment variables

Create a file called `.env.local` in this folder:

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in your values:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## Step 6 — Enable Google Login (optional but recommended)

### In Google Cloud Console:
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. **APIs & Services** → **OAuth consent screen** → External → fill in app name + email
4. **APIs & Services** → **Credentials** → **Create OAuth client ID**
   - Application type: **Web application**
   - Authorized redirect URIs: add `https://your-project.supabase.co/auth/v1/callback`
5. Copy the **Client ID** and **Client Secret**

### In Supabase:
1. **Authentication** → **Providers** → **Google**
2. Toggle **Enable**, paste your Client ID and Client Secret
3. Save

---

## Step 7 — Test locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the login page.

---

## Step 8 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial Momentum Notes app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/momentum-notes.git
git push -u origin main
```

---

## Step 9 — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
4. Click **Deploy**

Vercel gives you a URL like `https://momentum-notes-xxx.vercel.app`.

---

## Step 10 — Update Google OAuth redirect URL for production

Once deployed, go back to Google Cloud Console → your OAuth client → add:

```
https://your-project.supabase.co/auth/v1/callback
```

(This is already the Supabase URL, so it works for both local and production automatically.)

---

## Done!

Your app is live. Every push to `main` on GitHub automatically redeploys to Vercel.
