# RIFF — deployment guide for the hosting provider

Monorepo: static frontend (GitHub Pages) + Spring Boot 3 / Java 17 backend in `Backend/`.
The repository is PUBLIC by design (free GitHub Pages). **No secrets are stored in it.**

## Secret transfer rules
- Secrets are handed over out-of-band (password manager / encrypted channel), never via repo, chat logs or tickets.
- On the server they live only in `Backend/.env` (gitignored). Start from `Backend/.env.example`.
- Use an SMTP **app password**, not the mailbox account password.
- Rotate immediately if a value ever appears in a commit, log or screenshot.

## Environment contract (Backend/.env)
| Variable | Purpose |
|---|---|
| API_DOMAIN | public TLS domain of the API, e.g. api.example.ru |
| DB_USER / DB_PASSWORD | PostgreSQL credentials (strong, unique) |
| SMTP_HOST / SMTP_PORT | mail relay, e.g. smtp.yandex.ru : 465 |
| SMTP_USERNAME / SMTP_PASSWORD | mailbox + app password |
| RIFF_ADMIN_TOKEN | long random token for GET /api/admin/leads |

## Run
1. DNS: A-record of API_DOMAIN → server IP. Open ports 80/443.
2. `cd Backend && cp .env.example .env` and fill real values.
3. `docker compose up -d --build` (Caddy obtains TLS automatically; app waits for Postgres healthcheck).
4. Smoke: `curl https://API_DOMAIN/api/health` → `{"status":"ok"}`.
5. Lead smoke: POST /api/leads with JSON {name,email,phone,product,message,website:""} and header
   `Origin: https://quierlinn.github.io` → 201; sixth request within 10 min → 429.
6. Admin smoke: `curl -H "X-Admin-Token: <token>" https://API_DOMAIN/api/admin/leads`.

## Frontend switch (done by the repo owner, not the hoster)
- `js/script.js`: set `API_BASE` to `https://API_DOMAIN` and push → GitHub Pages redeploys.
- CORS allowlist lives in `Backend/src/main/resources/application-prod.yml`
  (`riff.cors.allowed-origins`); add the custom site domain here if one appears.
- Until the API is live, the Pages form shows an inline error with a mailto fallback — no lead is lost silently.

## Data & operations
- Leads contain personal data (name, email, phone, message). Restrict DB/admin access, keep backups of the
  `db-data` volume, agree a retention period with the owner.
- Logs must not contain message bodies; the app logs only lead ids and mail failures.
- Rollback: `docker compose down`, restore previous image/tag, `up -d`. H2 file DB is dev-only; prod uses Postgres.
