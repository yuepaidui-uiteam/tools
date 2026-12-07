(function exposeAnimationFrameCore(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AnimationFrameCore = api;
})(globalThis, function createAnimationFrameCore() {
function clampFrameIndex(index, frameCount) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0));
  if (!count) return 0;
  return Math.max(0, Math.min(Math.floor(Number(index) || 0), count - 1));
}

function frameDurationAt(durations, index, fallback = 100) {
  const value = Number(durations?.[index]);
  return Number.isFinite(value) && value > 0 ? value : Math.max(1, Number(fallback) || 100);
}

function framePngName(index, frameCount) {
  const digits = Math.max(4, String(Math.max(1, Number(frameCount) || 1)).length);
  return `frame_${String(Math.max(0, Math.floor(Number(index) || 0) + 1)).padStart(digits, '0')}.png`;
}

function decodedImageDimensions(image) {
  const width = Number(image?.displayWidth || image?.codedWidth || image?.width || 0);
  const height = Number(image?.displayHeight || image?.codedHeight || image?.height || 0);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new Error('解码帧尺寸无效');
  }
  return { width: Math.round(width), height: Math.round(height) };
}

function normalizeFrameTiming(frameCount, durations, fallback = 100) {
  const count = Number(frameCount);
  if (!Number.isInteger(count) || count < 1) throw new Error('动画帧数无效');
  if (!Array.isArray(durations) || durations.length !== count) throw new Error('帧数与时长数量不一致');
  const safeFallback = Math.max(1, Number(fallback) || 100);
  const safeDurations = durations.map((value) => {
    const duration = Number(value);
    return Number.isFinite(duration) && duration > 0 ? duration : safeFallback;
  });
  const duration = safeDurations.reduce((sum, value) => sum + value, 0);
  return { frameCount: count, durations: safeDurations, duration, fps: count * 1000 / duration };
}

function selectUsedSvgaImages(images = {}, sprites = []) {
  const result = {};
  const seen = new Set();
  for (const sprite of sprites || []) {
    const key = String(sprite?.imageKey || '');
    if (!key || seen.has(key) || !Object.prototype.hasOwnProperty.call(images || {}, key)) continue;
    seen.add(key);
    result[key] = images[key];
  }
  return result;
}

async function exportFrameZip(frameSource, { createZip, onProgress = () => {}, onFrame = () => {} } = {}) {
  if (!frameSource || !Number.isInteger(frameSource.frameCount) || frameSource.frameCount < 1) throw new Error('动画没有可导出的帧');
  if (typeof createZip !== 'function') throw new Error('ZIP 导出器不可用');
  const zip = createZip();
  for (let index = 0; index < frameSource.frameCount; index += 1) {
    const blob = await frameSource.renderFrame(index);
    if (!(blob instanceof Blob) || blob.type !== 'image/png') throw new Error(`第 ${index + 1} 帧未生成 PNG`);
    zip.file(framePngName(index, frameSource.frameCount), blob);
    await onFrame(index);
    onProgress(index + 1, frameSource.frameCount);
  }
  return zip.generateAsync({ type: 'blob' }, (metadata) => onProgress(frameSource.frameCount, frameSource.frameCount, metadata.percent));
}
return { clampFrameIndex, frameDurationAt, framePngName, exportFrameZip, decodedImageDimensions, normalizeFrameTiming, selectUsedSvgaImages };
});
