param([switch]$SkipBuild, [switch]$VerifyOnly, [ValidatePattern('^[0-9a-f]{40}$')][string]$SourceCommit)
$ErrorActionPreference='Stop'
function Invoke-NadiStep {
    param([string] $Tool, [string[]] $Arguments)
    # Flutter emits progress and warnings on stderr. Only its exit code signals failure.
    if ($Tool -eq 'flutter' -or $Tool -eq 'npm.cmd' -or $Tool -eq 'npx.cmd') {
        $null=Get-Command $Tool -ErrorAction Stop
        $ErrorActionPreference='Continue'
        & $Tool @Arguments 2>&1 | ForEach-Object { $_.ToString() }
        $ErrorActionPreference='Stop'
    } else {
        & $Tool @Arguments
    }
    if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan $Tool" }
}
$release=Get-Content release/notes.json -Encoding utf8 -Raw | ConvertFrom-Json
$version=[regex]::Match((Get-Content mobile/pubspec.yaml -Raw),'(?m)^version: (\d+\.\d+\.\d+)\+(\d+)\s*$')
if (!$version.Success -or $version.Groups[1].Value -ne $release.version) { throw 'Periksa versi dan catatan rilis' }
if (!$release.notes -or $release.notes.Count -gt 20 -or ($release.notes | Where-Object { $_ -isnot [string] -or $_.Length -gt 300 })) { throw 'Catatan rilis tidak valid' }
$build=[int]$version.Groups[2].Value
$name='Nadi-'+$release.version+'-vc'+$build
if (!$SkipBuild) {
    Invoke-NadiStep 'npm.cmd' @('test')
    Push-Location mobile
    try {
        $env:NADI_RELEASE_BUILD='1'
        Invoke-NadiStep 'flutter' @('test')
        Invoke-NadiStep 'flutter' @('build','apk','--release','--no-pub')
        Copy-Item build/app/outputs/flutter-apk/app-release.apk "build/$name.apk"
        Invoke-NadiStep 'flutter' @('build','apk','--release','--no-pub','--split-per-abi')
    } finally { Pop-Location }
}
$tools=Join-Path $env:ANDROID_HOME 'build-tools/36.0.0'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$uiHash=(Get-FileHash -LiteralPath mobile/assets/index.html).Hash
$items=[ordered]@{}
$manifest=[ordered]@{version=$release.version;build=$build;changelog=$release.notes;variants=[ordered]@{}}
if ($SourceCommit) { $manifest.commit=$SourceCommit }
foreach ($abi in 'universal','arm64-v8a','armeabi-v7a','x86_64') {
    $file=if ($abi -eq 'universal') {Get-Item "mobile/build/$name.apk"} else {Get-Item "mobile/build/app/outputs/flutter-apk/app-$abi-release.apk"}
    $archive=[IO.Compression.ZipFile]::OpenRead($file.FullName)
    try {
        $stream=$archive.GetEntry('assets/flutter_assets/assets/index.html').Open()
        try {
            if ((Get-FileHash -InputStream $stream).Hash -ne $uiHash) {
                throw "Aset antarmuka $abi berbeda. Bangun ulang sebelum mengunggah."
            }
        } finally { $stream.Dispose() }
    } finally { $archive.Dispose() }
    $cert=Invoke-NadiStep "$tools/apksigner.bat" @('verify','--print-certs',$file.FullName)
    if ($cert -notcontains 'Signer #1 certificate SHA-256 digest: c6e15b955b132af434dcb93ac80e0134ec691c7eb6d56e22e69c5fce8abaf088') {throw 'Sertifikat Nadi salah'}
    $info=Invoke-NadiStep "$tools/aapt.exe" @('dump','badging',$file.FullName)
    $arch=$info | Where-Object { $_ -like 'native-code:*' }
    Write-Output "$abi $($file.Length) $($info[0]) $arch"
    if (!$info[0].StartsWith("package: name='id.daysheet.nadi' versionCode='$build' versionName='$($release.version)'")) {throw 'Versi APK salah'}
    if ($abi -ne 'universal' -and $arch.Trim() -ne "native-code: '$abi'") {throw 'ABI salah'}
    if ($abi -eq 'universal' -and ($arch -notmatch 'arm64-v8a' -or $arch -notmatch 'armeabi-v7a' -or $arch -notmatch 'x86_64')) {throw 'APK universal tidak lengkap'}
    $hash=(Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant()
    if ($abi -ne 'universal') {
        $saved=Join-Path (Get-Location) "mobile/build/$name-$abi.apk"
        Copy-Item -LiteralPath $file.FullName -Destination $saved
        if ((Get-FileHash -LiteralPath $saved).Hash -ne $hash) {throw 'Salinan APK tidak cocok'}
        $items[$hash]=$saved
    } else {$items[$hash]=$file.FullName}
    if ($abi -eq 'universal') {$manifest.sha256=$hash; $manifest.size_bytes=$file.Length}
    else {$manifest.variants[$abi]=@{sha256=$hash;size_bytes=$file.Length}}
}
$path=Join-Path (Get-Location) "mobile/build/$name.json"
[IO.File]::WriteAllText($path,($manifest | ConvertTo-Json -Depth 6),[Text.UTF8Encoding]::new($false))
if (!$VerifyOnly) {
    . "$PSScriptRoot/r2-manifest.ps1"
    if (Read-NadiManifest $build) { throw "Build $build sudah ada di R2." }
    foreach ($hash in $items.Keys) {
        Invoke-NadiStep 'npx.cmd' @('--offline','wrangler','r2','object','put',"nadi-apks-daysheet/apk/$hash.apk",'--file',$items[$hash],'--content-type','application/vnd.android.package-archive','--remote')
    }
    if (Read-NadiManifest $build) { throw "Build $build sudah terisi. Ulangi dengan nomor baru." }
    $key=('{0:D10}' -f (2100000000-$build))
    Invoke-NadiStep 'npx.cmd' @('--offline','wrangler','r2','object','put',"nadi-apks-daysheet/candidates/$key.json",'--file',$path,'--content-type','application/json','--remote')
    $confirmed=Read-NadiManifest $build
    if ($confirmed.sha256 -ne $manifest.sha256 -or $confirmed.commit -ne $manifest.commit) { throw 'Manifest R2 berbeda dari kandidat lokal.' }
    foreach ($abi in $manifest.variants.Keys) {
        if ($confirmed.variants.$abi.sha256 -ne $manifest.variants[$abi].sha256) { throw "Manifest R2 $abi berbeda." }
    }
    Write-Output 'Pilih Rilis Nadi di https://sijagoexcel.daysheet.id/admin#nadi'
}
