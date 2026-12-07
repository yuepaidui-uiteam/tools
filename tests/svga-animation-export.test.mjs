import assert from 'node:assert/strict';
import test from 'node:test';
import core from '../assets/tools/animation-frame-core.js';
const { clampFrameIndex, frameDurationAt, framePngName, exportFrameZip, decodedImageDimensions, normalizeFrameTiming, selectUsedSvgaImages } = core;

test('selects only images referenced by SVGA sprites in sprite order', () => {
  const images = { charm: new Uint8Array([1]), unused: new Uint8Array([2]), spark: new Uint8Array([3]) };
  const sprites = [{ imageKey: 'spark' }, { imageKey: 'charm' }, { imageKey: 'spark' }, { imageKey: 'missing' }];
  assert.deepEqual(selectUsedSvgaImages(images, sprites), { spark: images.spark, charm: images.charm });
});

test('returns no SVGA images when there are no sprite references', () => {
  assert.deepEqual(selectUsedSvgaImages({ unused: new Uint8Array([1]) }, []), {});
});

test('uses decoded VideoFrame dimensions rather than ImageTrack dimensions', () => {
  assert.deepEqual(decodedImageDimensions({ displayWidth: 320, displayHeight: 180 }), { width: 320, height: 180 });
});

test('rejects decoded images without positive dimensions', () => {
  assert.throws(() => decodedImageDimensions({ displayWidth: 0, displayHeight: 180 }), /尺寸无效/);
});

test('derives average fps and duration from every actual frame delay', () => {
  assert.deepEqual(normalizeFrameTiming(3, [40, 60, 100]), {
    frameCount: 3,
    durations: [40, 60, 100],
    duration: 200,
    fps: 15,
  });
});

test('requires a duration entry for each actual frame', () => {
  assert.throws(() => normalizeFrameTiming(3, [40, 60]), /帧数与时长数量不一致/);
});

test('clamps frame indices to available frames', () => {
  assert.equal(clampFrameIndex(-3, 4), 0);
  assert.equal(clampFrameIndex(9, 4), 3);
  assert.equal(clampFrameIndex(1.8, 4), 1);
});

test('uses per-frame duration with a safe fallback', () => {
  assert.equal(frameDurationAt([80, 120], 1, 30), 120);
  assert.equal(frameDurationAt([80], 4, 30), 30);
});

test('names frames with one-based zero-padded sequence numbers', () => {
  assert.equal(framePngName(0, 60), 'frame_0001.png');
  assert.equal(framePngName(59, 60), 'frame_0060.png');
});

test('exports exactly one ordered PNG per frame and reports progress', async () => {
  const files = [];
  const progress = [];
  const zip = {
    file(name, blob) { files.push({ name, blob }); },
    async generateAsync() { return new Blob(['zip']); },
  };
  const result = await exportFrameZip({
    frameCount: 3,
    async renderFrame(index) { return new Blob([String(index)], { type: 'image/png' }); },
  }, { createZip: () => zip, onProgress: (done, total) => progress.push([done, total]) });

  assert.deepEqual(files.map((entry) => entry.name), ['frame_0001.png', 'frame_0002.png', 'frame_0003.png']);
  assert.deepEqual(await Promise.all(files.map(async ({ blob }) => blob.text())), ['0', '1', '2']);
  assert.deepEqual(progress, [[1, 3], [2, 3], [3, 3]]);
  assert.equal(await result.text(), 'zip');
});

test('does not generate a partial archive if rendering fails', async () => {
  let generated = false;
  await assert.rejects(exportFrameZip({ frameCount: 2, async renderFrame(index) { if (index) throw new Error('render failed'); return new Blob(['ok'], { type: 'image/png' }); } }, {
    createZip: () => ({ file() {}, async generateAsync() { generated = true; } }),
  }), /render failed/);
  assert.equal(generated, false);
});
