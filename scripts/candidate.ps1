# Run from the checkout root with Flutter, Android SDK, Java 17 and GitHub CLI.
$ErrorActionPreference = 'Stop'
function Invoke-NadiStep {
    param([string] $Tool, [string[]] $Arguments)
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan $Tool" }
}
$release = Get-Content release/notes.json -Encoding utf8 -Raw | ConvertFrom-Json
$version = [regex]::Match((Get-Content mobile/pubspec.yaml -Raw),'(?m)^version: (\d+\.\d+\.\d+)\+(\d+)\s*$')
if (!$version.Success -or $version.Groups[1].Value -ne $release.version) { throw 'Periksa versi dan catatan rilis' }
if (!(Test-Path mobile/android/key.properties)) {throw 'Kunci rilis Nadi belum tersedia'}
$tag = 'v' + $release.version
$name = 'Nadi-' + $release.version + '-vc' + $version.Groups[2].Value + '.apk'
Invoke-NadiStep 'npm.cmd' @('test')
Push-Location mobile
try {
    $env:NADI_RELEASE_BUILD='1'
    Invoke-NadiStep 'flutter' @('test')
    Invoke-NadiStep 'flutter' @('build','apk','--release')
    Copy-Item build/app/outputs/flutter-apk/app-release.apk "build/$name"
} finally { Pop-Location }
if (git status --porcelain) { throw 'Commit dan push kode yang akan dirilis dahulu.' }
$repo='pratamarafiadytio-star/apk'
$sha=git rev-parse HEAD
Invoke-NadiStep 'gh' @('release','create',$tag,"mobile/build/$name",'--repo',$repo,'--target',$sha,'--title',"Nadi $tag",'--notes',($release.notes -join "`n"),'--prerelease')
Write-Output 'Pilih Rilis Nadi di https://sijagoexcel.daysheet.id/admin#nadi'
