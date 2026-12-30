# Resolve the Platform 26 engine folder and its poller task (the Sigma Lab and Bet
# Better names were retired on 2026-11-14).
# Dot-source this file; loading it performs no work and changes no scheduled jobs.

function Resolve-Platform26Root {
    [CmdletBinding()]
    param(
        [string]$Root = '',
        [string]$DesktopPath = (Join-Path $env:USERPROFILE 'Desktop')
    )

    if ($Root) {
        if (-not (Test-Path -LiteralPath $Root -PathType Container)) {
            throw "Platform 26 engine folder does not exist: $Root"
        }
        return (Resolve-Path -LiteralPath $Root).Path
    }

    foreach ($name in @('Platform26')) {
        $candidate = Join-Path $DesktopPath $name
        if (Test-Path -LiteralPath $candidate -PathType Container) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    throw "Platform 26 engine folder was not found on $DesktopPath. Pass its location explicitly."
}

function Resolve-Platform26RefreshTask {
    [CmdletBinding()]
    param()

    $names = @(
        'Platform 26 Personal Data Refresh'
    )
    if (Get-Command Get-ScheduledTask -ErrorAction SilentlyContinue) {
        foreach ($name in $names) {
            if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
                return $name
            }
        }
    }
    # Existing callers check for the task before pausing or enabling it.
    return $names[0]
}
