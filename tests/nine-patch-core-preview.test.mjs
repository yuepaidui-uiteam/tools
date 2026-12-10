import assert from 'node:assert/strict';
import test from 'node:test';
import { computeNineSlice } from '../assets/tools/nine-patch-core.mjs';

test('keeps fixed nine-patch areas available when the target is smaller than their combined size', () => {
  const model = {
    width: 100,
    height: 40,
    stretchX: [[40, 60]],
    stretchY: [[10, 30]],
    contentX: [],
    contentY: []
  };

  const result = computeNineSlice(model, 40, 10);
  const drawableFixedSlices = result.slices.filter((slice) =>
    !slice.stretchX && !slice.stretchY && slice.source.width > 0 && slice.source.height > 0
      && slice.target.width > 0 && slice.target.height > 0
  );

  assert.equal(result.error, null);
  assert.ok(drawableFixedSlices.length > 0);
});
