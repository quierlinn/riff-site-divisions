# Security policy

## Public vs private
- Public: all source code, `.env.example`, docs. The repo is public for GitHub Pages.
- Private: `Backend/.env`, database contents, SMTP credentials, admin token, lead personal data.
  These never enter git (see `.gitignore`); `tools/check-secrets.ps1` gates every commit.

## Rules
1. Secrets only via environment variables / server-side `.env`.
2. SMTP via app passwords; admin token is long and random; rotate on any suspicion of leakage.
3. TLS is mandatory: the frontend is served over HTTPS, so a plain-HTTP API would be blocked as mixed content.
4. Leads are personal data: minimal retention, access limited to the owner and the hoster's ops team.
5. Before every commit run: `powershell -ExecutionPolicy Bypass -File tools\check-secrets.ps1`
   and, after staging, the same script with `-Staged`. Commit only on `SAFE TO COMMIT`.

## Reporting
Found a leak or a vulnerability? Contact peetzzz.tim@gmail.com; rotate affected credentials first.
