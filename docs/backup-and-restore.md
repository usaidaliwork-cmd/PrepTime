# Backups and restoring

There are two kinds of backup.

| | Free nightly copy (GitHub) | Supabase Pro daily backup |
|---|---|---|
| When | Every night at 02:00 Pakistan time | Every day, automatic |
| Kept for | 30 days | 7 days |
| Where | Your private GitHub repository → **Actions** → a run → **Artifacts** | Supabase → **Database** → **Backups** |
| Restore | By hand, below | One click in Supabase |

Use the Supabase backup first. It is quickest. Use a GitHub copy when you need an older backup, or one outside Supabase.

## Check that the nightly copy works

- GitHub emails you if a run fails. The job fails if the copy is missing the login accounts or the main tables.
- About once a month:
  1. Open GitHub → **Actions** → "Nightly database backup".
  2. Check that the last run is green and has an artifact of a few MB.

## Restore a GitHub copy into a new Supabase project

This builds a separate copy. It does not overwrite the live site.

1. Download the artifact from the run you want and unzip it. You get `roles.sql.gz`, `schema.sql.gz` and `data.sql.gz`; unzip each one to get its `.sql` file.
2. Create a new Supabase project in the Mumbai region.
3. In the new project, open **Connect**, copy the **Session pooler** connection string, and fill in the database password. Do not paste it into a chat.
4. Install the PostgreSQL 17 tools (`psql`).
5. Run this in the folder with the three `.sql` files. Replace `CONNECTION_STRING` with the string from step 3:

```
psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command "SET session_replication_role = replica" --file data.sql --dbname "CONNECTION_STRING"
```

6. Point the site at the new project:
   1. Put its URL and keys into Vercel → Settings → Environment Variables.
   2. Redeploy.
   3. Set the Auth URL settings as in `docs/launch-checklist.md` step 4.
   4. Turn on the expiry job again: run `npx supabase db push` linked to the new project, or run migration `20261213000011_expire_job.sql` in its SQL editor.
