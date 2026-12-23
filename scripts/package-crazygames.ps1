$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$distPath = Join-Path $projectRoot 'dist'
$archivePath = Join-Path $projectRoot 'wrestling-arena-crazygames.zip'
$tempPath = Join-Path $projectRoot 'wrestling-arena-crazygames.tmp.zip'

if (-not (Test-Path -LiteralPath (Join-Path $distPath 'index.html') -PathType Leaf)) {
  throw 'Production dist/index.html is missing. Run npm run build first.'
}

$files = @(Get-ChildItem -LiteralPath $distPath -File -Recurse)
if ($files.Count -eq 0) { throw 'Production dist contains no files.' }
if ($files | Where-Object { $_.Extension -eq '.map' -or $_.FullName -match '[\\/](?:\.git|node_modules|temp|tmp)[\\/]' }) {
  throw 'Production dist contains source maps or development-only files.'
}

$requiredAudio = @(
  'audio/CREDITS.txt',
  'audio/punch-1.ogg',
  'audio/punch-2.ogg',
  'audio/kick-heavy.ogg',
  'audio/throw-heavy.ogg',
  'audio/ui-click.ogg',
  'audio/ui-select.ogg',
  'audio/ui-confirm.ogg',
  'audio/match-win.ogg',
  'audio/match-loss.ogg'
)
foreach ($asset in $requiredAudio) {
  $path = Join-Path $distPath ($asset.Replace('/', '\'))
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing required game asset: $asset" }
}

$html = Get-Content -LiteralPath (Join-Path $distPath 'index.html') -Raw
if ($html -notmatch 'src="/?assets/[^"]+\.js"|src="[^"]+\.js"') {
  throw 'Compiled JavaScript entry point is missing from index.html.'
}

$entries = @()
foreach ($file in $files) {
  $relative = $file.FullName.Substring($distPath.Length).TrimStart([char[]]@('\', '/'))
  $name = $relative.Replace('\', '/')
  if ($name.Contains('\') -or $name.EndsWith('.map')) { throw "Invalid archive entry: $name" }
  $entries += [pscustomobject]@{ File = $file; Name = $name }
}

if (Test-Path -LiteralPath $tempPath) { Remove-Item -LiteralPath $tempPath -Force }
$stream = [System.IO.File]::Open($tempPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
try {
  $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
  try {
    foreach ($item in $entries) {
      $entry = $zip.CreateEntry($item.Name, [System.IO.Compression.CompressionLevel]::Optimal)
      $entry.LastWriteTime = [DateTimeOffset]::new(2020, 1, 1, 0, 0, 0, [TimeSpan]::Zero)
      $sourceStream = [System.IO.File]::OpenRead($item.File.FullName)
      $output = $entry.Open()
      try { $sourceStream.CopyTo($output) } finally { $output.Dispose(); $sourceStream.Dispose() }
    }
  } finally { $zip.Dispose() }
} finally { if (-not $stream.SafeFileHandle.IsClosed) { $stream.Dispose() } }

Move-Item -LiteralPath $tempPath -Destination $archivePath -Force
$verify = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
try {
  $names = @($verify.Entries | ForEach-Object { $_.FullName })
  if ($names -notcontains 'index.html' -or $names -contains 'dist/index.html') {
    throw 'ZIP must contain index.html at its root, not inside a dist folder.'
  }
  foreach ($name in $names) {
    if ($name.Contains('\\') -or $name.EndsWith('.map')) { throw "Invalid ZIP entry: $name" }
  }
  foreach ($asset in $requiredAudio) {
    if ($names -notcontains $asset) { throw "ZIP is missing required asset: $asset" }
  }
  if ($names.Count -ne $entries.Count) { throw 'ZIP entry count does not match the production build.' }
} finally { $verify.Dispose() }

Get-Item -LiteralPath $archivePath | Select-Object Name, Length, LastWriteTime
Get-FileHash -LiteralPath $archivePath -Algorithm SHA256
