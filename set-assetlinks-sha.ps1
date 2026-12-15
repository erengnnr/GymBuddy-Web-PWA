$ErrorActionPreference = "Stop"

$assetLinks = Join-Path $PSScriptRoot "public\.well-known\assetlinks.json"

if (-not (Test-Path $assetLinks)) {
    throw "assetlinks.json bulunamadi: $assetLinks"
}

$sha = Read-Host "Android signingReport icindeki SHA-256 degerini yapistir"
$sha = $sha.Trim().ToUpper()

if ($sha -notmatch "^([0-9A-F]{2}:){31}[0-9A-F]{2}$") {
    throw "SHA-256 bicimi gecersiz. Ornek: AA:BB:CC:... toplam 32 byte."
}

$content = Get-Content $assetLinks -Raw
$content = $content.Replace(
    "RELEASE_SHA256_SERTIFIKA_PARMAK_IZINI_BURAYA_YAZ",
    $sha
)

Set-Content `
    -Path $assetLinks `
    -Value $content `
    -Encoding UTF8

Write-Host "assetlinks.json SHA-256 degeri guncellendi." -ForegroundColor Green
Write-Host "Simdi .\deploy.ps1 calistirabilirsin."
