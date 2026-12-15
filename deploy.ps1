$ErrorActionPreference = "Stop"

try {
    chcp 65001 > $null
} catch {
    # Kod sayfasi degistirilemezse deploy devam eder.
}

$firebaseCommand = Get-Command firebase.cmd -ErrorAction SilentlyContinue

if ($null -eq $firebaseCommand) {
    throw "firebase.cmd bulunamadi. Firebase CLI kurulumunu veya PATH ayarini kontrol et."
}

Write-Host "GymBuddy Hosting deploy ediliyor..." -ForegroundColor Cyan

& firebase.cmd deploy --only hosting --project gymbuddy-83bed

if ($LASTEXITCODE -ne 0) {
    throw "Firebase Hosting deploy basarisiz oldu."
}

Write-Host ""
Write-Host "Hosting deploy tamamlandi." -ForegroundColor Green
Write-Host "https://gymbuddy-83bed.web.app/" -ForegroundColor Green
