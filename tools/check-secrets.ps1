param([switch]$Staged)
$ErrorActionPreference = 'Stop'
$repo = git rev-parse --show-toplevel 2>$null
if (-not $repo) { Write-Host 'Not a git repository' -ForegroundColor Red; exit 1 }
Set-Location $repo

$forbidden = @(
  '(^|/)\.env$', '(^|/)\.env\.(?!example$)',
  '\.mv\.db$', '\.trace\.db$',
  '(^|/)Backend/data/', '(^|/)target/', '(^|/)\.idea/', '(^|/)tempImg/',
  '\.log$', '\.pem$', '\.key$', '\.p12$', '\.jks$', '(^|/)id_rsa'
)
function Test-Forbidden([string]$p) { foreach ($r in $forbidden) { if ($p -match $r) { return $true } } return $false }

$tracked     = @(git ls-files)
$untracked   = @(git ls-files --others --exclude-standard)
$stagedFiles = @(git diff --cached --name-only)
$issues = @()

Write-Host "`n== TRACKED FORBIDDEN PATHS ==" -ForegroundColor Cyan
$hit = $tracked | Where-Object { Test-Forbidden $_ }
if ($hit) { $hit | ForEach-Object { Write-Host "  REMOVE   $_" -ForegroundColor Red; $issues += "tracked: $_  ->  git rm --cached `"$_`"" } }
else { Write-Host '  OK       none tracked' -ForegroundColor Green }

Write-Host "`n== WOULD BE ADDED BY git add -A ==" -ForegroundColor Cyan
$hit2 = $untracked | Where-Object { Test-Forbidden $_ }
if ($hit2) { $hit2 | ForEach-Object { Write-Host "  LEAK     $_" -ForegroundColor Red; $issues += "untracked not ignored: $_" } }
else { Write-Host '  OK       nothing forbidden would be added' -ForegroundColor Green }

Write-Host "`n== IGNORE COVERAGE ==" -ForegroundColor Cyan
foreach ($probe in @('Backend/.env','Backend/.env.local','Backend/data/leads.mv.db','tempImg/a.jpg','.idea/workspace.xml','Backend/target/app.jar')) {
  git check-ignore -q $probe 2>$null
  if ($LASTEXITCODE -eq 0) { Write-Host "  OK       ignored: $probe" -ForegroundColor Green }
  else { Write-Host "  GAP      NOT ignored: $probe" -ForegroundColor Red; $issues += "ignore gap: $probe" }
}

Write-Host "`n== SECRET CONTENT SCAN ==" -ForegroundColor Cyan
$secretPatterns = @(
  '(?i)(password|passwd|secret|token|api[_-]?key)\s*[:=]\s*["'']?[A-Za-z0-9/+_\-]{8,}',
  '-----BEGIN [A-Z ]*PRIVATE KEY-----',
  '(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})',
  'jdbc:[a-z]+://[^/\s]+:[^@\s]+@'
)
$allow = '(?i)(change-me|your-|example|\$\{|placeholder|test-admin-token)'
$textExt = @('.ps1','.java','.yml','.yaml','.properties','.js','.json','.md','.xml','.html','.css','.txt','.sh','.example','.env')
$candidates = ($tracked + $untracked) | Sort-Object -Unique | Where-Object {
  (Test-Path -LiteralPath $_) -and -not (Test-Forbidden $_) -and
  ($_ -notmatch 'tools[\\/]check-secrets\.ps1') -and
  ($textExt -contains [IO.Path]::GetExtension($_).ToLower() -or $_ -match 'Dockerfile|Caddyfile') -and
  ((Get-Item -LiteralPath $_).Length -lt 200KB)
}
if ($Staged) { $candidates = $stagedFiles | Where-Object { Test-Path -LiteralPath $_ } }
$found = 0
foreach ($f in $candidates) {
  $lines = @(Get-Content -LiteralPath $f)
  for ($i = 0; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    if ($line -match $allow) { continue }
    foreach ($p in $secretPatterns) {
      if ($line -match $p) {
        Write-Host ("  SECRET?  {0}:{1}: {2}" -f $f, ($i+1), $line.Trim()) -ForegroundColor Red
        $issues += "possible secret: ${f}:$($i+1)"
        $found++
        break
      }
    }
  }
}
if (-not $found) { Write-Host '  OK       no secret-like values in scan scope' -ForegroundColor Green }

Write-Host "`n== HISTORY ==" -ForegroundColor Cyan
$hist = @(git log --all --pretty=format: --name-only 2>$null | Where-Object { $_ } | Sort-Object -Unique)
$histHit = $hist | Where-Object { Test-Forbidden $_ }
if ($histHit) { $histHit | ForEach-Object { Write-Host "  HISTORY  $_" -ForegroundColor Red; $issues += "history contains: $_ (rotate secrets, consider git filter-repo)" } }
else { Write-Host '  OK       no forbidden paths in history' -ForegroundColor Green }

Write-Host "`n== SUMMARY ==" -ForegroundColor Cyan
if ($issues.Count) {
  Write-Host "  STOP: $($issues.Count) issue(s) — do NOT commit/push" -ForegroundColor Red
  $issues | ForEach-Object { Write-Host "   - $_" -ForegroundColor Red }
  exit 1
}
Write-Host '  SAFE TO COMMIT: no secrets, no forbidden paths, history clean' -ForegroundColor Green
exit 0
