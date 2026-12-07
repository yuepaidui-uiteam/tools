# 动画主预览实际画布范围实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 左侧预览的棋盘格范围与动画原始画布一致，画布中的透明像素完整保留，画布外不再显示棋盘格。

**Architecture:** 保留动画帧的原始画布尺寸和透明像素。将棋盘格背景从整块预览容器移到实际渲染的 canvas 上；预览容器周围使用纯色底。依靠 canvas intrinsic width/height 按比例适配容器，不扫描 Alpha、不裁切帧、不影响导出。

**Tech Stack:** 现有 HTML Canvas、WebCodecs、SVGA Web、gifuct-js、lottie-web；Node 内置测试。

**Spec:** `docs/superpowers/specs/2026-12-04-animation-preview-visible-bounds-design.md`

## Global Constraints

- 仅改变主预览视口；动画帧数据、文件信息和 PNG 序列 ZIP 均保持原始尺寸与坐标。
- 画布内所有像素（包括透明区域）完整保留；只改变棋盘格的绘制范围。
- 背景下拉框的棋盘/纯色选择继续有效，并同步作用于画布区域和画布周围。
- 不新增逐帧 Alpha 扫描或位图缓存。

## Review Focus

- 透明画布：棋盘格应完整覆盖原始动画画布，透明区域不得被裁切；由 Task 1 测试。
- 画布外预览区：不得继续铺棋盘格；由 Task 1 测试。
- 背景色选择：纯色模式仍覆盖画布内外，棋盘格模式只在动画画布内出现；由 Task 1 测试。
- 原始画布和导出：尺寸、帧像素不变；由 Task 1 的既有 PNG 导出测试及页面脚本检查覆盖。

---

### Task 1: 让棋盘格贴合动画画布

**Files:**
- Modify: `svga-preview.html`
- Test: `tests/svga-preview-frame-controls.test.ps1`

**Interfaces:**
- Consumes: 现有 canvas 原始宽高和背景下拉框 class 切换。
- Produces: checkerboard CSS 仅作用于 `#player canvas`；棋盘格模式下 `.player-shell` 外围为纯色，纯色模式沿用所选颜色。

- [x] **Step 1: Write failing tests**
  - 覆盖棋盘格只挂在实际 canvas、外部容器不铺棋盘、背景选择继续有对应 CSS。
- [x] **Step 2: Run tests and confirm the missing helpers fail**
  - Run: `powershell -NoProfile -ExecutionPolicy Bypass -File tests/svga-preview-frame-controls.test.ps1`
  - Expected: 棋盘格背景当前仍在 `.player-shell`，断言失败。
- [x] **Step 3: Move checkerboard CSS to the animation canvas**
  - 将深浅棋盘背景定位到 canvas；画布外预览区用纯色底；纯色选项同时设置容器与 canvas 背景。
- [x] **Step 4: Run page and export tests**
  - Run: `powershell -NoProfile -ExecutionPolicy Bypass -File tests/svga-preview-frame-controls.test.ps1`
  - Run: `node tests/svga-animation-export.test.mjs`
  - Expected: all tests pass。
