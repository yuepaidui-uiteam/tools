$ErrorActionPreference = 'Stop'
$pagePath = Get-ChildItem (Join-Path $PSScriptRoot '..') -Filter '*.html' | Where-Object { $_.Name -like '*Party*' } | Select-Object -First 1 -ExpandProperty FullName
if (-not $pagePath) { throw 'Party previewer page missing' }
$page = Get-Content -Raw $pagePath
if (-not $page.Contains('id="specGradeSelect"')) { throw 'grade selector missing' }
foreach ($value in @('legacy','low','medium','high')) {
  if (-not $page.Contains(('value="' + $value + '"'))) { throw ('grade option missing: ' + $value) }
}
foreach ($id in @('backgroundStatus','leftStatus','rightStatus')) {
  if (-not $page.Contains(('id="' + $id + '"'))) { throw ('validation status missing: ' + $id) }
}
if (-not $page.Contains('assets/tools/party-slice-spec.js')) { throw 'grade rules helper is not included' }
if ($page.IndexOf('assets/tools/party-slice-spec.js') -gt $page.IndexOf('PartySliceSpec')) { throw 'grade rules helper must load before app logic' }
if (-not $page.Contains('PartySliceSpec.getDecorationLayout')) { throw 'profile-aware preview layout missing' }
if (-not $page.Contains('PartySliceSpec.getTextMargins') -or -not $page.Contains('PartySliceSpec.getTextLayout')) { throw 'profile-aware text margins missing' }
if (-not $page.Contains('PartySliceSpec.validateBackground') -or -not $page.Contains('PartySliceSpec.validateDecoration')) { throw 'profile-aware asset validation missing' }
if (-not $page.Contains('file.slice(0, 8).arrayBuffer') -or -not $page.Contains('pngSignature')) { throw 'PNG content signature check missing' }
if (-not $page.Contains('type: ''svga'', file, videoItem, metadata')) { throw 'parsed SVGA video item is not cached' }
if (-not $page.Contains('clearImage(kind)')) { throw 'invalid or incompatible assets are not cleared' }
if (-not $page.Contains('PREVIEW_HEIGHTS = [110, 80]') -or -not $page.Contains('id="previewCanvas110"') -or -not $page.Contains('id="previewCanvas"')) { throw 'legacy preview heights changed' }
Write-Output 'PASS'
