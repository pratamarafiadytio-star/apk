# Build the pushed commit in an isolated directory. Never modify the working tree.
param(
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{40}$')][string]$Commit,
    [switch]$WaitForPush,
    [switch]$VerifyOnly,
    [string]$LogFile
)
$ErrorActionPreference='Stop'
if ($LogFile) {
    $encoding=[Text.UTF8Encoding]::new($false)
    try {
        & "$PSScriptRoot/auto-r2.ps1" -Commit $Commit -WaitForPush:$WaitForPush -VerifyOnly:$VerifyOnly |
            ForEach-Object { [IO.File]::AppendAllText($LogFile,"$_`n",$encoding) }
    } catch {
        [IO.File]::AppendAllText($LogFile,"Gagal: $($_.Exception.Message)`n",$encoding)
        exit 1
    }
    return
}
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$env:GIT_TERMINAL_PROMPT='0'
$env:GCM_INTERACTIVE='never'
function Test-NadiPushed {
    $tracking=git rev-parse --verify --quiet refs/remotes/origin/main
    if ($LASTEXITCODE -ne 0 -or $tracking -ne $Commit) { return $false }
    $remote=git remote get-url --push origin
    if ($remote -notmatch '^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)pratamarafiadytio-star/apk(\.git)?/?$') { throw 'Origin Nadi tidak cocok.' }
    $head=git ls-remote --exit-code $remote refs/heads/main
    if ($LASTEXITCODE -ne 0) { throw 'Tidak dapat memeriksa main di GitHub.' }
    return ($head -split '\s+')[0] -eq $Commit
}
Write-Output "$(Get-Date -Format s) Nadi $Commit"
if ($WaitForPush) {
    $deadline=(Get-Date).AddMinutes(5)
    do {
        Start-Sleep -Seconds 2
        $tracking=git rev-parse --verify --quiet refs/remotes/origin/main
    } until ($tracking -eq $Commit -or (Get-Date) -gt $deadline)
    if ($tracking -ne $Commit) { throw 'Push belum terkonfirmasi. Tidak mengunggah APK.' }
}
$mutex=[Threading.Mutex]::new($false,'Local\NadiDaysheetCandidate')
$held=$false
$stage=$null
$base=Join-Path $root 'build/auto-r2'
try {
    try { $held=$mutex.WaitOne([TimeSpan]::FromMinutes(45)) }
    catch [Threading.AbandonedMutexException] { $held=$true }
    if (!$held) { throw 'Build sebelumnya masih berjalan.' }
    if (!$VerifyOnly -and !(Test-NadiPushed)) { throw 'Commit bukan lagi origin/main. Tidak mengunggah APK.' }
    $stage=Join-Path $base ('job-'+[Guid]::NewGuid().ToString('N'))
    $null=New-Item -Path $stage -ItemType Directory -Force
    $zip=Join-Path $stage 'source.zip'
    git archive --format=zip "--output=$zip" $Commit
    if ($LASTEXITCODE -ne 0) { throw 'Gagal mengambil isi commit.' }
    # Do not pass Git's hook/index context to Flutter's own SDK repository.
    $env:GIT_DIR=$null
    $env:GIT_WORK_TREE=$null
    $env:GIT_INDEX_FILE=$null
    $env:GIT_ALTERNATE_OBJECT_DIRECTORIES=$null
    & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $stage
    if ($LASTEXITCODE -ne 0) { throw 'Gagal mengekstrak commit.' }
    # Flutter generates these ignored wrapper files on a clean checkout.
    foreach ($file in 'gradlew','gradlew.bat','gradle/wrapper/gradle-wrapper.jar') {
        $src=Join-Path $root "mobile/android/$file"
        if (Test-Path -LiteralPath $src) {
            Copy-Item -LiteralPath $src -Destination (Join-Path $stage "mobile/android/$file")
        }
    }
    $env:NADI_SIGNING_DIR=Join-Path $root 'mobile/android'
    Set-Location -LiteralPath $stage
    $notes=Get-Content release/notes.json -Raw -Encoding utf8 | ConvertFrom-Json
    $pub=Get-Content mobile/pubspec.yaml -Raw -Encoding utf8
    $spec=[regex]::Match($pub,'(?m)^version: (\d+\.\d+\.\d+)\+(\d+)')
    if (!$spec.Success -or $spec.Groups[1].Value -ne $notes.version) { throw 'Versi sumber tidak cocok.' }
    $build=[int]$spec.Groups[2].Value
    $utf8=[Text.UTF8Encoding]::new($false)
    if (!$VerifyOnly) {
        $live=Invoke-RestMethod 'https://nadi.daysheet.id/api/version?channel=stable' -TimeoutSec 30
        if (!$live.build -or !$live.version) { throw 'Versi publik tidak tersedia.' }
        $build=[Math]::Max($build,([int]$live.build+1))
        $latest=[version]$live.version
        . "$PSScriptRoot/r2-manifest.ps1"
        if ((Read-NadiManifest $live.build).commit -eq $Commit) {
            Write-Output "Commit sudah dirilis pada build $($live.build)."
            return
        }
        while ($true) {
            $existing=Read-NadiManifest $build
            if (!$existing) { break }
            if ($existing.commit -eq $Commit) { Write-Output "Sudah di R2: build $build"; return }
            $latest=[version]$existing.version
            $build++
        }
        if ([version]$notes.version -le $latest) {
            $notes.version="$($latest.Major).$($latest.Minor).$($latest.Build+1)"
        }
        $pub=$pub.Replace($spec.Value,"version: $($notes.version)+$build")
        [IO.File]::WriteAllText("$stage/mobile/pubspec.yaml",$pub,$utf8)
        [IO.File]::WriteAllText("$stage/release/notes.json",($notes|ConvertTo-Json -Depth 5),$utf8)
        $bridge="$stage/app-ui/src/logic/90-native-bridge.js"
        $text=[IO.File]::ReadAllText($bridge) -replace "version:'\d+\.\d+\.\d+',build:\d+","version:'$($notes.version)',build:$build"
        [IO.File]::WriteAllText($bridge,$text,$utf8)
    }
    Write-Output "Nadi $($notes.version) build $build"
    & "$PSScriptRoot/candidate.ps1" -VerifyOnly -SourceCommit $Commit
    if ($VerifyOnly) { Write-Output 'Verifikasi lokal selesai tanpa upload.'; return }
    if (!(Test-NadiPushed)) { throw 'Ada push lebih baru. Kandidat lama dilewati.' }
    & "$PSScriptRoot/candidate.ps1" -SkipBuild -SourceCommit $Commit
    Write-Output "$(Get-Date -Format s) Siap ditarik dari R2."
} finally {
    Set-Location -LiteralPath $root
    if ($held) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
    if ($stage -and (Test-Path -LiteralPath $stage)) {
        $resolved=(Resolve-Path -LiteralPath $stage).Path
        if ((Split-Path $resolved -Parent) -eq [IO.Path]::GetFullPath($base) -and
            (Split-Path $resolved -Leaf) -match '^job-[a-f0-9]{32}$') {
            Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction Continue
        }
    }
}
