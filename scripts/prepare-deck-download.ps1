# Stage already signed Companion executables for the public website.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Version,
    [Parameter(Mandatory)][string]$X64,
    [Parameter(Mandatory)][string]$Arm64,
    [Parameter(Mandatory)][string]$PublisherThumbprint,
    [string]$PublicRoot = (Join-Path $PSScriptRoot '..\public')
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ($Version -cnotmatch '^[0-9]+\.[0-9]+\.[0-9]+$') { throw 'Use a version like 0.4.0.' }
$expected = ($PublisherThumbprint -replace '\s','').ToUpperInvariant()
if ($expected -cnotmatch '^[A-F0-9]{40}$') { throw 'Provide the trusted publisher certificate thumbprint.' }
$inputs = [ordered]@{ x64 = $X64; arm64 = $Arm64 }
$images = @{}
$machines = @{ x64 = 0x8664; arm64 = 0xAA64 }
foreach ($architecture in $inputs.Keys) {
    $path = (Resolve-Path -LiteralPath $inputs[$architecture]).ProviderPath
    $sig = Get-AuthenticodeSignature -LiteralPath $path
    if ($sig.Status -ne 'Valid' -or !$sig.SignerCertificate -or $sig.SignerCertificate.Thumbprint.ToUpperInvariant() -ne $expected) {
        throw "Unsigned, invalid, or unexpected publisher for $architecture. No public download was staged."
    }
    $stream = [IO.File]::OpenRead($path)
    try {
        $reader = [IO.BinaryReader]::new($stream)
        if ($stream.Length -lt 128 -or $reader.ReadUInt16() -ne 0x5A4D) { throw "Not a Windows EXE for $architecture." }
        $stream.Position = 0x3c
        $offset = $reader.ReadUInt32()
        if ($offset -gt ($stream.Length - 6)) { throw "Invalid executable header for $architecture." }
        $stream.Position = $offset
        if ($reader.ReadUInt32() -ne 0x4550 -or $reader.ReadUInt16() -ne $machines[$architecture]) { throw "Unexpected EXE architecture for $architecture." }
    } finally {
        $stream.Dispose()
    }
    $images[$architecture] = $path
}
$root = (Resolve-Path -LiteralPath $PublicRoot).ProviderPath
$dir = Join-Path $root 'downloads\nolvya-deck'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$out = [ordered]@{}
foreach ($architecture in $inputs.Keys) {
    $file = "Nolvya-Deck-Companion-$Version-$architecture.exe"
    $target = Join-Path $dir $file
    if ((Test-Path -LiteralPath $target) -and (Get-FileHash -LiteralPath $target).Hash -ne (Get-FileHash -LiteralPath $images[$architecture]).Hash) {
        throw "Do not replace an existing release binary. Stage a new version."
    }
    Copy-Item -LiteralPath $images[$architecture] -Destination $target -Force
    $out[$architecture] = "/downloads/nolvya-deck/$file"
}
$tmp = Join-Path $dir ("releases-" + [Guid]::NewGuid().ToString('N') + ".tmp")
try {
    [IO.File]::WriteAllText($tmp,($out | ConvertTo-Json -Compress),[Text.UTF8Encoding]::new($false))
    [IO.File]::Move($tmp,(Join-Path $dir 'releases.json'),$true)
} finally {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp }
}
Write-Output "Windows downloads staged for release $Version."
