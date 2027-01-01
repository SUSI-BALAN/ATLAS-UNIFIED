# Android Stage 1 emulator acceptance

Status: pending owner run on Windows 11. The hosted Android native compilation job checks that Gradle produces a debug app. It cannot demonstrate navigation, accessibility, or offline launch on the owner's emulator. A separate real-device check also remains open under the Stage 1 acceptance criteria.

Use PowerShell and keep the checkout and generated files on D:. These commands stop if an `apps/mobile/android` directory already exists, because it may contain work that must be inspected before Expo prebuild writes to it. The `.local` and `apps/mobile/android` directories are generated test material; do not stage them in Git. Run `git status --short --branch` before and after this procedure.

## Find the existing SDK and emulator

```powershell
Set-Location -LiteralPath 'D:\newl\ATLAS UNIFIED'
git status --short --branch
$ProjectRoot = (Get-Location).Path
$AdbCommand = Get-Command adb.exe -ErrorAction SilentlyContinue
$SdkCandidates = @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, 'D:\Android\Sdk')
if ($AdbCommand) { $SdkCandidates += (Split-Path (Split-Path $AdbCommand.Source -Parent) -Parent) }
$SdkPath = $SdkCandidates | Where-Object { $_ -and (Test-Path -LiteralPath (Join-Path $_ 'platform-tools\adb.exe')) } | Select-Object -First 1
if (-not $SdkPath) { throw 'Android SDK not found. Locate its folder in Android Studio Settings > Android SDK, then set ANDROID_HOME to that folder and retry.' }
$env:ANDROID_HOME = $SdkPath
$env:ANDROID_SDK_ROOT = $SdkPath
$Adb = Join-Path $SdkPath 'platform-tools\adb.exe'
$Emulator = Join-Path $SdkPath 'emulator\emulator.exe'
if (-not (Test-Path -LiteralPath $Emulator)) { throw 'Android emulator executable not found in the selected SDK.' }
$AvdName = & $Emulator -list-avds | Select-Object -First 1
if (-not $AvdName) { throw 'No Android virtual device found. Create one in Android Studio Device Manager.' }
"SDK: $SdkPath"
"Emulator: $AvdName"
& $Adb devices
```

Expected: the SDK path and at least one AVD name print. If `adb devices` has no `device` line, start the emulator and wait until its home screen appears:

```powershell
Start-Process -FilePath $Emulator -ArgumentList @('-avd', $AvdName)
& $Adb wait-for-device
& $Adb shell getprop sys.boot_completed
```

Expected: the last command prints `1`. If a compatible emulator is already running, skip `Start-Process` and use that device.

## Build and install

First fast-forward the existing `codex/stage-1-security-recovery` branch. If `git status` shows changes, inspect and preserve them before pulling. Then run:

```powershell
git fetch origin codex/stage-1-security-recovery
git switch codex/stage-1-security-recovery
git pull --ff-only
$env:npm_config_cache = Join-Path $ProjectRoot '.npm-cache'
$env:GRADLE_USER_HOME = Join-Path $ProjectRoot '.local\gradle'
$env:TEMP = Join-Path $ProjectRoot '.local\tmp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME, $env:TEMP | Out-Null
if (Test-Path -LiteralPath 'apps/mobile/android') { throw 'Review the existing generated Android directory before prebuild.' }
npm.cmd ci --ignore-scripts
npm.cmd exec --workspace @atlas-unified/mobile -- expo run:android --device
```

Expected: Expo generates `apps/mobile/android`, Gradle builds the debug app, installs it on the selected emulator and starts Metro. Keep this PowerShell window open while testing. If prompted for a device, select the running emulator. A Java 17 runtime, SDK platform 37 and Android build tools must be installed for this Expo SDK. If a command fails, retain its full error and stop here.

## Hands-on checks

In the installed Android app, check Dashboard and Settings. The Dashboard must explain that Research, downloads, Vault storage and sync are unavailable at this stage; these are not separate Android pages yet. Switch Dark and Light, use Android Back from both screens and record what happens, rotate if applicable, and inspect status bar text and touch targets. Turn on the emulator's accessibility features and confirm labels, focus order and text scaling are usable. Record device API level, app behavior and any crash or console error. The mobile shell's theme is currently session-only, so persistence across app termination is not an acceptance claim.

A debug app depends on Metro. To check an offline launch, build and install a release variant with its JavaScript bundled. Close Metro before the offline test. With the generated Android directory reviewed and the emulator still running:

```powershell
npm.cmd exec --workspace @atlas-unified/mobile -- expo run:android --variant release --device
```

Expected: a release build installs and opens without requiring Metro. Turn off the emulator's network using its controls, force-close the app, then launch it from the home screen again. Check that the shell and navigation open and still describe Research, Vault and sync as unavailable. Restore the emulator network afterward. Report the commands, first failure if any, emulator API level and manual check results. Do not treat a JS export or a successful Gradle build alone as device acceptance.
