# Backup and restore

Backup: `npm run backup` copies the local PGlite directory and `uploads/` into `backups/<timestamp>/` (stop the app first). With `DATABASE_URL`, use `pg_dump "$DATABASE_URL" > backup.sql`.
Restore: stop the app, copy `pglite/` back over `data/pglite`, copy `uploads/` back into `data/uploads/`, start the app.
Admin: set `ADMIN_EMAILS` and register, or promote a user in Admin > Users. Payment configuration: Admin > Settings. Revenue reports count only payments marked paid by an admin (or a verified webhook).
