# Vision APK (Android, arm64). Usage, from the repo root in PowerShell:
#   .\scripts\build-apk.ps1 -SupabaseUrl https://XXXX.supabase.co -AnonKey eyJ...
# Output: Desktop\Vision.apk  (install on the phones: copy the file, open it, allow "unknown sources").
# Builds in C:\m (C++ temp files in C:\t) because the OneDrive path is longer than Windows' 260-char limit for the C++ build.
param([Parameter(Mandatory)][string]$SupabaseUrl, [Parameter(Mandatory)][string]$AnonKey,
      [string]$Abis = 'arm64-v8a,x86_64')  # phones + the x86_64 Android Studio emulator
# Windows PowerShell 5.1 treats native stderr (Gradle warnings) as errors under 'Stop': check exit codes instead.
$ErrorActionPreference = 'Continue'
$src = Join-Path $PSScriptRoot '..\mobile' | Resolve-Path
$dst = 'C:\m'  # short on purpose: C++ object paths repeat this root
# Exclude only Android outputs: node_modules packages ship compiled code in folders named 'build'.
robocopy $src $dst /MIR /NFL /NDL /NJH /NJS /XD .cxx .expo "$src\android\build" "$src\android\app\build" "$src\android\.gradle" /XF .env.local | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
# Process env wins over .env files: the APK talks to the cloud project, never to localhost.
$env:EXPO_PUBLIC_SUPABASE_URL = $SupabaseUrl
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = $AnonKey
$env:NODE_ENV = 'production'
# EXPO_PUBLIC_* values are inlined at transform time; Metro's cache and Gradle's up-to-date check
# ignore env changes, so a stale bundle would keep the previous Supabase URL. Force a fresh bundle.
Remove-Item -Recurse -Force "$env:TEMP\metro-cache", "$dst\android\app\build\generated\assets\react", "$dst\android\app\build\intermediates\assets" -ErrorAction SilentlyContinue
Push-Location $dst
if (-not (Test-Path android)) { npx expo prebuild -p android --no-install; if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'prebuild failed' } }
Push-Location android
.\gradlew.bat assembleRelease --no-daemon "-PreactNativeArchitectures=$Abis"
$code = $LASTEXITCODE
Pop-Location; Pop-Location
if ($code -ne 0) { throw "Gradle failed ($code)" }
$apk = "$dst\android\app\build\outputs\apk\release\app-release.apk"
Copy-Item $apk "$([Environment]::GetFolderPath('Desktop'))\Vision.apk" -Force
Write-Host "OK: Desktop\Vision.apk"
