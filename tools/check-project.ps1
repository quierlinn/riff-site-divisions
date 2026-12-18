$backendRoot = @('Backend','backend','riff-backend','..\Backend','..\riff-backend') |
    Where-Object { Test-Path (Join-Path $_ 'pom.xml') } | Select-Object -First 1

Write-Host "`n== ROOTS ==" -ForegroundColor Cyan
Write-Host "  site    : $((Get-Location).Path)"
if ($backendRoot) { Write-Host "  backend : $((Resolve-Path $backendRoot).Path)" -ForegroundColor Green }
else { Write-Host "  backend : NOT FOUND (no pom.xml near site)" -ForegroundColor Red }

$front = @(
  'index.html','works.html','.gitignore','.nojekyll','README.md',
  'css\style.css','css\works.css','css\fab.css',
  'js\script.js','js\fab.js','data\works.json','assets\icons\logo.png'
)
$backStatic = @(
  'pom.xml','Dockerfile','docker-compose.yml','Caddyfile','.env.example','.gitignore','README.md',
  'src\main\resources\application.yml','src\main\resources\application-prod.yml','src\test\resources\application-test.yml'
)
$javaNames = @(
  'RiffApplication','RiffProperties','AsyncConfig','WebConfig','SlidingWindowRateLimiter',
  'Lead','LeadRepository','LeadRequest','LeadResponse','LeadService','LeadController','LeadGuardFilter',
  'LeadMailer','AdminController','HealthController','ApiExceptionHandler','LeadApiIntegrationTest'
)

$missing = @(); $bad = @()

Write-Host "`n== FRONTEND FILES ==" -ForegroundColor Cyan
foreach ($p in $front) {
  if (Test-Path $p) { Write-Host "  OK       $p" -ForegroundColor Green }
  else { Write-Host "  MISSING  $p" -ForegroundColor Red; $missing += "site: $p" }
}

Write-Host "`n== BACKEND FILES ==" -ForegroundColor Cyan
if ($backendRoot) {
  $bAbs = (Resolve-Path $backendRoot).Path
  foreach ($p in $backStatic) {
    if (Test-Path (Join-Path $bAbs $p)) { Write-Host "  OK       $p" -ForegroundColor Green }
    else { Write-Host "  MISSING  $p" -ForegroundColor Red; $missing += "backend: $p" }
  }
  $found = @()
  foreach ($n in $javaNames) {
    $hit = Get-ChildItem -Path (Join-Path $bAbs 'src') -Recurse -Filter "$n.java" -File -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($hit) {
      $rel = $hit.FullName.Substring($bAbs.Length + 1)
      Write-Host "  OK       $rel" -ForegroundColor Green
      $found += $hit
    } else { Write-Host "  MISSING  class $n.java" -ForegroundColor Red; $missing += "backend: $n.java" }
  }
  Write-Host "`n== PACKAGE vs FOLDER ==" -ForegroundColor Cyan
  foreach ($f in $found) {
    $rel = $f.FullName.Substring($bAbs.Length + 1)
    $line = Get-Content $f.FullName -TotalCount 40 | Where-Object { $_ -match '^\s*package\s' } | Select-Object -First 1
    $pkg = if ($line) { ($line -replace '^\s*package\s+','' -replace ';.*','').Trim() } else { '' }
    $srcRoot = if ($rel -like 'src\main\java\*') { 'src\main\java' } elseif ($rel -like 'src\test\java\*') { 'src\test\java' } else { $null }
    if (-not $srcRoot) { Write-Host "  WARN     $rel lies outside src/{main,test}/java" -ForegroundColor Yellow; $bad += "layout: $rel"; continue }
    $expected = Join-Path $srcRoot ($pkg -replace '\.','\')
    $actual = Split-Path $rel -Parent
    if ($actual -eq $expected) { Write-Host "  OK       $pkg -> $actual" -ForegroundColor Green }
    else { Write-Host "  MISMATCH $rel : package '$pkg' expects folder '$expected'" -ForegroundColor Red; $bad += "package: $rel" }
  }
} else { $missing += 'backend: whole project (pom.xml not found)' }

Write-Host "`n== WIRES ==" -ForegroundColor Cyan
$wiring = @(
  @{F='index.html'; P='css/style.css'}, @{F='index.html'; P='css/fab.css'},
  @{F='index.html'; P='js/script.js'},  @{F='index.html'; P='js/fab.js'},
  @{F='works.html'; P='css/works.css'}, @{F='works.html'; P='js/fab.js'},
  @{F='js/script.js'; P='/api/leads'}
)
foreach ($w in $wiring) {
  if ((Test-Path $w.F) -and (Select-String -Path $w.F -Pattern $w.P -SimpleMatch -Quiet)) {
    Write-Host "  OK       $($w.F) -> $($w.P)" -ForegroundColor Green
  } else { Write-Host "  BROKEN   $($w.F) -> $($w.P)" -ForegroundColor Red; $bad += "wire: $($w.F) -> $($w.P)" }
}

Write-Host "`n== STALE COPIES ==" -ForegroundColor Cyan
$stale = @('style.css','script.js','works.css','fab.css','assets\logo.png') | Where-Object { Test-Path $_ }
if ($stale) { $stale | ForEach-Object { Write-Host "  REMOVE   $_" -ForegroundColor Yellow; $bad += "stale: $_" } }
else { Write-Host "  OK       no old duplicates" -ForegroundColor Green }

Write-Host "`n== SECRETS ==" -ForegroundColor Cyan
if ($backendRoot -and (Test-Path (Join-Path $backendRoot '.env'))) {
  git check-ignore -q (Join-Path $backendRoot '.env') 2>$null
  if ($LASTEXITCODE -eq 0) { Write-Host "  OK       .env present but gitignored" -ForegroundColor Green }
  else { Write-Host "  DANGER   .env NOT gitignored" -ForegroundColor Red; $bad += '.env not ignored' }
} else { Write-Host "  OK       no .env in repo" -ForegroundColor Green }

Write-Host "`n== SUMMARY ==" -ForegroundColor Cyan
if ($missing.Count -or $bad.Count) {
  Write-Host "  NOT READY: $($missing.Count) missing, $($bad.Count) other issue(s)" -ForegroundColor Red
  ($missing + $bad) | ForEach-Object { Write-Host "   - $_" -ForegroundColor Red }
  exit 1
}
Write-Host "  READY: frontend + backend in place, packages consistent, wires OK" -ForegroundColor Green
exit 0
