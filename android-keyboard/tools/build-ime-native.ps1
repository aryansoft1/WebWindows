param(
    [string]$AndroidSdkPath = $env:ANDROID_HOME,
    [string]$NdkPath,
    [string]$CMakePath,
    [string]$SimeRoot,
    [string]$NcnnRoot,
    [string[]]$Abis = @('arm64-v8a', 'x86_64')
)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$buildRoot = Join-Path $projectRoot 'build'

if (-not $SimeRoot) {
    $legacy = Join-Path $buildRoot 'SimeApp\require\Sime'
    $SimeRoot = if (Test-Path -LiteralPath (Join-Path $legacy '.git')) { $legacy } else { Join-Path $buildRoot 'ime-deps\Sime' }
}
if (-not $NcnnRoot) {
    $legacy = Join-Path $buildRoot 'SimeApp\require\ncnn'
    $NcnnRoot = if (Test-Path -LiteralPath (Join-Path $legacy '.git')) { $legacy } else { Join-Path $buildRoot 'ime-deps\ncnn' }
}
foreach ($name in @('SimeRoot', 'NcnnRoot')) {
    $value = Get-Variable -Name $name -ValueOnly
    if (-not [IO.Path]::IsPathRooted($value)) {
        Set-Variable -Name $name -Value (Join-Path $projectRoot $value)
    }
}
if (-not $NdkPath -and $AndroidSdkPath) { $NdkPath = Join-Path $AndroidSdkPath 'ndk\30.0.16248370' }
if (-not $CMakePath -and $AndroidSdkPath) { $CMakePath = Join-Path $AndroidSdkPath 'cmake\3.22.1\bin\cmake.exe' }
if (-not $NdkPath -or -not (Test-Path -LiteralPath (Join-Path $NdkPath 'build\cmake\android.toolchain.cmake'))) {
    throw 'Android NDK 30.0.16248370 (r30) is required. Install it in Android Studio SDK Manager or pass -NdkPath.'
}
if (-not $CMakePath -or -not (Test-Path -LiteralPath $CMakePath)) { throw 'CMake 3.22.1+ is required; pass -CMakePath.' }
$NdkPath = (Resolve-Path -LiteralPath $NdkPath).Path
$CMakePath = (Resolve-Path -LiteralPath $CMakePath).Path
$cmakeBin = Split-Path -Parent $CMakePath
$ninjaPath = Join-Path $cmakeBin 'ninja.exe'
if (-not (Test-Path -LiteralPath $ninjaPath)) { throw 'Ninja is required beside the selected CMake executable.' }
foreach ($dependency in @($SimeRoot, $NcnnRoot)) {
    if (-not (Test-Path -LiteralPath (Join-Path $dependency 'CMakeLists.txt'))) {
        throw "Pinned native engine dependency is missing: $dependency. Run tools/prepare-ime.ps1 first."
    }
}

$cmakeSource = Join-Path $projectRoot 'app\src\main\cpp'
foreach ($abi in $Abis) {
    $nativeBuild = Join-Path $buildRoot "native\$abi"
    New-Item -ItemType Directory -Path $nativeBuild -Force | Out-Null
    & $CMakePath -S $cmakeSource -B $nativeBuild -G Ninja `
        "-DCMAKE_MAKE_PROGRAM=$ninjaPath" `
        "-DCMAKE_TOOLCHAIN_FILE=$(Join-Path $NdkPath 'build\cmake\android.toolchain.cmake')" `
        "-DANDROID_ABI=$abi" -DANDROID_PLATFORM=android-23 -DANDROID_STL=c++_static `
        -DCMAKE_BUILD_TYPE=Release `
        "-DSIME_ENGINE_ROOT=$SimeRoot" "-DSIME_NCNN_SOURCE_DIR=$NcnnRoot"
    if ($LASTEXITCODE -ne 0) { throw "CMake configure failed for $abi." }
    & $CMakePath --build $nativeBuild --config Release --target webwindows_sime
    if ($LASTEXITCODE -ne 0) { throw "Native Sime build failed for $abi." }
    $library = Join-Path $nativeBuild 'libwebwindows_sime.so'
    if (-not (Test-Path -LiteralPath $library)) { throw "Native library output is missing for $abi." }
    Write-Output "NativeIme=$abi $library"
}
