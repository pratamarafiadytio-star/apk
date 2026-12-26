$env:XDG_CONFIG_HOME=Join-Path $env:APPDATA 'NadiDaysheet'
$env:CLOUDFLARE_ACCOUNT_ID='09e4c23582ba19ba32f52f11946fed47'
$env:WRANGLER_HIDE_BANNER='true'
function Read-NadiManifest([int]$Build) {
    if ($Build -lt 1 -or $Build -gt 2100000000) { throw 'Nomor build tidak valid.' }
    $key=('{0:D10}' -f (2100000000-$Build))
    $file=Join-Path ([IO.Path]::GetTempPath()) ('nadi-'+[Guid]::NewGuid().ToString('N')+'.json')
    try {
        # PowerShell 5 turns native stderr into ErrorRecords. Only a missing key is a free slot.
        $ErrorActionPreference='Continue'
        $output=& npx.cmd --offline wrangler r2 object get "nadi-apks-daysheet/candidates/$key.json" --remote --file $file 2>&1
        $exitCode=$LASTEXITCODE
        $ErrorActionPreference='Stop'
        if ($exitCode -ne 0) {
            if (($output|Out-String) -match 'specified key does not exist|NoSuchKey') { return $null }
            throw "Tidak dapat membaca R2 untuk build $Build. Periksa login Wrangler NadiDaysheet."
        }
        $data=Get-Content -LiteralPath $file -Raw -Encoding utf8 | ConvertFrom-Json
        if ($data.build -ne $Build -or $data.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Manifest R2 tidak valid.' }
        return $data
    } finally {
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -Force }
    }
}
