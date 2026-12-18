# Creates the key that signs the app and helps to save it to the GitHub repository secrets.
# Run it only once and keep the created folder: without this key the installed app cannot be updated.
$ErrorActionPreference = "Stop"
$folder = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "Kalornik-key"
$keystore = Join-Path $folder "kalornik.jks"
$passwordFile = Join-Path $folder "password.txt"
$secretsPage = "https://github.com/Andoryu07/CaloricTables/settings/secrets/actions/new"

if (Test-Path $keystore) {
    Write-Host "The key already exists in $folder, using it."
    $password = (Get-Content $passwordFile -Raw).Trim()
}
else {
    $keytool = Get-ChildItem "C:\Program Files\Java\*\bin\keytool.exe" -ErrorAction SilentlyContinue |
        Select-Object -Last 1 -ExpandProperty FullName
    if (-not $keytool) { $keytool = (Get-Command keytool).Source }

    New-Item -ItemType Directory -Force $folder | Out-Null
    $bytes = New-Object byte[] 24
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    $random.GetBytes($bytes)
    $password = ([BitConverter]::ToString($bytes) -replace "-", "").ToLower()
    Set-Content -Path $passwordFile -Value $password -Encoding ascii
    $env:KALORNIK_NEW_PASSWORD = $password
    & $keytool -genkeypair -keystore $keystore -storetype PKCS12 -alias kalornik -keyalg RSA -keysize 4096 `
        -validity 18250 -dname "CN=Kalornik" -storepass:env KALORNIK_NEW_PASSWORD
    $env:KALORNIK_NEW_PASSWORD = $null
    if (-not (Test-Path $keystore)) { throw "The key was not created." }
    Write-Host "The key was created in $folder. Back this folder up."
}

Start-Process $secretsPage
[Convert]::ToBase64String([IO.File]::ReadAllBytes($keystore)) | Set-Clipboard
Write-Host ""
Write-Host "1) Name: ANDROID_KEYSTORE_BASE64"
Write-Host "   Secret: paste from the clipboard (Ctrl+V), then click 'Add secret'."
Read-Host "Press Enter when it is saved" | Out-Null

Start-Process $secretsPage
Set-Clipboard $password
Write-Host "2) Name: ANDROID_KEYSTORE_PASSWORD"
Write-Host "   Secret: paste from the clipboard (Ctrl+V), then click 'Add secret'."
Read-Host "Press Enter when it is saved" | Out-Null
Set-Clipboard " "
Write-Host "Done. The next push to main publishes the signed app."
