$ErrorActionPreference = 'Stop'

$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ([IO.Path]::GetPathRoot($projectRoot) -ne 'D:\') {
  throw 'ATLAS UNIFIED development must remain on D:.'
}

$projectDirectories = @(
  (Join-Path $projectRoot '.npm-cache'),
  (Join-Path $projectRoot '.local\electron-cache'),
  (Join-Path $projectRoot '.local\electron-builder-cache'),
  (Join-Path $projectRoot '.local\tmp'),
  (Join-Path $projectRoot '.local\stage-1.4\fixtures'),
  (Join-Path $projectRoot '.local\stage-1.4\diagnostics')
)
foreach ($directory in $projectDirectories) {
  New-Item -ItemType Directory -Force -Path $directory | Out-Null
}

$env:npm_config_cache = Join-Path $projectRoot '.npm-cache'
$env:electron_config_cache = Join-Path $projectRoot '.local\electron-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $projectRoot '.local\electron-builder-cache'
$env:TEMP = Join-Path $projectRoot '.local\tmp'
$env:TMP = $env:TEMP
$env:ATLAS_DIAGNOSTIC_PROFILE_ROOT = Join-Path $projectRoot '.local\stage-1.4\fixtures'

# Reserved locations only. This script does not install an SDK, Gradle, or create these external directories.
$env:ANDROID_HOME = 'D:\Android\Sdk'
$env:ANDROID_SDK_ROOT = 'D:\Android\Sdk'
$env:GRADLE_USER_HOME = 'D:\Android\Gradle'

[pscustomobject]@{
  ProjectRoot = $projectRoot
  NpmCache = $env:npm_config_cache
  ElectronCache = $env:electron_config_cache
  ElectronBuilderCache = $env:ELECTRON_BUILDER_CACHE
  TemporaryFiles = $env:TEMP
  FixtureRoot = $env:ATLAS_DIAGNOSTIC_PROFILE_ROOT
  AndroidSdkReserved = $env:ANDROID_SDK_ROOT
  GradleReserved = $env:GRADLE_USER_HOME
}
