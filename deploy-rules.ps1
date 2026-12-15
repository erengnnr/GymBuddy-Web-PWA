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

$rulesHost = "firebaserules.googleapis.com"

Write-Host "Firebase Rules DNS baglantisi kontrol ediliyor..." -ForegroundColor Cyan

try {
    $addresses = [System.Net.Dns]::GetHostAddresses($rulesHost)

    if ($null -eq $addresses -or $addresses.Count -eq 0) {
        throw "IP adresi donmedi."
    }
} catch {
    throw @"
$rulesHost alan adi DNS tarafindan cozumlenemiyor.

Bu hata firestore.rules dosyasindan veya deploy.ps1 kodundan kaynaklanmaz.
DNS/ag baglantisi duzelmeden Firestore Rules deploy edilemez.

Kontrol komutu:
nslookup firebaserules.googleapis.com
"@
}

Write-Host "Firestore Rules deploy ediliyor..." -ForegroundColor Cyan

& firebase.cmd deploy --only firestore:rules --project gymbuddy-83bed

if ($LASTEXITCODE -ne 0) {
    throw "Firestore Rules deploy basarisiz oldu."
}

Write-Host ""
Write-Host "Firestore Rules deploy tamamlandi." -ForegroundColor Green
