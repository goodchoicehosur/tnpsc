# Deploying TNPSC Exam Platform to GitHub & Vercel

## 1. Push to GitHub (from inside `tnpsc-app`)

```bash
cd tnpsc-app
git add .
git commit -m "Add Vercel Python API, Auth, Admin Dashboard, and PDF Importer"
git push origin main
```

## 2. Vercel Project Settings

1. In [Vercel Dashboard](https://vercel.com) → **Settings → General**:
   - **Root Directory**: leave blank (`./`)
   - **Framework Preset**: `Vite` (or default auto-detected)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Go to **Deployments → Redeploy** (uncheck **Use existing Build Cache**).

## 3. Connect Persistent Postgres Database (Recommended)

Without a database attached, Vercel Serverless Functions use temporary `/tmp` SQLite storage that resets across deployments/cold starts.

To persist users, student exam history, and uploaded PDFs permanently:
1. In your Vercel Project → **Storage → Create Database** → choose **Neon (Serverless Postgres)** or **Supabase** (free tier).
2. Connect it to your project so `POSTGRES_URL` or `DATABASE_URL` is set in **Settings → Environment Variables**.
3. Click **Deployments → Redeploy**. All tables and default accounts (`admin` / `admin123`, `student1` / `student123`) are auto-created on first request.
