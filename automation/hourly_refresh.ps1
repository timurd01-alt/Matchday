# Hourly data refresh trigger (set up 2026-12-07).
#
# Since 2026-12-14 this dispatches publish-snapshot.yml, the live publisher
# (deploy.yml is disabled). That workflow checks CollegeFootballData /
# CollegeBasketballData for confirmed finals behind the quota gate, and runs on
# a 3-hour schedule; this fills the hours between. Any run that started in the
# last 45 minutes, or is still going, counts -- push runs fetch too.
#
# Runs from the "Matchday Hourly Refresh" scheduled task through
# conhost --headless, so no window appears. Log: automation\hourly_refresh.log
$ErrorActionPreference = 'Stop'
$repo = 'timurd01-alt/Matchday'
$log = Join-Path $PSScriptRoot 'hourly_refresh.log'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'

function Write-RefreshLog([string]$msg) {
    $line = '{0:u}  {1}' -f (Get-Date).ToUniversalTime(), $msg
    Add-Content -Path $log -Value $line -Encoding utf8
}

# The site check (uptime.yml, 2026-12-19) runs every hour too: GitHub's own
# schedule fires only a few times a day. It is cheap and independent of the
# refresh, so it is dispatched first and its failure never stops the refresh.
try {
    & $gh workflow run uptime.yml --repo $repo --ref main
    if ($LASTEXITCODE -ne 0) { throw "exit $LASTEXITCODE" }
} catch {
    Write-RefreshLog ("site check dispatch failed: " + $_.Exception.Message)
}

try {
    # Keep the log short.
    if ((Test-Path $log) -and (Get-Item $log).Length -gt 200KB) {
        Get-Content $log -Tail 500 | Set-Content $log -Encoding utf8
    }
    $json = & $gh run list --repo $repo --workflow publish-snapshot.yml --limit 20 --json event,createdAt,status
    if ($LASTEXITCODE -ne 0) { throw "gh run list failed ($LASTEXITCODE)" }
    $runs = $json | ConvertFrom-Json
    $cutoff = (Get-Date).ToUniversalTime().AddMinutes(-45)
    $recent = $runs | Where-Object {
        $_.status -ne 'completed' -or ([datetime]$_.createdAt).ToUniversalTime() -gt $cutoff
    } | Select-Object -First 1
    if ($recent) {
        Write-RefreshLog ("skip: {0} run from {1} ({2})" -f $recent.event, $recent.createdAt, $recent.status)
        exit 0
    }
    & $gh workflow run publish-snapshot.yml --repo $repo --ref main
    if ($LASTEXITCODE -ne 0) { throw "gh workflow run failed ($LASTEXITCODE)" }
    Write-RefreshLog 'started a refresh'
} catch {
    Write-RefreshLog ("error: " + $_.Exception.Message)
    exit 1
}
