$ErrorActionPreference = 'Stop'
try {
    $certificateFile = Join-Path $PSScriptRoot 'SM-Server.cer'
    $config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'server.json') -Raw | ConvertFrom-Json
    $url = [uri]$config.url
    $ip = [ipaddress]$url.Host
    if ($url.Scheme -ne 'https' -or $url.UserInfo -or $url.Query -or $url.Fragment -or
        $url.AbsolutePath -ne '/' -or $ip.AddressFamily -ne 'InterNetwork' -or
        $url.Host -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)') {
        throw 'Klinika serveri manzili notogri.'
    }
    $cert = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new($certificateFile)
    $constraints = $cert.Extensions | Where-Object { $_.Oid.Value -eq '2.5.29.19' }
    if (!$constraints -or $constraints.CertificateAuthority -or $cert.HasPrivateKey -or $cert.NotAfter -le (Get-Date)) {
        throw 'Klinika sertifikati yaroqsiz.'
    }
    if (!(Test-Path "Cert:\CurrentUser\Root\$($cert.Thumbprint)")) {
        Write-Host "Klinika manzili: $url"
        $expected = (Read-Host 'Server kompyuterida korsatilgan 64 belgili SHA-256 kodini kiriting').Trim() -replace '\s', ''
        $hash = (Get-FileHash -LiteralPath $certificateFile -Algorithm SHA256).Hash
        if ($expected -ne $hash) { throw 'Sertifikat kodi mos kelmadi.' }
        Import-Certificate -FilePath $certificateFile -CertStoreLocation 'Cert:\CurrentUser\Root' | Out-Null
    }
    Start-Process $url.AbsoluteUri
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
