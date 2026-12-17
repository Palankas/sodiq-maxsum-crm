param(
    [string]$Address,
    [ValidateRange(1024, 65535)][int]$Port = 8443
)
$ErrorActionPreference = 'Stop'

function Test-PrivateIPv4([string]$Value) {
    return $Value -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)'
}

try {
    $interfaces = @(Get-NetConnectionProfile | Where-Object {
        $_.NetworkCategory -in @('Private', 'DomainAuthenticated')
    } | Select-Object -ExpandProperty InterfaceIndex)
    $candidates = @(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
        $_.AddressState -eq 'Preferred' -and -not $_.SkipAsSource -and
        $_.InterfaceIndex -in $interfaces -and (Test-PrivateIPv4 $_.IPAddress)
    } | Select-Object -ExpandProperty IPAddress -Unique)

    if (!$candidates.Count) { throw 'Klinikaning Private yoki Domain tarmogida IPv4 manzil topilmadi.' }
    if (!$Address) {
        if ($candidates.Count -eq 1) {
            $Address = $candidates[0]
        } else {
            for ($i = 0; $i -lt $candidates.Count; $i++) { Write-Host ("{0}. {1}" -f ($i + 1), $candidates[$i]) }
            $selection = 0
            if (![int]::TryParse((Read-Host 'Klinika tarmogi raqamini kiriting'), [ref]$selection) -or
                $selection -lt 1 -or $selection -gt $candidates.Count) { throw 'Tarmoq raqami xato.' }
            $Address = $candidates[$selection - 1]
        }
    }
    if ($Address -notin $candidates) { throw 'Tanlangan manzil ushbu kompyuterning klinika tarmogiga tegishli emas.' }

    $exe = Join-Path $PSScriptRoot 'sm_v40.exe'
    if (!(Test-Path -LiteralPath $exe)) { throw 'sm_v40.exe topilmadi. ZIPni toliq chiqaring.' }
    $rule = "Sodiq-Maxsum-LAN-$Address-$Port"
    if (!(Get-NetFirewallRule -Name $rule -Enabled True -ErrorAction SilentlyContinue)) {
        Write-Host 'Windows klinika tarmogiga ruxsat berish uchun administrator tasdigini soraydi.'
        $firewallScript = Join-Path $PSScriptRoot 'Allow-SM-LAN.ps1'
        $firewallArgs = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"{0}"' -f $firewallScript), '-Address', $Address, '-Port', $Port)
        $result = Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList $firewallArgs -PassThru -Wait
        if ($result.ExitCode -ne 0) { throw 'Windows Firewall qoidasi saqlanmadi.' }
    }

    $config = Join-Path $env:LOCALAPPDATA "Sodiq Maxsum\server\$Address"
    New-Item -ItemType Directory -Path $config -Force | Out-Null
    $pfx = Join-Path $config 'server.pfx'
    $passwordFile = Join-Path $config 'pfx-password.txt'
    $certificateFile = Join-Path $config 'SM-Server.cer'
    $certificate = $null
    if ((Test-Path -LiteralPath $certificateFile) -and (Test-Path -LiteralPath $pfx) -and (Test-Path -LiteralPath $passwordFile)) {
        $certificate = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new($certificateFile)
        if ($certificate.NotAfter -le (Get-Date)) { $certificate = $null }
    }
    if (!$certificate) {
        $certificate = New-SelfSignedCertificate -Type Custom -Subject "CN=Sodiq Maxsum $Address" `
            -TextExtension @("2.5.29.17={text}IPAddress=$Address", '2.5.29.37={text}1.3.6.1.5.5.7.3.1', '2.5.29.19={critical}{hex}3000') `
            -CertStoreLocation 'Cert:\CurrentUser\My' -KeyAlgorithm RSA -KeyLength 2048 -KeyExportPolicy Exportable `
            -KeyUsage DigitalSignature,KeyEncipherment -HashAlgorithm SHA256 -NotAfter (Get-Date).AddYears(1)
        $bytes = New-Object byte[] 32
        $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $random.GetBytes($bytes) } finally { $random.Dispose() }
        $password = ConvertTo-SecureString -String ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        Export-PfxCertificate -Cert $certificate -FilePath $pfx -Password $password -CryptoAlgorithmOption AES256_SHA256 -ChainOption EndEntityCertOnly -Force | Out-Null
        $password | ConvertFrom-SecureString | Set-Content -LiteralPath $passwordFile -Encoding ASCII
        Export-Certificate -Cert $certificate -FilePath $certificateFile -Force | Out-Null
    }

    $client = Join-Path $PSScriptRoot 'SM-Vrach-Ulanish'
    New-Item -ItemType Directory -Path $client -Force | Out-Null
    Copy-Item -LiteralPath $certificateFile -Destination (Join-Path $client 'SM-Server.cer') -Force
    foreach ($name in @('Vrach-Ulanish.bat', 'Connect-SM.ps1')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "ulanish-skripti\$name") -Destination $client -Force
    }
    $url = "https://${Address}:$Port/"
    @{url = $url} | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $client 'server.json') -Encoding ASCII

    Write-Host ''
    Write-Host "Klinika manzili: $url"
    Write-Host "Vrach kompyuteriga kochiriladigan papka: $client"
    Write-Host "Sertifikat SHA-256 kodi: $((Get-FileHash -LiteralPath $certificateFile -Algorithm SHA256).Hash)"
    Write-Host 'Klinika serveri ochiq turganda vrachlar umumiy bazadan foydalanadi.'

    $secure = Get-Content -LiteralPath $passwordFile | ConvertTo-SecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $env:SM_HTTPS_ORIGIN = $url
        $env:SM_HTTPS_BIND = $Address
        $env:SM_HTTPS_PFX = $pfx
        $env:SM_HTTPS_PFX_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
        Start-Process -FilePath $exe | Out-Null
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        Remove-Item Env:\SM_HTTPS_ORIGIN,Env:\SM_HTTPS_BIND,Env:\SM_HTTPS_PFX,Env:\SM_HTTPS_PFX_PASSWORD -ErrorAction SilentlyContinue
    }
    Write-Host ''
    Read-Host 'Server oynasi ochilgach ushbu konsolni yopish uchun Enter bosing' | Out-Null
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
