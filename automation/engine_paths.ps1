# Resolve the Matchday Terminal Engine folder and its poller task.
# Dot-source this file; loading it performs no work and changes no scheduled jobs.

function Resolve-EngineRoot {
    [CmdletBinding()]
    param(
        [string]$Root = '',
        [string]$DesktopPath = (Join-Path $env:USERPROFILE 'Desktop')
    )

    if ($Root) {
        if (-not (Test-Path -LiteralPath $Root -PathType Container)) {
            throw "Matchday Terminal Engine folder does not exist: $Root"
        }
        return (Resolve-Path -LiteralPath $Root).Path
    }

    foreach ($name in @('MatchdayEngine')) {
        $candidate = Join-Path $DesktopPath $name
        if (Test-Path -LiteralPath $candidate -PathType Container) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    throw "Matchday Terminal Engine folder was not found on $DesktopPath. Pass its location explicitly."
}

function Resolve-EngineRefreshTask {
    [CmdletBinding()]
    param()

    $names = @(
        'Matchday Terminal Engine Personal Data Refresh'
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
