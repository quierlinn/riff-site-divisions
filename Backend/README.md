# RIFF backend (Java 17 / Spring Boot 3)

Own contact-form backend: validation, honeypot, per-IP rate limit, origin allowlist,
PostgreSQL/H2 persistence and SMTP notification. No third-party form services.

## Run in IntelliJ IDEA (Temurin 17)
1. Open this folder as a Maven project; set Project SDK to Eclipse Temurin 17.
2. Run `RiffApplication` (dev profile uses file-based H2 in `./data`).
3. Set env vars for mail in the Run Configuration:
   `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, optionally `RIFF_ADMIN_TOKEN`.
4. Smoke test:
   curl -i -X POST http://localhost:8080/api/leads -H "Content-Type: application/json" -H "Origin: http://localhost:3000" -d "{\"name\":\"Пётр\",\"email\":\"petr@example.com\",\"phone\":\"\",\"product\":\"Лестница\",\"message\":\"Тест\",\"website\":\"\"}"
5. Tests: `mvn test` (MockMvc + Mockito, H2 in-memory).

## API
- POST /api/leads → 201 {id,status}; 400 validation; 403 origin; 413 size; 429 rate limit
- GET /api/admin/leads with header X-Admin-Token → last 100 leads (503 if token unset)
- GET /api/health → {status:ok}

## Deploy (Docker + Caddy TLS)
GitHub Pages serves only static files, so run this service on a VPS:
1. cp .env.example .env and fill real values (SMTP app password, strong DB/admin secrets).
2. Point DNS A-record of API_DOMAIN to the VPS.
3. docker compose up -d --build — Caddy obtains TLS automatically.
4. Set the frontend API base (js/script.js, API_BASE constant) to https://API_DOMAIN.
   The Pages origin https://quierlinn.github.io is already in the CORS allowlist.

## Security notes
- Secrets only via env; never committed (.env is gitignored).
- Leads store a truncated SHA-256 of the IP, not the raw IP.
- Bodies capped at 8 KB; 5 requests / 10 min per IP; hidden honeypot field.
- Mail failures never lose a lead: it stays in DB with notified=false.
