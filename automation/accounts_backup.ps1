# Daily backup of the community accounts database (set up 2026-12-19).
#
# Runs scripts/backup_accounts_db.py from the "Matchday Accounts Backup"
# scheduled task through conhost --headless, so no window appears. Backups go
# to Desktop\TRDLab\data\accounts-backups. Needs DATABASE_URL in
# config_keys.py. Log: automation\logs\accounts_backup.log
$repo = Split-Path $PSScriptRoot -Parent
$log = Join-Path $PSScriptRoot 'logs\accounts_backup.log'
$py = 'C:\Users\Timur Dunaer\AppData\Local\Programs\Python\Python312\python.exe'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
if ((Test-Path $log) -and (Get-Item $log).Length -gt 200KB) {
    Get-Content $log -Tail 300 | Set-Content $log -Encoding utf8
}
Set-Location $repo
$out = & $py scripts\backup_accounts_db.py 2>&1 | ForEach-Object { "$_" } | Out-String
$code = $LASTEXITCODE
Add-Content -Path $log -Encoding utf8 -Value ('{0:u}  exit {1}  {2}' -f (Get-Date).ToUniversalTime(), $code, $out.Trim())
exit $code
