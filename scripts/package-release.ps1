$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$distPath = Join-Path $projectRoot 'dist'
$primaryArchivePath = Join-Path $projectRoot 'wrestling-arena-playgama.zip'
$compatArchivePath = Join-Path $projectRoot 'wrestling-arena-playgama-sdk.zip'
$temporaryArchivePath = Join-Path $projectRoot 'wrestling-arena-playgama.tmp.zip'

if (-not (Test-Path -LiteralPath (Join-Path $distPath 'index.html'))) {
  throw 'Production dist/index.html is missing. Run npm run build first.'
}
if (-not (Test-Path -LiteralPath (Join-Path $distPath 'playgama-bridge-config.json'))) {
  throw 'Production Playgama Bridge config is missing from dist.'
}
if (-not (Test-Path -LiteralPath (Join-Path $distPath 'playgama-bridge.js'))) {
  throw 'Bundled Playgama Bridge fallback is missing from dist.'
}

$requiredAudioAssets = @(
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
foreach ($audioAsset in $requiredAudioAssets) {
  $audioAssetPath = Join-Path $distPath ($audioAsset.Replace('/', '\'))
  if (-not (Test-Path -LiteralPath $audioAssetPath -PathType Leaf)) {
    throw "Required production audio asset is missing: $audioAsset"
  }
}

$config = Get-Content -LiteralPath (Join-Path $distPath 'playgama-bridge-config.json') -Raw |
  ConvertFrom-Json
if ($config.sendAnalyticsEvents -ne $false) {
  throw 'Bridge analytics must remain disabled in the release config.'
}

$sourceFiles = @(Get-ChildItem -LiteralPath $distPath -File -Recurse)
if ($sourceFiles.Count -eq 0) {
  throw 'Production dist contains no files.'
}
if ($sourceFiles | Where-Object {
  $_.Extension -eq '.map' -or $_.FullName -match '[\\/](?:\.git|node_modules|temp|tmp)[\\/]'
}) {
  throw 'Production dist contains source maps or development-only files.'
}

$html = Get-Content -LiteralPath (Join-Path $distPath 'index.html') -Raw
if ($html -notmatch 'https://bridge\.playgama\.com/v2/stable/playgama-bridge\.js') {
  throw 'The stable Playgama Bridge loader is missing from production index.html.'
}
$localReferences = [regex]::Matches($html, '(?i)\b(?:src|href)\s*=\s*["'']([^"'']+)["'']')
foreach ($reference in $localReferences) {
  $url = $reference.Groups[1].Value
  if ($url -match '^(?:https?:|data:|//|#)') { continue }
  $relativePath = ($url -split '[?#]')[0] -replace '^\./', ''
  $relativePath = $relativePath.Replace('/', '\')
  if (-not (Test-Path -LiteralPath (Join-Path $distPath $relativePath) -PathType Leaf)) {
    throw "Production asset reference is missing: $url"
  }
}

$appBootstrap = Get-ChildItem -LiteralPath (Join-Path $distPath 'assets') -Filter 'index-*.js' |
  Select-Object -First 1
if (-not $appBootstrap) { throw 'Compiled application bootstrap is missing from dist/assets.' }
$bootstrapSource = Get-Content -LiteralPath $appBootstrap.FullName -Raw
foreach ($requiredCall in @('initialize', 'isInitialized', 'game_ready', 'in_game_loading_started', 'in_game_loading_stopped')) {
  if (-not $bootstrapSource.Contains($requiredCall)) {
    throw "Compiled application bootstrap is missing required Bridge integration: $requiredCall"
  }
}

$cssFiles = @(Get-ChildItem -LiteralPath $distPath -Filter '*.css' -File -Recurse)
foreach ($cssFile in $cssFiles) {
  $css = Get-Content -LiteralPath $cssFile.FullName -Raw
  foreach ($match in [regex]::Matches($css, 'url\(\s*["'']?([^)"'']+)["'']?\s*\)')) {
    $url = $match.Groups[1].Value
    if ($url -match '^(?:https?:|data:|//|#)') { continue }
    $relativePath = ($url -split '[?#]')[0] -replace '^\./', ''
    $relativePath = $relativePath.Replace('/', '\')
    if (-not (Test-Path -LiteralPath (Join-Path $cssFile.DirectoryName $relativePath) -PathType Leaf)) {
      throw "Production CSS asset reference is missing: $url"
    }
  }
}

$entryFiles = @()
foreach ($file in $sourceFiles) {
  $relativePath = $file.FullName.Substring($distPath.Length).TrimStart([char[]]@('\', '/'))
  $entryName = $relativePath.Replace('\', '/')
  if ($entryName -match '(^|/)(?:\.git|node_modules|temp|tmp)(/|$)' -or $entryName.EndsWith('.map')) {
    throw "Disallowed file in production package: $entryName"
  }
  $entryFiles += [pscustomobject]@{ File = $file; Name = $entryName }
}

if (Test-Path -LiteralPath $temporaryArchivePath) {
  Remove-Item -LiteralPath $temporaryArchivePath -Force
}
$fileStream = [System.IO.File]::Open(
  $temporaryArchivePath,
  [System.IO.FileMode]::CreateNew,
  [System.IO.FileAccess]::ReadWrite,
  [System.IO.FileShare]::None
)
try {
  $archive = [System.IO.Compression.ZipArchive]::new(
    $fileStream,
    [System.IO.Compression.ZipArchiveMode]::Create,
    $false
  )
  try {
    foreach ($item in $entryFiles) {
      $entry = $archive.CreateEntry($item.Name, [System.IO.Compression.CompressionLevel]::Optimal)
      $entry.LastWriteTime = [DateTimeOffset]::new(2020, 1, 1, 0, 0, 0, [TimeSpan]::Zero)
      $inputStream = [System.IO.File]::OpenRead($item.File.FullName)
      $outputStream = $entry.Open()
      try {
        $inputStream.CopyTo($outputStream)
      } finally {
        $outputStream.Dispose()
        $inputStream.Dispose()
      }
    }
  } finally {
    $archive.Dispose()
  }
} finally {
  if (-not $fileStream.SafeFileHandle.IsClosed) { $fileStream.Dispose() }
}

Move-Item -LiteralPath $temporaryArchivePath -Destination $primaryArchivePath -Force
Copy-Item -LiteralPath $primaryArchivePath -Destination $compatArchivePath -Force

$zip = [System.IO.Compression.ZipFile]::OpenRead($primaryArchivePath)
try {
  $entryNames = @($zip.Entries | ForEach-Object { $_.FullName })
  if ($entryNames -contains 'dist/index.html' -or $entryNames -notcontains 'index.html') {
    throw 'Archive root layout is invalid; index.html must be at the ZIP root.'
  }
  foreach ($entryName in $entryNames) {
    if ($entryName.Contains('\')) { throw "ZIP entry uses a Windows path separator: $entryName" }
    if ($entryName.EndsWith('.map') -or $entryName -match '(^|/)(?:\.git|node_modules|temp|tmp)(/|$)') {
      throw "ZIP contains a disallowed file: $entryName"
    }
  }
  foreach ($requiredEntry in @(
    'index.html',
    'playgama-bridge-config.json',
    'playgama-bridge.js'
  ) + $requiredAudioAssets) {
    if ($entryNames -notcontains $requiredEntry) { throw "ZIP is missing $requiredEntry" }
  }
  if ($entryNames.Count -ne $entryFiles.Count) {
    throw 'ZIP entry count does not match the production dist file count.'
  }
} finally {
  $zip.Dispose()
}

$primaryHash = (Get-FileHash -LiteralPath $primaryArchivePath -Algorithm SHA256).Hash
$compatHash = (Get-FileHash -LiteralPath $compatArchivePath -Algorithm SHA256).Hash
if ($primaryHash -ne $compatHash) { throw 'Compatibility archive is not identical to the release archive.' }

Get-Item -LiteralPath $primaryArchivePath, $compatArchivePath |
  Select-Object Name, Length, LastWriteTime
