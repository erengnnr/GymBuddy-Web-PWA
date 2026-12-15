$ErrorActionPreference = "Stop"

$hostingScript = Join-Path $PSScriptRoot "deploy.ps1"
$rulesScript = Join-Path $PSScriptRoot "deploy-rules.ps1"

& powershell.exe -ExecutionPolicy Bypass -File $hostingScript

if ($LASTEXITCODE -ne 0) {
    throw "Hosting deploy basarisiz oldugu icin islem durduruldu."
}

& powershell.exe -ExecutionPolicy Bypass -File $rulesScript

if ($LASTEXITCODE -ne 0) {
    throw "Rules deploy basarisiz oldu."
}
