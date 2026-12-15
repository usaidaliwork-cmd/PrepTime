# Launch checklist

Do these steps in order. They happen in your own accounts, so Claude cannot do them for you.

**Never paste a key, password or connection string into the chat.** Each step says where to put it.

## 1. GitHub: a private home for the code

1. Sign in at github.com, or create a free account.
2. Click **New repository** and fill it in:
   - **Name:** anything, e.g. `net-prep`.
   - **Visibility:** **Private**.
   - **Add README / .gitignore / license:** leave all three off.
3. Send Claude the repository address, e.g. `https://github.com/you/net-prep`. That address is not secret.

Claude then sends the code there. The first time, Windows opens a GitHub sign-in window; that sign-in is yours to do.

## 2. Vercel: put the site online

1. Go to vercel.com, choose **Sign up**, then **Continue with GitHub**. Pick the free **Hobby** plan.
2. Click **Add New → Project**. Choose the repository and click **Import**.
3. Open **Environment Variables** and add these four. Copy the values from your `.env.local`, straight into Vercel's form:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | as in `.env.local` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | as in `.env.local` |
   | `SUPABASE_SERVICE_ROLE_KEY` | as in `.env.local`. This one is secret. |
   | `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `false` |

   Do **not** add `NEXT_PUBLIC_SITE_URL`. The site uses Vercel's address automatically, and your own domain later.
4. Click **Deploy**. When it finishes, note the address, e.g. `https://net-prep.vercel.app`.

From now on, every change Claude commits and pushes goes live by itself in about two minutes.

The server runs in Mumbai, next to the database; `vercel.json` sets this.

## 3. Supabase Pro (you chose Pro plus the free nightly copy)

1. In Supabase, open your organization's **Billing** and upgrade to **Pro** ($25/month).
2. Keep the **spend cap** on, so you can never be charged more than the plan.

Pro gives:
- daily backups, kept 7 days;
- no pausing when the site is quiet;
- leaked-password protection.

## 4. Supabase: tell it the site's address and tighten sign-in

**Authentication → URL Configuration:**
- **Site URL:** `https://net-prep.vercel.app` (your address from step 2).
- **Redirect URLs:** add both of these:
  - `https://net-prep.vercel.app/**`
  - `http://localhost:3000/**` (keeps local testing working)

**Authentication → Sign In / Providers → Email:**
- Minimum password length: **8**.
- **Leaked password protection:** on (needs Pro).

**Authentication → Rate Limits:** leave the defaults.

## 5. Emails: sign-up and password-reset links

Supabase's built-in sender delivers **only to members of your Supabase team**, so students would never get their links. Until you own a domain, use a dedicated Gmail account:

1. Create a new Gmail account for the site, e.g. `netprep.noreply@gmail.com`.
2. Turn on **2-Step Verification** for it.
3. Under **App passwords**, create one named "Supabase". Google shows a 16-letter password once.
4. In Supabase, open **Authentication → Emails → SMTP Settings** and turn on custom SMTP:
   - **Host:** `smtp.gmail.com`
   - **Port:** `465`
   - **Username:** the Gmail address
   - **Password:** the app password. Type it into this field only.
   - **Sender name:** Preptime
   - **Sender email:** the Gmail address
5. Under **Authentication → Rate Limits**, set "emails per hour" to **100**. Gmail allows about 500 a day.

Later, when you buy a domain, switch to Resend's free plan (100 emails a day), which sends from your own address.

## 6. Sentry: error reports

1. Sign up at sentry.io (free **Developer** plan).
2. Create a project and choose **Next.js**.
3. Skip Sentry's setup wizard; the code is already set up.
4. Copy the **DSN**. It looks like `https://...@o123.ingest.sentry.io/456`.
5. In Vercel, open **Settings → Environment Variables** and add these:

   | Name | Where to find it |
   |---|---|
   | `NEXT_PUBLIC_SENTRY_DSN` | the DSN from step 4 |
   | `SENTRY_ORG` | your organization's short name, from the Sentry web address |
   | `SENTRY_PROJECT` | the project's short name |
   | `SENTRY_AUTH_TOKEN` | Sentry → Settings → **Auth Tokens** → create one. This one is secret. |

   The last three make error reports show the real code instead of minified code.
6. In Vercel, open **Deployments**, click **⋯** on the latest one, and choose **Redeploy**.

Reports contain the error and the page only. They never include names, emails, cookies or form contents.

## 7. Free nightly backup

1. In Supabase, click **Connect**, then copy the **Session pooler** connection string. Replace `[YOUR-PASSWORD]` with your database password. If you have forgotten it, reset it under **Database → Settings**.
2. In GitHub, open the repository's **Settings → Secrets and variables → Actions → New repository secret**:
   - **Name:** `SUPABASE_DB_URL`
   - **Value:** the connection string from step 1
3. Open **Actions → Nightly database backup → Run workflow**.
4. After a few minutes the run should be green and have an artifact. After that it runs every night by itself.

How to restore: `docs/backup-and-restore.md`.

## 8. Tell Claude the address

Claude then checks the live site:
- the security headers;
- every page;
- a full sign-up → test → result run, with a throwaway account;
- Lighthouse on a slow phone;
- that an error report reaches Sentry.

## Later

- **Your own domain:** done on 15 Dec 2026 with `preptime.pk`; the details are in `PROJECT.md`.
  1. ✅ In Vercel, opened **Settings → Domains → Add** and added `preptime.pk`. Vercel added `www.preptime.pk` as the main address.
  2. ✅ In PKNIC, created a nameserver set (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`) and assigned it to the domain.
  3. ✅ Updated the Supabase Site URL and Redirect URLs (step 4).
  4. ✅ Switched emails to Resend (step 5): Supabase SMTP now uses `smtp.resend.com`, port 465, username `resend`, sender `noreply@preptime.pk`.
  5. Renew the domain at PKNIC before **15 Dec 2028**.
- **Before taking payments:** Vercel's free Hobby plan is for non-commercial use, so move to Vercel Pro ($20/month).
