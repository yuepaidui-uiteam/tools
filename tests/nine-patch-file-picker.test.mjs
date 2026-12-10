import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const html = await readFile(new URL('../nine-patch.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../assets/tools/nine-patch.mjs', import.meta.url), 'utf8');

test('removes the redundant bottom image picker and provides editor zoom controls', () => {
  assert.ok(!html.includes('id="autoStretch"'));
  assert.ok(!html.includes('id="chooseAnotherImage"'));
  assert.ok(html.includes('id="zoomOut"'));
  assert.ok(html.includes('id="zoomValue">100%'));
  assert.ok(html.includes('id="zoomIn"'));
  assert.ok(html.includes('id="previewZoomOut"'));
  assert.ok(html.includes('id="previewZoomValue">100%'));
  assert.ok(html.includes('id="previewZoomIn"'));
  assert.ok(html.includes('class="toolbar-control zoom-control preview-zoom canvas-action-box"'));
  assert.match(html, /\.preview-frame \{[^}]*overflow:auto;/);
  assert.ok(!html.includes('<svg'));
  assert.ok(html.includes('class="toolbar-control zoom-control canvas-action-box"'));
  assert.ok(html.includes('class="toolbar-control canvas-action-box"'));
  assert.match(html, /\.canvas-actions \{[^}]*justify-content:flex-end;/);
  assert.ok(html.includes('.zoom-control { margin-right:auto; }'));
  assert.ok(html.includes('.toolbar-control select option { background:var(--bg); color:var(--text); }'));
  assert.match(html, /\.canvas-actions \.canvas-action-box \{[^}]*background:var\(--bg\);[^}]*border:1px solid var\(--line\);[^}]*height:38px;/);
  assert.ok(html.includes('#editCanvasFrame { align-items:center; display:flex; justify-content:center; overflow:auto; }'));
  assert.ok(html.includes('id="nineFileInput" class="file-input" type="file"'));
  assert.ok(script.includes("elements.zoomOut.addEventListener('click'"));
  assert.ok(script.includes("elements.zoomIn.addEventListener('click'"));
  assert.ok(script.includes("elements.previewZoomOut.addEventListener('click'"));
  assert.ok(script.includes("elements.previewZoomIn.addEventListener('click'"));
  assert.ok(script.includes('elements.previewCanvas.style.transform'));
  assert.ok(script.includes('[document.body, elements.editCanvasFrame].forEach'));
  assert.ok(script.includes("target.addEventListener('drop', loadDroppedFile)"));
  assert.ok(script.includes("target.addEventListener('dragover', prepareDrag)"));
  assert.ok(script.includes('event.preventDefault();') && script.includes('event.dataTransfer.files'));
});
