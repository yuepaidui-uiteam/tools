$ErrorActionPreference = 'Stop'
$page = Get-Content -Raw (Join-Path $PSScriptRoot '..\svga-preview.html')
foreach ($id in @('prevFrameButton','nextFrameButton','frameCounter','timeline')) {
  if (-not $page.Contains(('id="' + $id + '"'))) { throw ('missing control: ' + $id) }
}
if (-not $page.Contains('timeline.addEventListener') -or -not $page.Contains('player.renderer.drawFrame')) { throw 'timeline binding missing' }
if (-not $page.Contains("prevFrameButton.addEventListener('click'" ) -or -not $page.Contains('Number(timeline.value)-1')) { throw 'previous frame logic missing' }
if (-not $page.Contains("nextFrameButton.addEventListener('click'" ) -or -not $page.Contains('Number(timeline.value)+1')) { throw 'next frame logic missing' }
if (-not $page.Contains('frameCounter.textContent')) { throw 'frame counter update missing' }
if (-not $page.Contains('background:#1e1d43')) { throw 'drop zone background missing' }
if (-not $page.Contains('.drop-zone[hidden]') -or -not $page.Contains('display:none')) { throw 'hidden drop zone rule missing' }
if (-not $page.Contains('id="playPauseButton"')) { throw 'single play pause button missing' }
if (-not $page.Contains('isPlaying = false')) { throw 'playback state variable missing' }
if (-not $page.Contains('iconSvg') -or -not $page.Contains('playPauseButton.innerHTML')) { throw 'play pause svg icon update missing' }
if (-not $page.Contains('title="上一帧"') -or -not $page.Contains('title="下一帧"')) { throw 'frame button titles missing' }
if (-not $page.Contains('class="preview-head"') -or -not $page.Contains('class="background-control"')) { throw 'background control is not in preview header' }
if (-not $page.Contains("iconSvg(playing ? 'pause' : 'play')")) { throw 'play pause icon toggle missing' }
if (-not $page.Contains('.background-control select')) { throw 'background select styling missing' }
if (-not $page.Contains('player.currentFrame = frame')) { throw 'player frame assignment missing' }
foreach ($extension in @('.svga','.json','.lottie','.zip','.gif','.webp')) { if (-not $page.Contains($extension)) { throw ('file format missing: ' + $extension) } }
if (-not $page.Contains('id="exportPngZipButton"') -or -not $page.Contains('exportFrameZip(currentSource')) { throw 'PNG sequence ZIP export missing' }
if ($page.Contains('id="chooseAnotherButton"')) { throw 'redundant choose-another button must be removed' }
$assetListPos = $page.IndexOf('id="assetList"')
$exportButtonPos = $page.IndexOf('id="exportPngZipButton"')
if ($assetListPos -lt 0 -or $exportButtonPos -lt $assetListPos) { throw 'export button must be at the bottom of file information panel' }
if (-not $page.Contains('</div><p class="status" id="status" role="status" aria-live="polite"></p></div>')) { throw 'status messages must be inside the preview frame, before the playback controls' }
if ($page.Contains('id="exportProgress"')) { throw 'export progress should remain on the button instead of using a separate line' }
if (-not $page.Contains('.info-export-row button.primary')) { throw 'export button should use the page primary style' }
if (-not $page.Contains('.info-export-row { border:0; display:grid; gap:10px; margin-top:16px; padding-top:0; }')) { throw 'export area should sit closer to the asset list without a divider line' }
if (-not $page.Contains('.svga-panel h2.asset-heading { margin:16px 0; }') -or -not $page.Contains('.asset-list { display:flex; flex-direction:column; gap:16px; list-style:none; margin:0; max-height:220px; overflow:auto; padding:0; }') -or -not $page.Contains('gap:10px; padding:0; }') -or -not $page.Contains('.info-export-row { border:0; display:grid; gap:10px; margin-top:16px; padding-top:0; }')) { throw 'right panel sections and asset rows should use consistent 16px spacing' }
if (-not $page.Contains('cdnjs.cloudflare.com/ajax/libs/lottie-web/5.13.0') -or -not $page.Contains('gifuct-js@2.1.2')) { throw 'pinned CDN dependencies missing' }
if (-not $page.Contains('window.ImageDecoder') -or -not $page.Contains('decodedImageDimensions(image)')) { throw 'animated WebP frame dimensions must come from its decoded frame' }
if (-not $page.Contains('await decoder.completed') -or -not $page.Contains('image.duration') -or -not $page.Contains('image.duration)/1000')) { throw 'animated WebP metadata must be read from every decoded frame' }
if (-not $page.Contains('normalizeFrameTiming(frameCount,durations)')) { throw 'frame count and frame durations must be normalized together' }
if (-not $page.Contains('usedSvgaImages(source.assetItem)') -or -not $page.Contains('assetItem:item')) { throw 'SVGA assets must reach the asset list and be filtered by sprite references' }
if (-not $page.Contains('createFrameThumbnails(source,token)') -or -not $page.Contains('thumbnailBlob(frame)')) { throw 'formats without extractable image assets must show PNG frame thumbnails' }
if (-not $page.Contains('framePngName(index,source.frameCount)') -or -not $page.Contains('framePngName, exportFrameZip')) { throw 'frame thumbnail names must match exported PNG names' }
if (-not $page.Contains('exportButton.textContent=metadata?') -or -not $page.Contains('`正在导出 ${done} / ${total} 帧`') -or -not $page.Contains('`导出完成，共 ${currentFrames} 帧`') -or -not $page.Contains('`正在打包 ZIP ${Math.round(metadata.percent)}%`')) { throw 'export progress and completion must appear on the button' }
if (-not $page.Contains('grid-template-columns:1fr;') -or -not $page.Contains('.info-item { align-items:center;') -or -not $page.Contains('display:flex; justify-content:space-between;')) { throw 'file information must display as one label-value row per item' }
if (-not $page.Contains('.info-item span { color:var(--svga-muted); font-size:12px; }') -or -not $page.Contains('.info-item strong { font-size:12px;')) { throw 'file information labels and values must use the same font size' }
if (-not $page.Contains('.info-grid { background:#0e1323; border:1px solid #252e4d; border-radius:9px; display:grid; gap:0;') -or -not $page.Contains('.info-item { align-items:center; background:transparent; border:0; border-bottom:1px solid #252e4d;')) { throw 'file information rows must share one compact outer box' }
if (-not $page.Contains('.svga-grid { align-items:stretch;') -or -not $page.Contains('.svga-grid > .svga-panel { display:flex; flex-direction:column;') -or -not $page.Contains('.svga-grid > .svga-panel:first-child .player-shell { flex:1;') -or -not $page.Contains('.svga-grid > .svga-panel:last-child .asset-list { flex:1 1 220px;')) { throw 'preview and file information content should fill equally tall panels' }
if (-not $page.Contains('.status { background:#0e1323cc; border-radius:8px; bottom:14px; color:var(--svga-muted); font-size:13px; left:14px; margin:0; max-width:calc(100% - 28px); padding:10px 12px; position:absolute; right:14px; z-index:3; }') -or -not $page.Contains('.status:empty { display:none; }')) { throw 'status messages should overlay the bottom of the preview frame without moving playback controls' }
if (-not $page.Contains('overflow:auto; padding:0;') -or -not $page.Contains('.svga-grid > .svga-panel:last-child .asset-list { flex:1 1 220px; height:0; max-height:320px; min-height:180px;')) { throw 'asset thumbnails must remain inside a bounded scroll area' }
if (-not $page.Contains('source.assetItems=(candidate.data.assets||[])')) { throw 'Lottie image assets should be shown when available' }
if (-not $page.Contains('value instanceof ImageBitmap') -or -not $page.Contains('drawImage(value,0,0)')) { throw 'decoded SVGA image assets must be converted to visible previews' }
if (-not $page.Contains('assets/tools/animation-frame-core.js') -or $page.Contains('<script type="module">')) { throw 'classic local script compatibility missing' }
if (-not $page.Contains("playerShell.addEventListener('drop'")) { throw 'drop target should remain available after loading' }
if (-not $page.Contains('isExporting=true') -or -not $page.Contains('isExporting=false')) { throw 'export must lock and restore playback controls' }
if ($page.Contains('setStatus(`${file.name}')) { throw 'successful load should not show a status notice' }
if ($page.Contains("setStatus('PNG")) { throw 'successful PNG export should not show a status notice' }
if (-not $page.Contains('anchor.download=`${currentFilename}.zip`') -or $page.Contains('_png_frames.zip')) { throw 'PNG ZIP should use the animation name without an added suffix' }
if ($page.Contains('.player-shell { background-color:#252b40; background-image:linear-gradient')) { throw 'checkerboard must not cover the preview container outside the actual canvas' }
if (-not $page.Contains('#player canvas { background-color:#252b40; background-image:linear-gradient')) { throw 'checkerboard must be shown behind transparent pixels inside the actual animation canvas' }
if (-not $page.Contains('.player-shell.bg-light #player canvas')) { throw 'light checkerboard selection must apply to the actual canvas' }
$lightCanvasRule = [regex]::Match($page, '\.player-shell\.bg-light #player canvas \{([^}]*)\}').Groups[1].Value
if (-not $lightCanvasRule.Contains('data:image/svg+xml') -or $lightCanvasRule.Contains('linear-gradient')) { throw 'light checkerboard should use square cells instead of triangular gradients' }
if (-not $lightCanvasRule.Contains("width='24' height='24'") -or -not $lightCanvasRule.Contains('h12v12') -or -not $lightCanvasRule.Contains('background-size:24px 24px')) { throw 'light checker cells should match the 12px cells in the dark checkerboard' }
foreach ($background in @('light','white','black','blue','green','yellow','red')) { if ($page.Contains('.player-shell.bg-' + $background + ' {')) { throw ('background selection must not recolor the preview frame: ' + $background) } }
Write-Output 'PASS'
