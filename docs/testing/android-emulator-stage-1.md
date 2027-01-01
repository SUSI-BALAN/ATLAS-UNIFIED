# Android Stage 1 emulator acceptance

Status: pending owner run on Windows 11. The hosted Android native compilation job checks that Gradle produces a debug app. It cannot demonstrate navigation, accessibility, or offline launch on the owner's emulator. A separate real-device check also remains open under the Stage 1 acceptance criteria.

Use PowerShell and keep the checkout and generated files on D:. These commands stop if an `apps/mobile/android` directory already exists, because it may contain work that must be inspected before Expo prebuild writes to it. The `.local` and `apps/mobile/android` directories are generated test material; do not stage them in Git. Run `git status --short --branch` before and after this procedure.

## Install the missing full SDK on D:

The owner's 2027-01-01 check found only a standalone ADB package at `D:\NES\platform-tools-latest-windows`. It has no emulator, SDK platform or `sdkmanager`. Keep that package untouched. If Android Studio is installed, open it; otherwise obtain the Windows installer from the [official Android Studio page](https://developer.android.com/studio). In its setup select Android Studio and Android Virtual Device. Use a D: installation location if the installer offers one. Reserve at least 32 GiB free on D: for Studio, SDK, system images and build caches.

In Android Studio open **Tools > SDK Manager**. Set **Android SDK Location** to `D:\Android\Sdk` (an unused directory). On **SDK Platforms**, show package details and select **Android 17.0 / API 37 / Android SDK Platform 37**. On **SDK Tools**, select **Android SDK Build-Tools**, **Android SDK Platform-Tools**, **Android SDK Command-line Tools (latest)** and **Android Emulator**. Apply and accept the licenses. Then use **Tools > Device Manager** to create a virtual device with a downloaded system image and start it. SDK platform 37 is required to compile this Expo SDK; the emulator system image can be selected from the available supported versions.

Check the installed files in a new PowerShell window before attempting Expo:

```powershell
Set-Location -LiteralPath 'D:\newl\ATLAS UNIFIED'
$SdkPath = 'D:\Android\Sdk'
$Required = @('platform-tools\adb.exe', 'emulator\emulator.exe', 'platforms\android-37\android.jar', 'cmdline-tools\latest\bin\sdkmanager.bat')
$Required | ForEach-Object { [pscustomobject]@{ Component = $_; Present = Test-Path -LiteralPath (Join-Path $SdkPath $_) } } | Format-Table -AutoSize
$env:ANDROID_HOME = $SdkPath
$env:ANDROID_SDK_ROOT = $SdkPath
& (Join-Path $SdkPath 'platform-tools\adb.exe') devices
```

Expected: all four `Present` values are `True`, and the running emulator appears as `emulator-...` with state `device`. A separate phone can still show `unauthorized`; it needs on-screen USB debugging approval for later real-device acceptance. Stop and report missing components if a check is `False`.

## Find the existing SDK and emulator

```powershell
Set-Location -LiteralPath 'D:\newl\ATLAS UNIFIED'
git status --short --branch
$ProjectRoot = (Get-Location).Path
$EmulatorCommand = Get-Command emulator.exe -ErrorAction SilentlyContinue
$SdkCandidates = @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, 'D:\Android\Sdk', (Join-Path $env:LOCALAPPDATA 'Android\Sdk'))
if ($EmulatorCommand) { $SdkCandidates += (Split-Path (Split-Path $EmulatorCommand.Source -Parent) -Parent) }
$SdkPath = $SdkCandidates | Where-Object {
    $_ -and (Test-Path -LiteralPath (Join-Path $_ 'platform-tools\adb.exe')) -and
    (Test-Path -LiteralPath (Join-Path $_ 'emulator\emulator.exe'))
} | Select-Object -First 1
if (-not $SdkPath) { throw 'Full Android SDK not found. A standalone platform-tools folder is insufficient. Find the Android SDK Location in Android Studio Settings > Languages & Frameworks > Android SDK and report that path.' }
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

Expected: the path names a full SDK containing both `platform-tools\\adb.exe` and `emulator\\emulator.exe`, and at least one AVD name prints. A standalone `platform-tools` ZIP is insufficient. A connected phone may appear as `unauthorized`; this does not represent a running emulator. Stop after any error. Start the emulator only after the checks above pass:

```powershell
Start-Process -FilePath $Emulator -ArgumentList @('-avd', $AvdName)
```

Wait for its home screen, then select only an authorized emulator serial. If an emulator is already running, skip `Start-Process`:

```powershell
& $Adb devices
$EmulatorLine = & $Adb devices | Where-Object { $_ -match '^emulator-\d+\s+device$' } | Select-Object -First 1
if (-not $EmulatorLine) { throw 'No ready Android emulator. Start it in Android Studio and retry.' }
$EmulatorSerial = ($EmulatorLine -split '\s+')[0]
& $Adb -s $EmulatorSerial shell getprop sys.boot_completed
```

Expected: the last command prints `1`. A phone marked `unauthorized` needs its own on-screen USB debugging approval before it can be used for the separate real-device check.

## Use JDK 17 on D: for this PowerShell session

Expo's Windows setup specifies JDK 17. If `java -version` shows another version, these commands download an official Windows x64 Temurin 17 ZIP, verify its published SHA-256 checksum, and extract it into a new D: project directory. They do not replace the existing Java installation or change system environment variables:

```powershell
$JdkRoot = Join-Path $ProjectRoot ('.local\jdk17-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $JdkRoot -Force | Out-Null
$MetadataUrl = 'https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse'
$Releases = Invoke-RestMethod -Uri $MetadataUrl
$Package = @($Releases)[0].binary.package
if (-not $Package.link -or -not $Package.checksum -or $Package.name -notmatch '\.zip$') { throw 'Expected an official JDK 17 ZIP and checksum.' }
$ZipPath = Join-Path $JdkRoot $Package.name
Invoke-WebRequest -Uri $Package.link -OutFile $ZipPath
$ActualHash = (Get-FileHash -LiteralPath $ZipPath -Algorithm SHA256).Hash
if ($ActualHash -ine $Package.checksum) { throw 'JDK archive checksum mismatch. Stop without extracting it.' }
Expand-Archive -LiteralPath $ZipPath -DestinationPath $JdkRoot
$JdkHome = Get-ChildItem -LiteralPath $JdkRoot -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin\javac.exe') } | Select-Object -First 1 -ExpandProperty FullName
if (-not $JdkHome) { throw 'JDK extraction did not contain javac.exe.' }
$env:JAVA_HOME = $JdkHome
$env:Path = (Join-Path $JdkHome 'bin') + ';' + $env:Path
& (Join-Path $JdkHome 'bin\java.exe') -version
```

Expected: Java 17 prints. Keep this PowerShell window open for the build. If JDK 17 is already installed, set `JAVA_HOME` to its verified directory and prepend its `bin` directory to `Path` instead of downloading it again.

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
if (-not (Test-Path -LiteralPath (Join-Path $SdkPath 'platforms\android-37\android.jar'))) { throw 'Android SDK platform 37 is missing. Install it in Android Studio SDK Manager.' }
if (Test-Path -LiteralPath 'apps/mobile/android') { throw 'Review the existing generated Android directory before prebuild.' }
npm.cmd ci --ignore-scripts
npm.cmd exec --workspace @atlas-unified/mobile -- expo run:android --device $EmulatorSerial
```

Expected: Expo generates `apps/mobile/android`, Gradle builds the debug app, installs it on the explicitly selected emulator and starts Metro. Keep this PowerShell window open while testing. A Java 17 runtime, SDK platform 37 and Android build tools must be installed for this Expo SDK. If a command fails, retain its full error and stop here.

## Hands-on checks

In the installed Android app, check Dashboard and Settings. The Dashboard must explain that Research, downloads, Vault storage and sync are unavailable at this stage; these are not separate Android pages yet. Switch Dark and Light, use Android Back from both screens and record what happens, rotate if applicable, and inspect status bar text and touch targets. Turn on the emulator's accessibility features and confirm labels, focus order and text scaling are usable. Record device API level, app behavior and any crash or console error. The mobile shell's theme is currently session-only, so persistence across app termination is not an acceptance claim.

A debug app depends on Metro. To check an offline launch, build and install a release variant with its JavaScript bundled. Close Metro before the offline test. With the generated Android directory reviewed and the emulator still running:

```powershell
npm.cmd exec --workspace @atlas-unified/mobile -- expo run:android --variant release --device $EmulatorSerial
```

Expected: a release build installs and opens without requiring Metro. Turn off the emulator's network using its controls, force-close the app, then launch it from the home screen again. Check that the shell and navigation open and still describe Research, Vault and sync as unavailable. Restore the emulator network afterward. Report the commands, first failure if any, emulator API level and manual check results. Do not treat a JS export or a successful Gradle build alone as device acceptance.
