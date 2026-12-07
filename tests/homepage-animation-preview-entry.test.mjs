import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('homepage labels the multi-format animation preview tool consistently', () => {
  assert.ok(page.includes('<h2><a href="svga-preview.html">动画预览工具</a></h2>'));
  assert.ok(page.includes('预览 SVGA、Lottie、GIF 和 WebP 动画并查看文件信息'));
  assert.ok(page.includes('<a class="button" href="svga-preview.html">打开动画预览</a>'));
  assert.ok(!page.includes('SVGA 动画预览工具'));
  assert.ok(!page.includes('打开 SVGA 预览'));
});
