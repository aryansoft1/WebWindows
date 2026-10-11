param(
    [string]$SimeRoot,
    [string]$NcnnRoot
)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$buildRoot = Join-Path $projectRoot 'build'
$legacyDeps = Join-Path $buildRoot 'SimeApp\require'
$pinned = @{
    Sime = 'a77d96bac9e1a1f97fbffd474dfcf389577d1422'
    Ncnn = 'e54f7b1f88434e1d844ea0551b880a1cfb079ce1'
}

function Resolve-PinnedCheckout([string]$name, [string]$requestedPath, [string]$url) {
    $path = $requestedPath
    if (-not $path) {
        $legacy = Join-Path $legacyDeps $name
        $preferred = Join-Path $buildRoot "ime-deps\$name"
        if (Test-Path -LiteralPath (Join-Path $legacy '.git')) { $path = $legacy }
        else { $path = $preferred }
    }
    if (-not (Test-Path -LiteralPath $path)) {
        New-Item -ItemType Directory -Path (Split-Path -Parent $path) -Force | Out-Null
        & git clone --no-checkout --filter=blob:none $url $path
        if ($LASTEXITCODE -ne 0) { throw "Could not clone pinned $name source." }
        & git -C $path fetch --depth=1 origin $pinned[$name]
        if ($LASTEXITCODE -ne 0) { throw "Could not fetch pinned $name revision." }
        & git -C $path checkout --detach FETCH_HEAD
        if ($LASTEXITCODE -ne 0) { throw "Could not check out pinned $name revision." }
    }
    $actual = (& git -C $path rev-parse HEAD).Trim()
    if ($LASTEXITCODE -ne 0 -or $actual -ne $pinned[$name]) {
        throw "$name source must be pinned to $($pinned[$name]); found $actual."
    }
    return (Resolve-Path -LiteralPath $path).Path
}

$SimeRoot = Resolve-PinnedCheckout 'Sime' $SimeRoot 'https://github.com/Ismantic/Sime.git'
$NcnnRoot = Resolve-PinnedCheckout 'ncnn' $NcnnRoot 'https://github.com/Tencent/ncnn.git'
$modelSource = Join-Path $SimeRoot 'save'
$manifest = Join-Path $modelSource 'MANIFEST.sha256'
$assetNames = @(
    'sime.dict', 'sime.cnt', 'gru.embedding.i8',
    'gru.pinyin.ncnn.param', 'gru.pinyin.ncnn.bin',
    'gru.t9.ncnn.param', 'gru.t9.ncnn.bin'
)
$expectedHashes = @{}
foreach ($line in Get-Content -LiteralPath $manifest) {
    if ($line -match '^([0-9a-f]{64})\s+(.+)$') { $expectedHashes[$Matches[2].Trim()] = $Matches[1] }
}

$assetRoot = Join-Path $buildRoot 'ime-assets'
$modelTarget = Join-Path $assetRoot 'ime'
$licenseTarget = Join-Path $assetRoot 'licenses'
New-Item -ItemType Directory -Path $modelTarget, $licenseTarget -Force | Out-Null
foreach ($name in $assetNames) {
    $source = Join-Path $modelSource $name
    $expected = $expectedHashes[$name]
    $actual = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($name.EndsWith('.param')) {
        # Git may normalize these text-only ncnn descriptors to CRLF on Windows.
        $text = [IO.File]::ReadAllText($source).Replace("`r`n", "`n")
        $bytes = [Text.UTF8Encoding]::new($false).GetBytes($text)
        $sha = [Security.Cryptography.SHA256]::Create()
        try { $actual = [BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant() }
        finally { $sha.Dispose() }
    }
    if (-not $expected -or $actual -ne $expected) {
        throw "Sime runtime asset failed checksum verification: $name"
    }
    Copy-Item -LiteralPath $source -Destination (Join-Path $modelTarget $name) -Force
}
Copy-Item -LiteralPath (Join-Path $SimeRoot 'LICENSE') -Destination (Join-Path $licenseTarget 'Sime-LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $NcnnRoot 'LICENSE.txt') -Destination (Join-Path $licenseTarget 'ncnn-LICENSE.txt') -Force
Write-Output "Sime=$SimeRoot"
Write-Output "ncnn=$NcnnRoot"
Write-Output "Offline pinyin assets staged and checksummed: $($assetNames.Count) files"
