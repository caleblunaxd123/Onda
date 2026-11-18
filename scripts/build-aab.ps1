param([string]$ApiUrl = 'https://onda-api.lunalav.pe', [string]$KeystoreProperties = (Join-Path $env:USERPROFILE '.onda-signing\upload-keystore.properties'), [string]$Abis = 'arm64-v8a,armeabi-v7a,x86_64', [ValidateRange(1,8)][int]$MaxWorkers = 2)
# Google Play bundle (AAB) with embedded JS, signed with the upload key kept OUTSIDE the repository.
# Play App Signing re-signs the delivered APKs, so this is not installable over the debug-signed beta APK.
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location (Join-Path $root 'apps/mobile')
$ondaApiUri = [Uri]$ApiUrl
if (-not $ondaApiUri.IsAbsoluteUri -or $ondaApiUri.Scheme -ne 'https') { throw 'Store builds require an absolute HTTPS ApiUrl.' }
if (-not (Test-Path -LiteralPath $KeystoreProperties)) { throw "Missing $KeystoreProperties (storeFile, storePassword, keyAlias, keyPassword)." }
$ondaSigning = @{}
foreach ($line in Get-Content -LiteralPath $KeystoreProperties) { if ($line -match '^\s*([^#=\s]+)\s*=(.*)$') { $ondaSigning[$Matches[1]] = $Matches[2].Trim() } }
foreach ($key in 'storeFile','storePassword','keyAlias','keyPassword') { if (-not $ondaSigning[$key]) { throw "Keystore properties: missing $key." } }
if (-not (Test-Path -LiteralPath $ondaSigning.storeFile)) { throw 'Keystore file not found.' }
# Passwords reach Gradle only through this process environment (plugins/withOndaUploadSigning.cjs).
$env:ONDA_UPLOAD_STORE_FILE = $ondaSigning.storeFile
$env:ONDA_UPLOAD_STORE_PASSWORD = $ondaSigning.storePassword
$env:ONDA_UPLOAD_KEY_ALIAS = $ondaSigning.keyAlias
$env:ONDA_UPLOAD_KEY_PASSWORD = $ondaSigning.keyPassword
$env:APP_VARIANT = 'production'
$env:EXPO_PUBLIC_API_URL = $ApiUrl
# Never let apps/mobile/.env.local (or a Gradle daemon started with another environment) choose the API.
$env:EXPO_NO_DOTENV = '1'
# EXPO_PUBLIC_* values are inlined at transform time and Metro reuses cached transforms: start clean.
$ondaCacheTargets = @([IO.Path]::GetFullPath((Join-Path $env:TEMP 'metro-cache')), [IO.Path]::GetFullPath((Join-Path $root 'apps/mobile/node_modules/.cache')))
foreach ($ondaCacheTarget in $ondaCacheTargets) {
  if (Test-Path -LiteralPath $ondaCacheTarget) {
    $ondaCacheItem = Get-Item -LiteralPath $ondaCacheTarget -Force
    $ondaCacheResolved = (Resolve-Path -LiteralPath $ondaCacheTarget).ProviderPath
    if ($ondaCacheItem.LinkType -or $ondaCacheResolved -ne $ondaCacheTarget) { throw 'Refusing to remove a redirected cache directory.' }
    Remove-Item -LiteralPath $ondaCacheResolved -Recurse -Force
  }
}
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
node scripts/prepare-globe.cjs
if ($LASTEXITCODE -ne 0) { throw 'Globe packaging failed' }
$env:CI = '1'
npx expo prebuild --platform android --no-install
if ($LASTEXITCODE -ne 0) { throw 'Prebuild failed' }
if (-not (Select-String -LiteralPath 'android/app/build.gradle' -Pattern "findByName\('upload'\)" -Quiet)) { throw 'Upload signing was not applied to the generated project.' }
Push-Location android
.\gradlew.bat --no-daemon "--max-workers=$MaxWorkers" '-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=1024m' bundleRelease "-PreactNativeArchitectures=$Abis"
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { throw 'Gradle build failed' }
$built = 'android/app/build/outputs/bundle/release/app-release.aab'
# The bundle must carry the upload certificate, never the debug one.
$fingerprint = { param([string[]]$Lines) (($Lines | Select-String 'SHA-?256:\s*([0-9A-F:]{95})' | Select-Object -First 1).Matches.Groups[1].Value) }
$env:ONDA_KS_PW = $ondaSigning.storePassword
try { $expected = & $fingerprint (& keytool -list -v -keystore $ondaSigning.storeFile -alias $ondaSigning.keyAlias -storepass:env ONDA_KS_PW) } finally { Remove-Item Env:ONDA_KS_PW }
$actual = & $fingerprint (& keytool -printcert -jarfile $built)
if (-not $expected -or $actual -ne $expected) { throw "The bundle is not signed with the upload key (found $actual)." }
# Verify the embedded JavaScript targets the requested API before uploading anything.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $built))
try {
  $reader = New-Object IO.StreamReader($zip.GetEntry('base/assets/index.android.bundle').Open())
  $bundle = $reader.ReadToEnd(); $reader.Close()
} finally { $zip.Dispose() }
if (-not $bundle.Contains($ApiUrl)) { throw "The bundle does not contain $ApiUrl; refusing to copy it." }
$version = (Get-Content app.json -Raw | ConvertFrom-Json).expo.version
New-Item -ItemType Directory -Force (Join-Path $root 'dist') | Out-Null
$target = Join-Path $root "dist/ONDA-$version-play.aab"
Copy-Item $built $target -Force
Write-Output "AAB: $target (API $ApiUrl, upload cert SHA-256 $actual)"
