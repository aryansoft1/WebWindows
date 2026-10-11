param(
    [string]$SdkPath = $env:ANDROID_HOME,
    [string]$JavaPath = $env:JAVA_HOME,
    [string]$BuildToolsVersion = '36.0.0',
    [string]$GradleCache = (Join-Path $env:USERPROFILE '.gradle'),
    [string]$DebugKeystore = (Join-Path $env:USERPROFILE '.android\debug.keystore'),
    [string]$NdkPath,
    [string]$CMakePath,
    [string]$SimeRoot,
    [string]$NcnnRoot,
    [switch]$SkipNativeBuild
)
$ErrorActionPreference = 'Stop'
if (-not $SdkPath -or -not $JavaPath) { throw 'Set ANDROID_HOME/JAVA_HOME or pass -SdkPath and -JavaPath.' }
$wwProject = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$wwTools = Join-Path $SdkPath "build-tools\$BuildToolsVersion"
$wwPlatform = Join-Path $SdkPath 'platforms\android-35\android.jar'
$wwJavac = Join-Path $JavaPath 'bin\javac.exe'
$wwJava = Join-Path $JavaPath 'bin\java.exe'
$wwJunit = Get-ChildItem -Path (Join-Path $GradleCache 'wrapper\dists\gradle-8.11.1-*\*\gradle-8.11.1\lib\junit-4.13.2.jar') -File | Select-Object -First 1 -ExpandProperty FullName
$wwHamcrest = Get-ChildItem -Path (Join-Path $GradleCache 'wrapper\dists\gradle-8.11.1-*\*\gradle-8.11.1\lib\hamcrest-core-1.3.jar') -File | Select-Object -First 1 -ExpandProperty FullName
foreach ($required in @($wwJavac, $wwJava, $wwPlatform, $wwJunit, $wwHamcrest, $DebugKeystore,
        (Join-Path $wwTools 'aapt2.exe'), (Join-Path $wwTools 'd8.bat'), (Join-Path $wwTools 'zipalign.exe'), (Join-Path $wwTools 'apksigner.bat'))) {
    if (-not $required -or -not (Test-Path -LiteralPath $required)) { throw "Missing local build dependency: $required" }
}
$wwBuild = Join-Path $wwProject 'build\offline'
if (Test-Path -LiteralPath $wwBuild) {
    $wwResolvedBuild = (Resolve-Path -LiteralPath $wwBuild).Path
    if ($wwResolvedBuild -ne (Join-Path $wwProject 'build\offline')) { throw 'Build directory must stay inside this project.' }
    Remove-Item -LiteralPath $wwResolvedBuild -Recurse -Force
}
$wwClasses = Join-Path $wwBuild 'classes'
$wwTestClasses = Join-Path $wwBuild 'test-classes'
$wwDex = Join-Path $wwBuild 'dex'
$wwApkDir = Join-Path $wwProject 'app\build\outputs\apk\debug'
New-Item -ItemType Directory -Path $wwClasses, $wwTestClasses, $wwDex, $wwApkDir -Force | Out-Null

function Assert-Tool([string]$Stage) {
    if ($LASTEXITCODE -ne 0) { throw "$Stage failed (exit $LASTEXITCODE)." }
}

$wwPrepareArgs = @()
if ($SimeRoot) { $wwPrepareArgs += @('-SimeRoot', $SimeRoot) }
if ($NcnnRoot) { $wwPrepareArgs += @('-NcnnRoot', $NcnnRoot) }
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'prepare-ime.ps1') @wwPrepareArgs
Assert-Tool 'IME models/dependency preparation'

# Android source compilation catches API/signature errors; JVM tests execute only platform-independent core.
$wwSources = @(Get-ChildItem -LiteralPath (Join-Path $wwProject 'app\src\main\java') -Filter '*.java' -Recurse -File | Select-Object -ExpandProperty FullName)
& $wwJavac --release 17 -encoding UTF-8 -classpath $wwPlatform -d $wwClasses @wwSources
Assert-Tool 'Android Java compilation'
$wwTests = @(Get-ChildItem -LiteralPath (Join-Path $wwProject 'app\src\test\java') -Filter '*.java' -Recurse -File | Select-Object -ExpandProperty FullName)
$wwTestClasspath = "$wwClasses;$wwJunit;$wwHamcrest"
& $wwJavac --release 17 -encoding UTF-8 -classpath $wwTestClasspath -d $wwTestClasses @wwTests
Assert-Tool 'Test compilation'
& $wwJava -classpath "$wwTestClasses;$wwTestClasspath" org.junit.runner.JUnitCore hk.y0.webwindows.keyboard.core.KeyboardCoreTest
Assert-Tool 'Keyboard core tests'

# Compile the small Android resource set before the large native link step to
# keep the resource compiler isolated from peak native-build memory pressure.
$wwResourceDir = Join-Path $wwProject 'app\src\main\res'
$wwResourceZip = Join-Path $wwBuild 'resources.zip'
$wwAapt = Join-Path $wwTools 'aapt2.exe'
$wwResourceCommand = "& '$wwAapt' compile --dir '$wwResourceDir' -o '$wwResourceZip'; exit `$LASTEXITCODE"
function Test-ResourceArchive([string]$Path, [int]$ExpectedCount) {
    if ($ExpectedCount -le 0 -or -not (Test-Path -LiteralPath $Path)) { return $false }
    try {
        Add-Type -AssemblyName System.IO.Compression
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $archive = [IO.Compression.ZipFile]::OpenRead($Path)
        try {
            $flatEntries = @($archive.Entries | Where-Object { $_.FullName.EndsWith('.flat', [StringComparison]::Ordinal) })
            if ($flatEntries.Count -ne $ExpectedCount) { return $false }
            foreach ($entry in $flatEntries) {
                if ($entry.Length -le 0) { return $false }
                $stream = $entry.Open()
                try { $stream.CopyTo([IO.Stream]::Null) } finally { $stream.Dispose() }
            }
            return $true
        } finally { $archive.Dispose() }
    } catch { return $false }
}

$wwExpectedFlatCount = @(Get-ChildItem -LiteralPath $wwResourceDir -File -Recurse).Count
$wwResourceArchiveValid = $false
$wwResourceExitCode = 0
for ($wwResourceAttempt = 1; $wwResourceAttempt -le 2 -and -not $wwResourceArchiveValid; $wwResourceAttempt++) {
    if (Test-Path -LiteralPath $wwResourceZip) { Remove-Item -LiteralPath $wwResourceZip -Force }
    & powershell.exe -NoProfile -Command $wwResourceCommand
    $wwResourceExitCode = $LASTEXITCODE
    $wwResourceArchiveValid = Test-ResourceArchive $wwResourceZip $wwExpectedFlatCount
}
if (-not $wwResourceArchiveValid) { throw "Android resource compilation did not produce a complete archive (exit $wwResourceExitCode)." }
if ($wwResourceExitCode -ne 0) {
    Write-Warning "aapt2 returned $wwResourceExitCode after emitting a complete resource archive; archive entries passed integrity checks."
}

if ($SkipNativeBuild) {
    foreach ($wwAbi in @('arm64-v8a', 'x86_64')) {
        $wwLibrary = Join-Path $wwProject "build\native\$wwAbi\libwebwindows_sime.so"
        if (-not (Test-Path -LiteralPath $wwLibrary) -or (Get-Item -LiteralPath $wwLibrary).Length -le 0) {
            throw "Cannot reuse the missing native IME library for $wwAbi."
        }
    }
    Write-Output 'Reusing verified local Sime libraries for arm64-v8a and x86_64.'
} else {
    $wwNativeArgs = @('-AndroidSdkPath', $SdkPath, '-Abis', 'arm64-v8a', 'x86_64')
    if ($NdkPath) { $wwNativeArgs += @('-NdkPath', $NdkPath) }
    if ($CMakePath) { $wwNativeArgs += @('-CMakePath', $CMakePath) }
    if ($SimeRoot) { $wwNativeArgs += @('-SimeRoot', $SimeRoot) }
    if ($NcnnRoot) { $wwNativeArgs += @('-NcnnRoot', $NcnnRoot) }
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'build-ime-native.ps1') @wwNativeArgs
    Assert-Tool 'Offline Sime native build'
}

$env:JAVA_HOME = $JavaPath
$wwClassFiles = @(Get-ChildItem -LiteralPath $wwClasses -Filter '*.class' -Recurse -File | Select-Object -ExpandProperty FullName)
& (Join-Path $wwTools 'd8.bat') --lib $wwPlatform --min-api 23 --release --output $wwDex @wwClassFiles
Assert-Tool 'Dex compilation'

[xml]$wwManifest = Get-Content -LiteralPath (Join-Path $wwProject 'app\src\main\AndroidManifest.xml') -Raw
$wwManifest.DocumentElement.SetAttribute('package', 'hk.y0.webwindows.keyboard')
$wwManifestPath = Join-Path $wwBuild 'AndroidManifest.xml'
$wwManifest.Save($wwManifestPath)
$wwUnsigned = Join-Path $wwBuild 'unsigned.apk'
& (Join-Path $wwTools 'aapt2.exe') link -I $wwPlatform --manifest $wwManifestPath --min-sdk-version 23 --target-sdk-version 35 --version-code 1 --version-name '0.1.0' --auto-add-overlay -o $wwUnsigned (Join-Path $wwBuild 'resources.zip')
Assert-Tool 'APK resource packaging'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$wwArchive = [IO.Compression.ZipFile]::Open($wwUnsigned, [IO.Compression.ZipArchiveMode]::Update)
try {
    foreach ($wwDexFile in (Get-ChildItem -LiteralPath $wwDex -Filter '*.dex' -File)) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($wwArchive, $wwDexFile.FullName, $wwDexFile.Name, [IO.Compression.CompressionLevel]::NoCompression) | Out-Null
    }
    $wwAssetRoot = Join-Path $wwProject 'app\src\main\assets'
    $wwGeneratedAssetRoot = Join-Path $wwProject 'build\ime-assets'
    foreach ($wwRoot in @($wwAssetRoot, $wwGeneratedAssetRoot)) {
        foreach ($wwAsset in (Get-ChildItem -LiteralPath $wwRoot -File -Recurse)) {
            $wwRelative = $wwAsset.FullName.Substring($wwRoot.Length).TrimStart('\').Replace('\', '/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($wwArchive, $wwAsset.FullName, "assets/$wwRelative", [IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    }
    foreach ($wwAbi in @('arm64-v8a', 'x86_64')) {
        $wwLibrary = Join-Path $wwProject "build\native\$wwAbi\libwebwindows_sime.so"
        if (-not (Test-Path -LiteralPath $wwLibrary)) { throw "Native IME library missing for $wwAbi." }
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($wwArchive, $wwLibrary, "lib/$wwAbi/libwebwindows_sime.so", [IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $wwArchive.Dispose() }
$wwAligned = Join-Path $wwBuild 'aligned.apk'
& (Join-Path $wwTools 'zipalign.exe') -f 4 $wwUnsigned $wwAligned
Assert-Tool 'APK alignment'
$wwFinal = Join-Path $wwApkDir 'app-debug.apk'
# Standard local Android development key; no keystore or production signing material is copied.
& (Join-Path $wwTools 'apksigner.bat') sign --ks $DebugKeystore --ks-pass 'pass:android' --key-pass 'pass:android' --out $wwFinal $wwAligned
Assert-Tool 'Debug signing'
& (Join-Path $wwTools 'apksigner.bat') verify --verbose $wwFinal
Assert-Tool 'APK signature verification'
$wwBadging = & (Join-Path $wwTools 'aapt2.exe') dump badging $wwFinal
Assert-Tool 'APK manifest badging'
$wwXml = & (Join-Path $wwTools 'aapt2.exe') dump xmltree $wwFinal --file AndroidManifest.xml
Assert-Tool 'APK manifest inspection'
if (($wwBadging -join "`n") -notmatch "package: name='hk.y0.webwindows.keyboard'" -or
        ($wwXml -join "`n") -notmatch 'BIND_INPUT_METHOD' -or
        ($wwXml -join "`n") -notmatch 'WebWindowsInputService' -or
        ($wwXml -join "`n") -notmatch 'SetupActivity' -or
        ($wwXml -join "`n") -match 'android.permission.INTERNET') { throw 'Unexpected APK identity or IME permissions.' }
$wwBadging | Select-String "package:|sdkVersion:|targetSdkVersion:|application-label:"
$wwSha = (Get-FileHash -LiteralPath $wwFinal -Algorithm SHA256).Hash.ToLowerInvariant()
@{ apk = $wwFinal; sha256 = $wwSha; package = 'hk.y0.webwindows.keyboard'; signatureVerified = $true; coreTestsPassed = $true; buildTools = $BuildToolsVersion } |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $wwBuild 'verification.json') -Encoding UTF8
Write-Output "APK=$wwFinal SHA256=$wwSha"
