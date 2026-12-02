# Installs the Hue pre-commit hook in the git repository of the current folder.
# Git gives the hooks folder, so a core.hooksPath setting is respected.
# A pre-commit hook that is not the Hue hook is never replaced.
$hooks = git rev-parse --git-path hooks 2>$null
if ($LASTEXITCODE -ne 0 -or -not $hooks) {
    Write-Error "Run this script inside a git repository."
    exit 1
}
$hooksDir = [IO.Path]::GetFullPath([IO.Path]::Combine((Get-Location).Path, $hooks))
$dstHook = Join-Path $hooksDir "pre-commit"

if ((Test-Path $dstHook) -and -not (Select-String -Path $dstHook -Pattern '^# Git pre-commit hook for Hue Markdown' -Quiet)) {
    Write-Error "$dstHook already exists and is not the Hue hook. Merge the two hooks by hand."
    exit 1
}

New-Item -ItemType Directory -Path $hooksDir -Force | Out-Null
Copy-Item (Join-Path $PSScriptRoot "pre-commit") $dstHook -Force
Write-Host "✓ Installed Hue pre-commit hook to $dstHook" -ForegroundColor Green
