import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let spec;
try { spec = require('../assets/tools/party-slice-spec.js'); } catch (_) { spec = null; }

function requireSpec() {
  assert.ok(spec, 'PartySliceSpec helper must be available');
  return spec;
}

const png = (name, size = 1024) => ({ name, type: 'image/png', size });
const svga = (name, size = 1024) => ({ name, type: 'application/octet-stream', size });
const metadata = (width, height, overrides = {}) => ({
  width, height, frameCount: 30, fps: 15, estimatedMemoryBytes: 1024 * 1024,
  ...overrides
});

test('defines four named profiles and keeps legacy acceptance unrestricted', () => {
  const api = requireSpec();
  assert.deepEqual(['legacy', 'low', 'medium', 'high'].map((key) => api.getProfile(key).label), ['旧规范', '低', '中', '高']);
  assert.equal(api.validateBackground(png('background.png', 60 * 1024), { width: 1, height: 1 }, 'legacy').ok, true);
  assert.equal(api.validateDecoration(svga('left.svga'), null, 'legacy', 'left').ok, true);
});

test('uses the requested asymmetric text margins for low/medium and symmetric margins for high', () => {
  const api = requireSpec();
  assert.deepEqual(api.getTextMargins('low'), { left: 70, right: 40 });
  assert.deepEqual(api.getTextMargins('medium'), { left: 70, right: 40 });
  assert.deepEqual(api.getTextMargins('high'), { left: 70, right: 70 });
  assert.deepEqual(api.getTextMargins('legacy'), { left: 42, right: 42 });
});

test('scales text margins with preview height and centers text within the remaining space', () => {
  const api = requireSpec();
  assert.deepEqual(api.getTextLayout('medium', { width: 84, actualBoundingBoxLeft: 40, actualBoundingBoxRight: 41 }, 191, 10, 80), {
    left: 70, right: 40, centerX: 120, maxWidth: null
  });
  assert.deepEqual(api.getTextLayout('medium', { width: 112, actualBoundingBoxLeft: 53.625, actualBoundingBoxRight: 55 }, 259.875, 10, 110), {
    left: 96.25, right: 55, centerX: 159.875, maxWidth: null
  });
  const legacy = api.getTextLayout('legacy', { width: 80, actualBoundingBoxLeft: 39, actualBoundingBoxRight: 40 }, 164, 12, 80);
  assert.deepEqual(legacy, { left: 42, right: 42, centerX: 94, maxWidth: 152 });
});

test('validates new-profile background as a 210x120 PNG up to 50 KiB', () => {
  const api = requireSpec();
  assert.equal(api.validateBackground(png('bg.png', 50 * 1024), { width: 210, height: 120 }, 'high').ok, true);
  assert.equal(api.validateBackground(png('bg.png', 50 * 1024 + 1), { width: 210, height: 120 }, 'low').ok, false);
  assert.equal(api.validateBackground({ name: 'bg.jpg', type: 'image/jpeg', size: 12 }, { width: 210, height: 120 }, 'medium').ok, false);
  assert.equal(api.validateBackground(png('bg.png'), { width: 211, height: 120 }, 'high').ok, false);
  assert.equal(api.validateBackground({ ...png('renamed-jpeg.png'), signatureValid: false }, { width: 210, height: 120 }, 'high').ok, false);
});

test('uses exact low, medium, and high decoration dimensions per side', () => {
  const api = requireSpec();
  assert.deepEqual(['low', 'medium', 'high'].map((grade) => [
    api.getProfile(grade).sides.left.width,
    api.getProfile(grade).sides.left.height,
    api.getProfile(grade).sides.right.width,
    api.getProfile(grade).sides.right.height
  ]), [[100, 80, 70, 80], [100, 80, 70, 80], [100, 80, 100, 80]]);
  assert.equal(api.validateDecoration(png('left.png', 50 * 1024), { width: 100, height: 80 }, 'high', 'left').ok, true);
  assert.equal(api.validateDecoration(png('right.png'), { width: 70, height: 80 }, 'medium', 'right').ok, true);
  assert.equal(api.validateDecoration(png('right.png'), { width: 100, height: 80 }, 'medium', 'right').ok, false);
  assert.equal(api.validateDecoration(png('left.png', 50 * 1024 + 1), { width: 100, height: 80 }, 'medium', 'left').ok, false);
  assert.equal(api.validateDecoration({ ...png('renamed-jpeg.png'), signatureValid: false }, { width: 100, height: 80 }, 'medium', 'left').ok, false);
});

test('low rejects SVGA while medium and high accept PNG and valid SVGA', () => {
  const api = requireSpec();
  assert.equal(api.validateDecoration(svga('left.svga'), metadata(100, 80), 'low', 'left').ok, false);
  assert.equal(api.validateDecoration(svga('left.svga'), metadata(100, 80), 'medium', 'left').ok, true);
  assert.equal(api.validateDecoration(svga('right.svga'), metadata(100, 80), 'high', 'right').ok, true);
  assert.equal(api.validateDecoration(png('left.png'), { width: 100, height: 80 }, 'medium', 'left').ok, true);
});

test('checks every SVGA size, duration, frame, and memory limit independently', () => {
  const api = requireSpec();
  const validFile = svga('left.svga', 3 * 1024 * 1024);
  assert.equal(api.validateSvga(validFile, metadata(100, 80), 'medium', 'left').ok, true);
  assert.equal(api.validateSvga(svga('left.svga', 3 * 1024 * 1024 + 1), metadata(100, 80), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(100, 80, { estimatedMemoryBytes: 5 * 1024 * 1024 + 1 }), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(100, 80, { frameCount: 46, fps: 15 }), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(100, 80, { frameCount: 46, fps: 30 }), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(100, 80, { frameCount: 31, fps: 10 }), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(99, 80), 'medium', 'left').ok, false);
  assert.equal(api.validateSvga(validFile, metadata(100, 79), 'high', 'right').ok, false);
});

test('rejects SVGA when required metadata is unavailable', () => {
  const api = requireSpec();
  const result = api.validateSvga(svga('left.svga'), { width: 100, height: 80 }, 'medium', 'left');
  assert.equal(result.ok, false);
  assert.match(result.reason, /元数据|帧|帧率|内存/);
});

test('estimates SVGA memory as full-canvas RGBA frames plus decoded image assets', () => {
  const api = requireSpec();
  const result = api.estimateSvgaMemory({
    width: 100, height: 80, frameCount: 2,
    images: { a: { byteLength: 1000 }, b: { width: 10, height: 20 } }
  });
  assert.equal(result, 100 * 80 * 4 * 2 + 1000 + 10 * 20 * 4);
});

test('keeps legacy offsets and aligns new-profile decorations to background edges', () => {
  const api = requireSpec();
  assert.deepEqual(api.getDecorationLayout('legacy', 50, 140, 40, 30), {
    leftX: 0, rightX: 160, canvasWidth: 190, backgroundX: 50
  });
  assert.deepEqual(api.getDecorationLayout('medium', 20, 140, 100, 70), {
    leftX: 20, rightX: 90, canvasWidth: 160, backgroundX: 20
  });
});

test('expands the preview canvas when a decoration is wider than the background', () => {
  const api = requireSpec();
  const layout = api.getDecorationLayout('high', 0, 80, 100, 100);
  assert.ok(layout.leftX >= 0 && layout.rightX >= 0 && layout.backgroundX >= 0);
  assert.ok(layout.canvasWidth >= layout.backgroundX + 80);
  assert.equal(layout.rightX + 100, layout.backgroundX + 80);
});
