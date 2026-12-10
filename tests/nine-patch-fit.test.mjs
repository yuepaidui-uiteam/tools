import assert from 'node:assert/strict';
import test from 'node:test';
import { clampEditorZoom, editorDisplayScale, fitScaleForFrame, previewResizeDelta } from '../assets/tools/nine-patch.mjs';

test('scales an image down when it is larger than the editor frame', () => {
  const scale = fitScaleForFrame(1202, 802, 600, 400);
  assert.ok(scale < 1);
  assert.ok(1202 * scale <= 544);
  assert.ok(802 * scale <= 344);
});

test('keeps small images enlarged for editing, up to the existing maximum', () => {
  assert.equal(fitScaleForFrame(20, 20, 600, 400, 56), 8);
});

test('limits editor zoom to 25% through 400%', () => {
  assert.equal(clampEditorZoom(0), 25);
  assert.equal(clampEditorZoom(125), 125);
  assert.equal(clampEditorZoom(425), 400);
});

test('applies editor zoom on top of fit scale without changing source dimensions', () => {
  assert.equal(editorDisplayScale(0.5, 100), 0.5);
  assert.equal(editorDisplayScale(0.5, 200), 1);
  assert.equal(editorDisplayScale(0.5, 400), 2);
});

test('maps preview drag distance back to canvas pixels when zoomed out', () => {
  assert.equal(previewResizeDelta(40, 0.25), 160);
  assert.equal(previewResizeDelta(40, 1), 40);
});
