$ErrorActionPreference = "Stop"

try {
    chcp 65001 > $null
} catch {}

Write-Host "JavaScript soz dizimi kontrol ediliyor..."
& node --check (Join-Path $PSScriptRoot "public\app.js")
if ($LASTEXITCODE -ne 0) {
    throw "JavaScript soz dizimi kontrolu basarisiz."
}

$required = @(
  "firebase.json",
  "firestore.rules",
  "public\index.html",
  "public\app.js",
  "public\styles.css",
  "public\manifest.webmanifest",
  "public\auth\action.html",
  "public\.well-known\assetlinks.json"
)

foreach ($item in $required) {
  $path = Join-Path $PSScriptRoot $item
  if (-not (Test-Path $path)) {
    throw "Eksik dosya: $item"
  }
}

$executables = Get-ChildItem `
    (Join-Path $PSScriptRoot "public") `
    -Recurse `
    -File |
  Where-Object {
    $_.Extension -in @(".apk", ".exe", ".msi")
  }

if ($executables) {
  throw "Firebase Spark planinda yasak dosya bulundu: $($executables.FullName -join ', ')"
}

$appContent = Get-Content `
    (Join-Path $PSScriptRoot "public\app.js") `
    -Raw

$requiredMarkers = @(
  "renderCalendarSectionV31",
  "savePastWorkoutLogV31",
  "openPastWorkoutNoteModalV31",
  "data-remove-calendar-target",
  "calendarExerciseRowsV31",
  "data-calendar-shift-v31"
)

foreach ($marker in $requiredMarkers) {
  if (-not $appContent.Contains($marker)) {
    throw "Takvim V31 isareti bulunamadi: $marker"
  }
}

Write-Host "Kontroller basarili." -ForegroundColor Green
