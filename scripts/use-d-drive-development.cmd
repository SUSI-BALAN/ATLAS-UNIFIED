@echo off
setlocal EnableExtensions
for %%I in ("%~dp0..") do set "ATLAS_PROJECT_ROOT=%%~fI"
if /I not "%ATLAS_PROJECT_ROOT:~0,3%"=="D:\" exit /b 1

for %%D in (
  "%ATLAS_PROJECT_ROOT%\.npm-cache"
  "%ATLAS_PROJECT_ROOT%\.local\electron-cache"
  "%ATLAS_PROJECT_ROOT%\.local\electron-builder-cache"
  "%ATLAS_PROJECT_ROOT%\.local\tmp"
  "%ATLAS_PROJECT_ROOT%\.local\stage-1.4\fixtures"
  "%ATLAS_PROJECT_ROOT%\.local\stage-1.4\diagnostics"
) do if not exist "%%~D" mkdir "%%~D" || exit /b 1

set "npm_config_cache=%ATLAS_PROJECT_ROOT%\.npm-cache"
set "electron_config_cache=%ATLAS_PROJECT_ROOT%\.local\electron-cache"
set "ELECTRON_BUILDER_CACHE=%ATLAS_PROJECT_ROOT%\.local\electron-builder-cache"
set "TEMP=%ATLAS_PROJECT_ROOT%\.local\tmp"
set "TMP=%TEMP%"
set "ATLAS_DIAGNOSTIC_PROFILE_ROOT=%ATLAS_PROJECT_ROOT%\.local\stage-1.4\fixtures"
set "ANDROID_HOME=D:\Android\Sdk"
set "ANDROID_SDK_ROOT=D:\Android\Sdk"
set "GRADLE_USER_HOME=D:\Android\Gradle"

if /I "%~1"=="--print" (
  echo npm_config_cache=%npm_config_cache%
  echo electron_config_cache=%electron_config_cache%
  echo ELECTRON_BUILDER_CACHE=%ELECTRON_BUILDER_CACHE%
  echo TEMP=%TEMP%
  echo ATLAS_DIAGNOSTIC_PROFILE_ROOT=%ATLAS_DIAGNOSTIC_PROFILE_ROOT%
  echo ANDROID_SDK_ROOT=%ANDROID_SDK_ROOT%
  echo GRADLE_USER_HOME=%GRADLE_USER_HOME%
)
endlocal & (
  set "npm_config_cache=%npm_config_cache%"
  set "electron_config_cache=%electron_config_cache%"
  set "ELECTRON_BUILDER_CACHE=%ELECTRON_BUILDER_CACHE%"
  set "TEMP=%TEMP%"
  set "TMP=%TMP%"
  set "ATLAS_DIAGNOSTIC_PROFILE_ROOT=%ATLAS_DIAGNOSTIC_PROFILE_ROOT%"
  set "ANDROID_HOME=%ANDROID_HOME%"
  set "ANDROID_SDK_ROOT=%ANDROID_SDK_ROOT%"
  set "GRADLE_USER_HOME=%GRADLE_USER_HOME%"
)
