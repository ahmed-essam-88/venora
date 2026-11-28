# Backup and restore

Backup: `npm run backup` writes `backups/<timestamp>/venora.db` (consistent snapshot via `VACUUM INTO`) and a copy of `uploads/`.
Restore: stop the app, copy `venora.db` over `data/venora.db` (delete `data/venora.db-wal` and `-shm`), copy `uploads/` back into `data/uploads/`, start the app.
Admin: set `ADMIN_EMAILS` and register, or promote a user in Admin > Users. Payment configuration: Admin > Settings. Revenue reports count only payments marked paid by an admin (or a verified webhook).
