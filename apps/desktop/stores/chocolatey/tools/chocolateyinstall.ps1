$ErrorActionPreference = 'Stop';

$url = 'https://github.com/jamitd/JAM-Vault-Clients/releases/download/desktop-v__version__/__artifact_prefix__JAM-Vault-Installer-__version__.exe'
$checksum = '__checksum__'

$packageArgs = @{
  packageName   = 'jamvault'
  fileType      = 'EXE'
  softwareName  = 'JAM Vault'
  url           = $url
  checksum      = $checksum
  checksumType  = 'sha256'
  silentArgs    = '/S'
  validExitCodes= @(0)
}

Install-ChocolateyPackage @packageArgs
