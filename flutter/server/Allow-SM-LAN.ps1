param(
    [Parameter(Mandatory)][string]$Address,
    [Parameter(Mandatory)][ValidateRange(1024, 65535)][int]$Port
)
$ErrorActionPreference = 'Stop'
try {
    $ip = [ipaddress]$Address
    if ($ip.AddressFamily -ne 'InterNetwork' -or $ip.ToString() -ne $Address -or
        $Address -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)') {
        throw 'Klinikaning lokal IPv4 manzilini tanlang.'
    }
    $name = "Sodiq-Maxsum-LAN-$Address-$Port"
    $existing = Get-NetFirewallRule -Name $name -ErrorAction SilentlyContinue
    if ($existing) {
        $existing | Enable-NetFirewallRule
    } else {
        New-NetFirewallRule -Name $name -DisplayName "Sodiq Maxsum LAN ($Address TCP $Port)" `
            -Profile Private,Domain -Direction Inbound -Action Allow -Protocol TCP `
            -LocalAddress $Address -LocalPort $Port -RemoteAddress LocalSubnet4 -EdgeTraversalPolicy Block | Out-Null
    }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
