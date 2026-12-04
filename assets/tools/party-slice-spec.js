(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PartySliceSpec = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const KiB = 1024;
  const MiB = 1024 * KiB;
  const freezeSide = (width, formats) => Object.freeze({ width, height: 80, formats: Object.freeze(formats) });
  const profiles = Object.freeze({
    legacy: Object.freeze({ key: 'legacy', label: '旧规范', background: null, alignment: 'legacy', sides: Object.freeze({ left: freezeSide(null, ['png', 'svga']), right: freezeSide(null, ['png', 'svga']) }) }),
    low: Object.freeze({ key: 'low', label: '低', background: Object.freeze({ type: 'image/png', width: 210, height: 120, maxBytes: 50 * KiB }), alignment: 'background-edges', sides: Object.freeze({ left: freezeSide(100, ['png']), right: freezeSide(70, ['png']) }) }),
    medium: Object.freeze({ key: 'medium', label: '中', background: Object.freeze({ type: 'image/png', width: 210, height: 120, maxBytes: 50 * KiB }), alignment: 'background-edges', sides: Object.freeze({ left: freezeSide(100, ['png', 'svga']), right: freezeSide(70, ['png', 'svga']) }) }),
    high: Object.freeze({ key: 'high', label: '高', background: Object.freeze({ type: 'image/png', width: 210, height: 120, maxBytes: 50 * KiB }), alignment: 'background-edges', sides: Object.freeze({ left: freezeSide(100, ['png', 'svga']), right: freezeSide(100, ['png', 'svga']) }) })
  });
  const textMargins = Object.freeze({ legacy: Object.freeze({ left: 42, right: 42 }), low: Object.freeze({ left: 70, right: 40 }), medium: Object.freeze({ left: 70, right: 40 }), high: Object.freeze({ left: 70, right: 70 }) });

  const pass = () => ({ ok: true, reason: '' });
  const fail = (reason) => ({ ok: false, reason });
  const imageDimensions = (dimensions) => ({
    width: Number(dimensions && (dimensions.width ?? dimensions.naturalWidth)),
    height: Number(dimensions && (dimensions.height ?? dimensions.naturalHeight))
  });
  const isSvga = (file) => /\.svga$/i.test(file && file.name || '') || /svga/i.test(file && file.type || '');
  const isPng = (file) => Boolean(file && file.signatureValid !== false && (/\.png$/i.test(file.name || '') || file.type === 'image/png'));
  const profileFor = (grade) => profiles[grade] || profiles.legacy;

  function getProfile(grade) { return profileFor(grade); }

  function getTextMargins(grade) { return textMargins[grade] || textMargins.legacy; }

  function getTextLayout(grade, textWidth, backgroundWidth, backgroundX, height) {
    const scale = (Number(height) || 80) / 80;
    const base = getTextMargins(grade);
    const leftBase = base.left * scale;
    const rightBase = base.right * scale;
    const width = Math.max(0, Number(backgroundWidth) || 0);
    const metrics = typeof textWidth === 'object' && textWidth ? textWidth : { width: textWidth };
    const advance = Math.max(0, Number(metrics.width) || 0);
    if (profileFor(grade).key === 'legacy') {
      const extra = Math.max(0, width - advance - leftBase - rightBase) / 2;
      return { left: leftBase + extra, right: rightBase + extra, centerX: (Number(backgroundX) || 0) + width / 2, maxWidth: Math.max(0, width - 12 * scale) };
    }
    const inkLeft = Math.max(0, Number(metrics.actualBoundingBoxLeft) || advance / 2);
    const inkRight = Math.max(0, Number(metrics.actualBoundingBoxRight) || advance / 2);
    const inkWidth = inkLeft + inkRight;
    const extra = Math.max(0, width - inkWidth - leftBase - rightBase) / 2;
    const left = leftBase + extra;
    const right = rightBase + extra;
    return { left, right, centerX: (Number(backgroundX) || 0) + left + inkLeft, maxWidth: null };
  }

  function validateBackground(file, dimensions, grade) {
    const profile = profileFor(grade);
    if (file && file.signatureValid === false) return fail('文件内容不是有效的 PNG 图片');
    if (profile.key === 'legacy') return pass();
    if (!file || !isPng(file)) return fail('背景必须是 PNG 图片');
    if (file.size > profile.background.maxBytes) return fail('背景文件不能超过 50 KB');
    const actual = imageDimensions(dimensions);
    if (actual.width !== 210 || actual.height !== 120) return fail('背景尺寸必须为 210 × 120 px');
    return pass();
  }

  function validateDecoration(file, dimensions, grade, side, metadata) {
    const profile = profileFor(grade);
    const sideRule = profile.sides[side];
    if (!file || !sideRule) return fail('缺少有效的装饰文件');
    const type = isSvga(file) ? 'svga' : isPng(file) ? 'png' : '';
    if (!type || !sideRule.formats.includes(type)) return fail(profile.key === 'low' ? '低档仅支持 PNG 静态图片' : '装饰仅支持 PNG 或 SVGA');
    if (profile.key === 'legacy') return pass();
    if (type === 'svga') return validateSvga(file, metadata || dimensions, grade, side);
    if (file.size > 50 * KiB) return fail('PNG 装饰文件不能超过 50 KB');
    const actual = imageDimensions(dimensions);
    if (actual.width !== sideRule.width || actual.height !== sideRule.height) return fail(`${side === 'left' ? '左' : '右'}装饰尺寸必须为 ${sideRule.width} × ${sideRule.height} px`);
    return pass();
  }

  function estimateSvgaMemory(item) {
    if (!item || !Number.isFinite(Number(item.width)) || !Number.isFinite(Number(item.height)) || !Number.isFinite(Number(item.frameCount))) return NaN;
    let memory = Number(item.width) * Number(item.height) * 4 * Number(item.frameCount);
    const images = item.images || item.imageMap || item.textures || {};
    const values = Array.isArray(images) ? images : Object.values(images);
    for (const image of values) {
      if (!image) continue;
      const bytes = Number(image.byteLength ?? image.size ?? image.length);
      if (Number.isFinite(bytes) && bytes >= 0) memory += bytes;
      else if (Number.isFinite(Number(image.naturalWidth || image.width)) && Number.isFinite(Number(image.naturalHeight || image.height))) memory += Number(image.naturalWidth || image.width) * Number(image.naturalHeight || image.height) * 4;
      else memory += 0;
    }
    return memory;
  }

  function validateSvga(file, metadata, grade, side) {
    const profile = profileFor(grade);
    if (!profile.sides[side] || !profile.sides[side].formats.includes('svga')) return fail('当前档位不支持 SVGA 动态装饰');
    if (!file || !isSvga(file)) return fail('文件不是 SVGA');
    if (profile.key === 'legacy') return pass();
    if (file.size > 3 * MiB) return fail('SVGA 文件不能超过 3 MB');
    const width = Number(metadata && (metadata.width ?? metadata.videoWidth));
    const height = Number(metadata && (metadata.height ?? metadata.videoHeight));
    const frameCount = Number(metadata && (metadata.frameCount ?? metadata.frames));
    let fps = Number(metadata && (metadata.fps ?? metadata.frameRate));
    if (!(fps > 0) && metadata && Number(metadata.durationSeconds) > 0 && frameCount > 0) fps = frameCount / Number(metadata.durationSeconds);
    const memory = Number(metadata && metadata.estimatedMemoryBytes);
    if (![width, height, frameCount, fps, memory].every(Number.isFinite) || frameCount <= 0 || fps <= 0 || memory < 0) return fail('无法读取 SVGA 尺寸、帧数、帧率或内存信息');
    const expected = profile.sides[side];
    if (width !== expected.width || height !== expected.height) return fail(`SVGA 尺寸必须为 ${expected.width} × ${expected.height} px`);
    if (memory > 5 * MiB) return fail('SVGA 估算内存不能超过 5 MB');
    if (frameCount > 45) return fail('SVGA 帧数不能超过 45 帧');
    if (frameCount / fps > 3) return fail('SVGA 动画时长不能超过 3 秒');
    return pass();
  }

  function getDecorationLayout(grade, backgroundX, backgroundWidth, leftWidth, rightWidth) {
    const bgX = Number(backgroundX) || 0;
    const bgWidth = Math.max(0, Number(backgroundWidth) || 0);
    const left = Math.max(0, Number(leftWidth) || 0);
    const right = Math.max(0, Number(rightWidth) || 0);
    if (profileFor(grade).alignment === 'legacy') {
      return { leftX: 0, rightX: bgX + bgWidth - right, canvasWidth: bgX + bgWidth, backgroundX: bgX };
    }
    const shift = Math.max(0, right - (bgX + bgWidth));
    const alignedBackgroundX = bgX + shift;
    return {
      leftX: alignedBackgroundX,
      rightX: bgX + bgWidth - right + shift,
      canvasWidth: alignedBackgroundX + bgWidth,
      backgroundX: alignedBackgroundX
    };
  }

  return Object.freeze({ getProfile, getTextMargins, getTextLayout, validateBackground, validateDecoration, validateSvga, estimateSvgaMemory, getDecorationLayout });
});
